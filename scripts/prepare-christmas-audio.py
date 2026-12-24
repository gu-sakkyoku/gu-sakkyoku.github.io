# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy>=2", "imageio-ffmpeg>=0.6"]
# ///
"""クリスマスアルバムの音源を、サイトで試聴できる形にそろえます。

使い方:  uv run scripts/prepare-christmas-audio.py ~/Downloads/クリスマス音源

フォルダの中の「01 曲名.wav」「2_曲名.mp3」のように、曲番号で始まるファイルを読みます。曲番号ごとに
  public/audio/christmas/01.mp3 … 試聴用のMP3（256kbps、曲名・作者・ジャケット入り）
  public/audio/christmas/01.bin … プレイヤーの白い棒を動かす音の大きさ（32本×毎秒20コマ）
を作り、src/data/christmas-audio.generated.ts に長さを登録します。
届いた曲だけでも実行でき、前に作った曲はそのまま残ります。元のファイルは変更しません。
"""
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import imageio_ffmpeg
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/audio/christmas"
MANIFEST = ROOT / "src/data/christmas-audio.generated.ts"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
RATE, FPS, BARS, WINDOW = 44100, 20, 32, 4096


def ffmpeg(*args: str) -> bytes:
    done = subprocess.run([FFMPEG, "-v", "error", "-y", *args], capture_output=True)
    if done.returncode:
        sys.exit(done.stderr.decode())
    return done.stdout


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


def main() -> None:
    if len(sys.argv) != 2 or not Path(sys.argv[1]).expanduser().is_dir():
        sys.exit(__doc__)
    listing = subprocess.run(
        ["node", "--input-type=module", "-e",
         "import {christmas} from './src/data/christmas.ts'; console.log(JSON.stringify(christmas))"],
        cwd=ROOT, capture_output=True, text=True, check=True).stdout
    album = json.loads(listing)
    lengths = {int(n): float(s) for n, s in re.findall(r"^\s*(\d+): ([\d.]+),", MANIFEST.read_text(), re.M)}

    found: dict[int, Path] = {}
    for file in sorted(Path(sys.argv[1]).expanduser().iterdir()):
        match = re.match(r"(\d{1,2})(?!\d)", file.name)
        if not match or file.suffix.lower() not in {".wav", ".aif", ".aiff", ".flac", ".mp3", ".m4a"}:
            continue
        number = int(match[1])
        if not 1 <= number <= len(album["tracks"]):
            sys.exit(f"{file.name}: 曲番号は1〜{len(album['tracks'])}にしてください。")
        if number in found:
            sys.exit(f"{number}曲目が2つあります: {found[number].name} / {file.name}")
        found[number] = file
    if not found:
        sys.exit("曲番号で始まる音源（例: 01 曲名.wav）が見つかりません。")

    OUT.mkdir(parents=True, exist_ok=True)
    for number, file in sorted(found.items()):
        track = album["tracks"][number - 1]
        title = " ".join(filter(None, [track["title"], track.get("note")]))
        with tempfile.TemporaryDirectory() as folder:
            cover = f"{folder}/cover.jpg"
            ffmpeg("-i", str(ROOT / "public" / album["artwork"].lstrip("/")), "-vf", "scale=600:-1", "-q:v", "3", cover)
            ffmpeg("-i", str(file), "-i", cover, "-map", "0:a:0", "-map", "1:v", "-map_metadata", "-1",
                   "-c:a", "libmp3lame", "-b:a", "256k", "-ar", str(RATE), "-c:v", "copy", "-id3v2_version", "3",
                   "-disposition:v", "attached_pic", "-metadata", f"title={title}", "-metadata", f"artist={track['artist']}",
                   "-metadata", f"album={album['title']}", "-metadata", "album_artist=群馬大学作曲部",
                   "-metadata", f"track={number}/{len(album['tracks'])}", str(OUT / f"{number:02}.mp3"))
        samples = np.frombuffer(ffmpeg("-i", str(file), "-map", "0:a:0", "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"), np.float32)
        (OUT / f"{number:02}.bin").write_bytes(spectrum(samples))
        lengths[number] = round(len(samples) / RATE, 1)
        print(f"{number:02} {title or '（曲名未登録）'} / {track['artist']}  {int(lengths[number] // 60)}:{int(lengths[number] % 60):02}  ← {file.name}")

    rows = "".join(f"  {number}: {seconds},\n" for number, seconds in sorted(lengths.items()))
    MANIFEST.write_text(
        "// scripts/prepare-christmas-audio.py が書き出すファイルです。手で編集しません。曲番号 → 長さ（秒）。\n"
        f"export const christmasAudio: Record<number, number> = {{\n{rows}}};\n", encoding="utf-8")
    missing = [n for n in range(1, len(album["tracks"]) + 1) if n not in lengths]
    print(f"登録済み {len(lengths)}/{len(album['tracks'])}曲" + (f"  まだの曲: {', '.join(map(str, missing))}" if missing else ""))


main()
