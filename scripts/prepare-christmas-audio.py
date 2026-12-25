# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=2", "imageio-ffmpeg>=0.6"]
# ///
"""クリスマスアルバムの音源を、サイトで試聴できる形にそろえます。

使い方:
  uv run scripts/prepare-christmas-audio.py ~/Downloads/クリスマス音源        サイトで聴く音源を作る
  uv run scripts/prepare-christmas-audio.py ~/Downloads/クリスマス音源 --zip  無料ダウンロード用のZIPも作る

フォルダの中（入れ子でもよい）から音源を探し、ファイル名に含まれる曲名か、src/data/christmas.ts の id で
どの曲かを決めます。ファイル名の番号は見ないので、曲順が変わっても取り違えません。曲ごとに
  public/audio/christmas/neon-christmas.mp3 … 試聴用のMP3（256kbps、曲名と作者入り）
  public/audio/christmas/neon-christmas.bin … 灯りを音に反応させるための音の大きさ（32本×毎秒20コマ）
を作り、src/data/christmas-audio.generated.ts に長さを登録します。
届いた曲だけでも実行でき、前に作った曲はそのまま残ります。元のファイルは変更しません。

--zip を付けると、フォルダにある曲で配布用のZIP（320kbpsのMP3とジャケット）を local-output/ に作ります。
ZIPはgitに入れません。GitHubのReleasesへ置く手順はREADMEにあります。

音に加えるのは次の2つだけです。
- 音量：いちばん静かな曲（-12 LUFS）に合わせて、ほかの曲を下げます。曲を移ったときの差がなくなり、
  0dBを超えている音源も、MP3にしたときに割れません。大きくしたり、つぶしたりはしません。
- 無音：曲の頭と終わりの、聞こえない部分を切ります。再生を押してから音が出るまで待たせないためです。
"""
import json
import re
import subprocess
import sys
import tempfile
import unicodedata
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import imageio_ffmpeg
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/audio/christmas"
MANIFEST = ROOT / "src/data/christmas-audio.generated.ts"
ZIP = ROOT / "local-output/gunma-sakkyoku-christmas-album-2026.zip"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
RATE, FPS, BARS, WINDOW = 44100, 20, 32, 4096
LOUDNESS = -12.0  # LUFS


def ffmpeg(*args: str) -> subprocess.CompletedProcess:
    done = subprocess.run([FFMPEG, "-hide_banner", "-nostats", "-y", *args], capture_output=True)
    if done.returncode:
        sys.exit(done.stderr.decode(errors="replace")[-2000:])
    return done


def decode(file: Path, channels: int) -> np.ndarray:
    args = ["-i", str(file), "-map", "0:a:0", "-ac", str(channels), "-ar", str(RATE), "-f", "f32le", "-"]
    return np.frombuffer(ffmpeg(*args).stdout, np.float32).reshape(-1, channels)


def audible(file: Path) -> tuple[float, float]:
    """音が聞こえ始める時刻と、消える時刻（秒）。前後に少しだけ余裕を残します。"""
    samples = np.abs(decode(file, 2)).max(1)
    step = RATE // 100
    peak = samples[: len(samples) // step * step].reshape(-1, step).max(1)
    first = np.flatnonzero(peak > 10 ** (-80 / 20))[0] / 100
    last = np.flatnonzero(peak > 10 ** (-70 / 20))[-1] / 100
    return max(0.0, first - 0.15), min(len(samples) / RATE, last + 0.5)


def spectrum(samples: np.ndarray) -> bytes:
    """低音から高音までを32本に分け、曲ごとの一番大きい音を基準に0〜255へ直します。"""
    hop = RATE // FPS
    frames = max(1, len(samples) // hop)
    padded = np.concatenate([np.zeros(WINDOW // 2), samples, np.zeros(WINDOW)])
    edges = np.geomspace(45, 14000, BARS + 1)
    bins = np.fft.rfftfreq(WINDOW, 1 / RATE)
    window = np.hanning(WINDOW)
    levels = np.empty((frames, BARS))
    for start in range(0, frames, 512):
        index = np.arange(start, min(frames, start + 512))
        block = padded[(index * hop)[:, None] + np.arange(WINDOW)] * window
        power = np.abs(np.fft.rfft(block)) ** 2
        for bar in range(BARS):
            inside = (bins >= edges[bar]) & (bins < edges[bar + 1])
            if not inside.any():
                inside = np.arange(len(bins)) == np.argmin(np.abs(bins - np.sqrt(edges[bar] * edges[bar + 1])))
            levels[index, bar] = power[:, inside].mean(1)
    # 高音ほど小さく出るぶんを、1オクターブあたり3dB持ち上げてそろえます。
    decibels = 10 * np.log10(levels + 1e-9) + 3 * np.log2(edges[:-1] / edges[0])
    top = np.percentile(decibels, 99.5)
    value = np.clip((decibels - top + 40) / 40, 0, 1) ** 1.5
    # 立ち上がりはそのまま、下がるときだけなめらかにします。
    for frame in range(1, frames):
        value[frame] = np.maximum(value[frame], value[frame - 1] * 0.7)
    return (value * 255).astype(np.uint8).tobytes()


def key(text: str) -> str:
    """記号や空白、全角・半角、macOS特有の濁点の持ち方を無視して、曲名を見比べられる形にします。"""
    return "".join(c for c in unicodedata.normalize("NFKC", text).casefold() if c.isalnum())


def song_of(file: Path, tracks: list[dict]) -> str | None:
    """ファイル名に曲名か id が含まれる曲を選びます。「Christmas」は「neon christmas」にも含まれるので、長く一致したほうです。"""
    hits = [(len(name), track["id"]) for track in tracks for name in (key(track["title"]), key(track["id"])) if name in key(file.stem)]
    return max(hits)[1] if hits else None


def prepare(number: int, file: Path, album: dict) -> dict:
    """音量と無音を調べ、サイト用にも配布用にも同じ仕上げをするための設定をまとめます。number は曲順です。"""
    track = album["tracks"][number - 1]
    report = ffmpeg("-i", str(file), "-map", "0:a:0", "-af", "ebur128=framelog=quiet", "-f", "null", "-").stderr.decode(errors="replace")
    loudness = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", report)[-1])
    source_rate = int(re.search(r"(\d+) Hz", report)[1])
    start, end = audible(file)
    gain = min(0.0, LOUDNESS - loudness)
    # 48kHz・96kHz・192kHzの音源は48kHzへ、44.1kHzの音源はそのまま。割り切れる変換だけにします。
    rate = 48000 if source_rate % 48000 == 0 else 44100
    return {
        "number": number, "id": track["id"], "file": file, "title": " ".join(filter(None, [track["title"], track.get("note")])),
        "artist": track["artist"], "start": start, "gain": gain,
        "filter": f"atrim={start:.3f}:{end:.3f},asetpts=PTS-STARTPTS,volume={gain:.2f}dB,"
                  f"afade=t=out:st={end - start - 0.4:.3f}:d=0.4,aresample={rate}:filter_size=64:cutoff=0.98",
        "place": f"{number}/{len(album['tracks'])}",
        "tags": {"album": album["title"], "album_artist": "群馬大学作曲部", "date": "2026"},
    }


def encode(song: dict, target: Path, bitrate: str, cover: Path | None = None) -> None:
    """元のファイルの情報（制作ソフトやメモ）は引き継がず、曲名と作者だけを書き込みます。
    曲番号とジャケットを入れるのは配布用だけです。サイト用は、曲順が変わっても作り直さずに済みます。"""
    tags = {"title": song["title"], "artist": song["artist"], **song["tags"], **({"track": song["place"]} if cover else {})}
    picture = ["-map", "1:v:0", "-c:v", "copy", "-disposition:v", "attached_pic", "-metadata:s:v", "comment=Cover (front)"]
    ffmpeg("-i", str(song["file"]), *(["-i", str(cover)] if cover else []), "-map", "0:a:0", *(picture if cover else []),
           "-map_metadata", "-1", "-map_chapters", "-1", "-af", song["filter"], "-c:a", "libmp3lame", "-b:a", bitrate, "-id3v2_version", "3",
           *(part for name, value in tags.items() for part in ("-metadata", f"{name}={value}")), str(target))


def convert(song: dict) -> tuple[str, float, str]:
    target = OUT / f"{song['id']}.mp3"
    encode(song, target, "256k")
    # 灯りの動きは、実際に配信するMP3から作ります。切った無音のぶんだけずれるのを防ぐためです。
    samples = decode(target, 1)[:, 0]
    target.with_suffix(".bin").write_bytes(spectrum(samples))
    seconds = round(len(samples) / RATE, 1)
    line = (f"{song['number']:02} {song['title']} / {song['artist']}  {int(seconds // 60)}:{int(seconds % 60):02}"
            f"  音量{song['gain']:+.1f}dB  頭の無音{song['start']:.1f}秒を省略  ← {unicodedata.normalize('NFC', song['file'].name)}")
    return song["id"], seconds, line


def file_name(song: dict) -> str:
    """どの機種でも開ける曲名にします。飾りの記号と、ファイル名に使えない文字だけを外します。"""
    title = "".join(c for c in unicodedata.normalize("NFC", song["title"])
                    if c not in '\\/:*?"<>|' and (ord(c) < 0x100 or unicodedata.category(c)[0] not in "SMC"))
    return f"{song['number']:02} {' '.join(title.split())}.mp3"


def pack(songs: list[dict], album: dict, pool: ThreadPoolExecutor) -> None:
    jacket = ROOT / f"public{album['artwork']}"
    ZIP.parent.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="christmas-zip-") as folder:
        cover = Path(folder) / "cover.jpg"
        ffmpeg("-i", str(jacket), "-vf", "scale=800:800:flags=lanczos", "-q:v", "3", str(cover))
        files = [Path(folder) / file_name(song) for song in songs]
        list(pool.map(lambda pair: encode(*pair, "320k", cover), zip(songs, files)))
        with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_STORED) as archive:
            for file in files:
                archive.write(file, f"{album['title']}/{file.name}")
            archive.write(jacket, f"{album['title']}/ジャケット.jpg")
    print(f"{ZIP.relative_to(ROOT)}  {len(songs)}曲  {ZIP.stat().st_size / 1e6:.0f}MB")


def main() -> None:
    wants_zip = "--zip" in sys.argv
    folders = [Path(value).expanduser() for value in sys.argv[1:] if value != "--zip"]
    if len(folders) != 1 or not folders[0].is_dir():
        sys.exit(__doc__)
    listing = subprocess.run(
        ["node", "--input-type=module", "-e",
         "import {christmas} from './src/data/christmas.ts'; import {christmasLyrics} from './src/data/christmas-lyrics.ts';"
         "console.log(JSON.stringify({...christmas, sung: Object.keys(christmasLyrics)}))"],
        cwd=ROOT, capture_output=True, text=True, check=True).stdout
    album = json.loads(listing)
    tracks = album["tracks"]
    lengths = {name: float(s) for name, s in re.findall(r'^\s*"([a-z0-9-]+)": ([\d.]+),', MANIFEST.read_text(encoding="utf-8"), re.M)}

    found: dict[str, Path] = {}
    for file in sorted(folders[0].rglob("*")):
        if file.suffix.lower() not in {".wav", ".aif", ".aiff", ".flac", ".mp3", ".m4a"}:
            continue
        song = song_of(file, tracks)
        if song is None:
            sys.exit(f"どの曲か分かりません: {file.name}\nファイル名に、曲名か src/data/christmas.ts の id を入れてください。")
        if song in found:
            sys.exit(f"同じ曲が2つあります: {found[song].name} / {file.name}")
        found[song] = file
    if not found:
        sys.exit("音源が見つかりません。")

    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(6) as pool:
        places = [(number, found[track["id"]]) for number, track in enumerate(tracks, 1) if track["id"] in found]
        songs = list(pool.map(lambda place: prepare(*place, album), places))
        for song, seconds, line in pool.map(convert, songs):
            lengths[song] = seconds
            print(line)
        if wants_zip:
            pack(songs, album, pool)
            if absent := [track["title"] for track in tracks if track["id"] not in found]:
                print(f"ZIPに入っていない曲: {', '.join(absent)}")

    rows = "".join(f'  "{track["id"]}": {lengths[track["id"]]},\n' for track in tracks if track["id"] in lengths)
    MANIFEST.write_text(
        "// scripts/prepare-christmas-audio.py が書き出すファイルです。手で編集しません。曲の名前（id） → 長さ（秒）。\n"
        f"export const christmasAudio: Record<string, number> = {{\n{rows}}};\n", encoding="utf-8")
    if sung := [track["title"] for track in tracks if track["id"] in found and track["id"] in album["sung"]]:
        print(f"歌詞のある曲: {', '.join(sung)}  音源が変わったら、再生画面で歌詞が声と合っているか確かめてください（直し方はREADME）。")
    missing = [track["title"] for track in tracks if track["id"] not in lengths]
    print(f"登録済み {len(tracks) - len(missing)}/{len(tracks)}曲" + (f"  まだの曲: {', '.join(missing)}" if missing else ""))


main()
