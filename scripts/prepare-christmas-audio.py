# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=2", "imageio-ffmpeg>=0.6"]
# ///
"""クリスマスアルバムの音源を、サイトで試聴できる形にそろえます。

使い方:  uv run scripts/prepare-christmas-audio.py ~/Downloads/クリスマス音源

フォルダの中（入れ子でもよい）から音源を探し、ファイル名に含まれる曲名で曲番号を決めます。
「03 曲名.wav」のように番号で始まるファイルは、番号を優先します。曲ごとに
  public/audio/christmas/01.mp3 … 試聴用のMP3（256kbps、曲名と作者入り）
  public/audio/christmas/01.bin … 灯りを音に反応させるための音の大きさ（32本×毎秒20コマ）
を作り、src/data/christmas-audio.generated.ts に長さを登録します。
届いた曲だけでも実行でき、前に作った曲はそのまま残ります。元のファイルは変更しません。

音に加えるのは次の2つだけです。
- 音量：いちばん静かな曲（-12 LUFS）に合わせて、ほかの曲を下げます。曲を移ったときの差がなくなり、
  0dBを超えている音源も、MP3にしたときに割れません。大きくしたり、つぶしたりはしません。
- 無音：曲の頭と終わりの、聞こえない部分を切ります。再生を押してから音が出るまで待たせないためです。
"""
import json
import re
import subprocess
import sys
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import imageio_ffmpeg
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/audio/christmas"
MANIFEST = ROOT / "src/data/christmas-audio.generated.ts"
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


def number_of(file: Path, titles: dict[int, str]) -> int | None:
    if match := re.match(r"(\d{1,2})(?!\d)", file.name):
        return int(match[1])
    # 「Christmas」は「neon christmas」にも含まれるので、いちばん長く一致した曲名を選びます。
    hits = [(len(title), number) for number, title in titles.items() if title and title in key(file.stem)]
    return max(hits)[1] if hits else None


def convert(number: int, file: Path, album: dict) -> tuple[int, float, str]:
    track = album["tracks"][number - 1]
    title = " ".join(filter(None, [track["title"], track.get("note")]))
    report = ffmpeg("-i", str(file), "-map", "0:a:0", "-af", "ebur128=framelog=quiet", "-f", "null", "-").stderr.decode(errors="replace")
    loudness = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", report)[-1])
    source_rate = int(re.search(r"(\d+) Hz", report)[1])
    start, end = audible(file)
    gain = min(0.0, LOUDNESS - loudness)
    # 48kHz・96kHz・192kHzの音源は48kHzへ、44.1kHzの音源はそのまま。割り切れる変換だけにします。
    rate = 48000 if source_rate % 48000 == 0 else 44100
    target = OUT / f"{number:02}.mp3"
    ffmpeg("-i", str(file), "-map", "0:a:0", "-map_metadata", "-1",
           "-af", f"atrim={start:.3f}:{end:.3f},asetpts=PTS-STARTPTS,volume={gain:.2f}dB,"
                  f"afade=t=out:st={end - start - 0.4:.3f}:d=0.4,aresample={rate}:filter_size=64:cutoff=0.98",
           "-c:a", "libmp3lame", "-b:a", "256k", "-id3v2_version", "3",
           "-metadata", f"title={title}", "-metadata", f"artist={track['artist']}",
           "-metadata", f"album={album['title']}", "-metadata", "album_artist=群馬大学作曲部",
           "-metadata", f"track={number}/{len(album['tracks'])}", str(target))
    # 灯りの動きは、実際に配信するMP3から作ります。切った無音のぶんだけずれるのを防ぐためです。
    samples = decode(target, 1)[:, 0]
    target.with_suffix(".bin").write_bytes(spectrum(samples))
    seconds = round(len(samples) / RATE, 1)
    line = (f"{number:02} {title or '（曲名未登録）'} / {track['artist']}  {int(seconds // 60)}:{int(seconds % 60):02}"
            f"  音量{gain:+.1f}dB  頭の無音{start:.1f}秒を省略  ← {unicodedata.normalize('NFC', file.name)}")
    return number, seconds, line


def main() -> None:
    if len(sys.argv) != 2 or not Path(sys.argv[1]).expanduser().is_dir():
        sys.exit(__doc__)
    listing = subprocess.run(
        ["node", "--input-type=module", "-e",
         "import {christmas} from './src/data/christmas.ts'; console.log(JSON.stringify(christmas))"],
        cwd=ROOT, capture_output=True, text=True, check=True).stdout
    album = json.loads(listing)
    lengths = {int(n): float(s) for n, s in re.findall(r"^\s*(\d+): ([\d.]+),", MANIFEST.read_text(), re.M)}
    titles = {number: key(track["title"]) for number, track in enumerate(album["tracks"], 1)}

    found: dict[int, Path] = {}
    for file in sorted(Path(sys.argv[1]).expanduser().rglob("*")):
        if file.suffix.lower() not in {".wav", ".aif", ".aiff", ".flac", ".mp3", ".m4a"}:
            continue
        number = number_of(file, titles)
        if number is None or not 1 <= number <= len(titles):
            sys.exit(f"どの曲か分かりません: {file.name}\n曲名を含めるか、「03 」のように曲番号で始めてください。")
        if number in found:
            sys.exit(f"{number}曲目が2つあります: {found[number].name} / {file.name}")
        found[number] = file
    if not found:
        sys.exit("音源が見つかりません。")

    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(6) as pool:
        for number, seconds, line in pool.map(lambda item: convert(*item, album), sorted(found.items())):
            lengths[number] = seconds
            print(line)

    rows = "".join(f"  {number}: {seconds},\n" for number, seconds in sorted(lengths.items()))
    MANIFEST.write_text(
        "// scripts/prepare-christmas-audio.py が書き出すファイルです。手で編集しません。曲番号 → 長さ（秒）。\n"
        f"export const christmasAudio: Record<number, number> = {{\n{rows}}};\n", encoding="utf-8")
    missing = [n for n in titles if n not in lengths]
    print(f"登録済み {len(lengths)}/{len(titles)}曲" + (f"  まだの曲: {', '.join(map(str, missing))}" if missing else ""))


main()
