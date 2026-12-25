# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy>=2", "pillow>=11", "scipy>=1.15"]
# ///
"""作品の世界の絵（public/art/worlds/）を、scripts/scenes/ の元の写真から作ります。

    uv run scripts/world-scenes.py [書き出し先]

元の写真は、画像生成（Nano Banana）で作ったものです。文字・人物・ほかの作品の絵は入っていません。
- 炭酸予報：ピントの外れた夏空（sky.jpg）と、炭酸の泡。泡は写真ではなく、光の屈折を計算して1粒ずつ描きます。
  奥と手前の2枚に分け、ジャケットはそのあいだに置かれます。
- 虹色memory：紙に落ちた虹の光（rainbow.jpg）。紙と光を2枚に分け、光はジャケットの上にも落とします。
Horoscopeの星の軌跡は写真ではなく、開いた画面の大きさに合わせてその場で描きます（src/component/album/StarTrails.tsx）。
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, gaussian_filter, label, map_coordinates

HERE = Path(__file__).resolve().parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parent / "public/art/worlds"
OUT.mkdir(parents=True, exist_ok=True)
LUMA = np.array([0.2126, 0.7152, 0.0722])


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def to_linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def to_screen(c):
    c = np.clip(c, 0, None)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def load(name):
    return np.asarray(Image.open(HERE / "scenes" / name).convert("RGB")).astype(np.float32) / 255


def each(function, image):
    return np.stack([function(image[..., k]) for k in range(image.shape[2])], -1)


def fit(image, width, height, center=(0.5, 0.5)):
    """縦横比を保って、はみ出す分を切ります。centerは、残したい場所（0〜1）。"""
    h, w = image.shape[:2]
    scale = max(width / w, height / h)
    cw, ch = width / scale, height / scale
    x, y = (w - cw) * center[0], (h - ch) * center[1]
    picture = Image.fromarray((np.clip(image, 0, 1) * 65535).astype(np.uint16)[..., 0]) if image.ndim == 2 else None
    if picture is None:
        layers = [Image.fromarray(image[..., k].astype(np.float32), mode="F") for k in range(image.shape[2])]
        return np.stack([np.asarray(layer.resize((width, height), Image.LANCZOS, box=(x, y, x + cw, y + ch))) for layer in layers], -1)
    return np.asarray(picture.resize((width, height), Image.LANCZOS, box=(x, y, x + cw, y + ch))) / 65535


def grain(image, amount, seed=3):
    """拡大した写真に、書き出す大きさでの細かい粒を足し、空の階調に縞が出ないようにします。"""
    noise = gaussian_filter(np.random.default_rng(seed).normal(size=image.shape[:2]), 0.55) * 1.8
    return image + noise[..., None] * amount


def save(image, name, quality):
    path = OUT / f"{name}.webp"
    Image.fromarray((np.clip(image, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path, quality=quality, alpha_quality=80, method=6)
    print(f"{path.name:24} {image.shape[1]}×{image.shape[0]} {path.stat().st_size / 1024:6.0f} KB")


# ---------- 炭酸予報 ----------


def sky():
    """空の青をジャケットの空に寄せ、雲の明るい所は白まで上げます。下のふちの雲は、ページの白い地へつながります。"""
    raw = to_linear(load("sky.jpg"))
    color = (raw.max(-1) - raw.min(-1)) / np.maximum(raw.max(-1), 1e-4)
    cloud = gaussian_filter(1 - smooth(0.26, 0.60, color), 2)[..., None]
    raw = each(lambda c: gaussian_filter(c, 1.6), raw)
    down = np.linspace(0, 1, raw.shape[0])[:, None, None]
    blue = raw * (np.array([0.45, 1.18, 1.42]) * (1 - down) + np.array([0.78, 1.22, 1.22]) * down) * 1.18 + np.array([0.002, 0.012, 0.03]) * (1 - down)
    white = (raw @ LUMA)[..., None] ** 0.80 * np.array([0.985, 1.005, 1.04]) * 1.42
    mixed = blue * (1 - cloud) + white * cloud
    mixed = np.where(mixed > 0.8, 0.8 + (1 - np.exp(-(mixed - 0.8) / 0.2)) * 0.2, mixed)
    done = to_screen(mixed)
    save(grain(fit(done, 2400, 1350), 0.007), "sky", 90)
    # スマホでは、題名と操作を載せる青い所を上に広く取ります。雲から下は縦横同じ倍率のまま、上の青だけを伸ばします。
    h, w = done.shape[:2]
    wide, tall, joint, cloud_top = 1080, 1640, 0.45, 0.31
    step = h * (1 - cloud_top) / (tall * (1 - joint))
    y = np.arange(tall, dtype=np.float32)
    yj, sj = tall * joint, h * cloud_top
    a = (step - sj / yj) / yj
    rows = np.where(y < yj, a * y**2 + (step - 2 * a * yj) * y, sj + (y - yj) * step)
    columns = (np.arange(wide) - wide / 2) * step + w * 0.76
    grid = np.meshgrid(np.clip(rows, 0, h - 1), columns, indexing="ij")
    save(grain(each(lambda c: map_coordinates(c, grid, order=1, mode="nearest"), done), 0.007), "sky-phone", 88)


def bubble(size, seed):
    """水の中の空気の粒を1つ、光の通り道から計算します。sizeは直径（画素）。色はアルファを掛けた形で返します。

    正面から見た光は、粒の内側では外へ大きく曲がり、ふちでは全反射します。だから粒の中には、まわりの景色が小さく映ります。
    まわりは、上に水面の光、下に深い青、水平に雲の並ぶ夏空です。背景と同じ明るさの所は透明にして、本当の背景を見せます。
    """
    fine = 5
    rng = np.random.default_rng(seed)
    n = round(size) * fine
    y, x = (np.mgrid[0:n, 0:n] + 0.5) / n * 2 - 1
    r = np.hypot(x, y)
    cover = 1 - smooth(0.985, 1.0, r)
    r = np.clip(r, 1e-6, 0.99999)
    facing = np.sqrt(1 - r * r)
    bent = np.clip(1.333 * r, 0, 1)
    turn = 2 * (np.arcsin(bent) - np.arcsin(r))
    through = (np.sin(turn) * x / r, np.sin(turn) * y / r, np.cos(turn))
    mirrored = (2 * facing * x, 2 * facing * y, 1 - 2 * facing**2)
    leaving = np.sqrt(1 - bent**2)
    bounce = (((1.333 * facing - leaving) / (1.333 * facing + leaving)) ** 2 + ((1.333 * leaving - facing) / (1.333 * leaving + facing)) ** 2) / 2
    bounce = np.where(bent < 1, bounce, 1)
    phase = rng.uniform(0, 6.28, 3)
    height, side = np.radians(48), np.radians(-32)
    sun = (np.cos(height) * np.sin(side), -np.sin(height), np.cos(height) * np.cos(side))

    def around(way):
        up = np.degrees(np.arcsin(np.clip(-way[1], -1, 1)))
        turned = np.degrees(np.arctan2(way[0], way[2]))
        tops = -9 + 5 * np.sin(turned / 17 + phase[0]) + 3 * np.sin(turned / 7 + phase[1]) + 1.6 * np.sin(turned / 3.1 + phase[2])
        cloud = smooth(-4, 3, tops - up) * (1 - smooth(12, 44, -up)) * 0.42
        shine = 1 - smooth(6, 10, np.degrees(np.arccos(np.clip(sum(a * b for a, b in zip(way, sun)), -1, 1))))
        light = 1 - (1 - smooth(22, 72, up) * 0.92) * (1 - cloud) * (1 - shine)
        depth = smooth(18, 75, -up) * 0.55
        edge = smooth(48, 88, np.abs(turned)) * (1 - smooth(20, 50, np.abs(up))) * 0.34
        return light, (1 - (1 - depth) * (1 - edge)) * (1 - light)

    light, dark = (a * (1 - bounce) + b * bounce for a, b in zip(around(through), around(mirrored)))
    light, dark = light * cover, dark * cover
    picture = np.dstack([light[..., None] + dark[..., None] * np.array([0.02, 0.16, 0.34]), light + dark])
    return picture.reshape(n // fine, fine, n // fine, fine, 4).mean((1, 3)).astype(np.float32)


def bubbles():
    """ジャケットのまわりをのぼる泡を、奥（ジャケットの後ろ）と手前の2枚に描きます。

    座標はジャケットの一辺を1とし、ジャケットの中心を(0, 0)とします。絵の一辺は1.9です。
    題名のある左は低く、右は上まで。原画の顔と題字には重ねません。
    """
    side, unit = 1580, 1580 / 1.9
    rng = np.random.default_rng(26)
    back, front = np.zeros((side, side, 4), np.float32), np.zeros((side, side, 4), np.float32)
    taken = []

    def put(canvas, x, y, size, blur=0.0, strength=1.0):
        picture = bubble(max(4, size * unit), int(rng.integers(1 << 30)))
        spread = blur * unit
        room = int(np.ceil(spread * 3)) + 1
        picture = np.pad(picture, ((room, room), (room, room), (0, 0)))
        if spread > 0.3:
            picture = each(lambda c: gaussian_filter(c, spread), picture)
        n = len(picture)
        left, top = round(side / 2 + x * unit - n / 2), round(side / 2 + y * unit - n / 2)
        y0, y1, x0, x1 = max(top, 0), min(top + n, side), max(left, 0), min(left + n, side)
        if y0 < y1 and x0 < x1:
            part = picture[y0 - top : y1 - top, x0 - left : x1 - left] * strength
            canvas[y0:y1, x0:x1] = part + canvas[y0:y1, x0:x1] * (1 - part[..., 3:])
        taken.append((x, y, size))

    def rise(canvas, x, low, high, count, small, big, spread, lean=0.0, far=0.0):
        """底の近くは細かく詰まり、のぼるほど大きく、まばらに広がります。"""
        for _ in range(count):
            for _ in range(20):
                t = rng.random() ** 1.7
                size = min(big, small * rng.random() ** -0.62 * (0.7 + 0.9 * t))
                px = x + lean * t + rng.normal(0, spread * (0.3 + 0.7 * t))
                py = low + (high - low) * t
                if all(np.hypot(px - a, py - b) > (size + c) * 0.53 for a, b, c in taken):
                    put(canvas, px, py, size, abs(rng.normal(0, 0.0012)) + far, 1 - far * 90)
                    break

    # 奥：ピントの外れた小さな泡
    rise(back, 0.70, 0.90, -0.95, 60, 0.010, 0.036, 0.13, far=0.0028)
    rise(back, -0.68, 0.90, -0.40, 40, 0.010, 0.032, 0.11, far=0.0028)
    # ジャケットと同じ距離：形のわかる大きな泡を先に置き、細かい泡がそのまわりをのぼります
    for x, y, size in ((0.665, -0.33, 0.135), (0.60, 0.13, 0.072), (0.735, 0.06, 0.046), (0.585, -0.60, 0.058), (0.69, -0.70, 0.080), (-0.635, 0.17, 0.098), (-0.585, 0.375, 0.05), (-0.72, 0.41, 0.034), (-0.575, -0.06, 0.036)):
        put(back, x, y, size)
    rise(back, 0.60, 0.92, -0.95, 120, 0.007, 0.034, 0.085, lean=0.07)
    rise(back, -0.58, 0.92, -0.30, 90, 0.007, 0.030, 0.075, lean=-0.04)
    rise(back, 0.05, 0.92, 0.50, 46, 0.006, 0.02, 0.22)
    # 手前：ジャケットの下のふちに付いた細かい泡と、カメラのすぐ前を通る大きくぼけた泡
    taken.clear()
    for x, y, size in ((-0.493, 0.462, 0.040), (0.498, 0.300, 0.030)):
        put(front, x, y, size)
    for start, stop, count in ((-0.50, -0.24, 26), (0.26, 0.50, 22)):
        for _ in range(count):
            size = min(0.026, 0.0075 * rng.random() ** -0.6)
            px, py = rng.uniform(start, stop), 0.5 + rng.normal(0, 0.006)
            if all(np.hypot(px - a, py - b) > (size + c) * 0.5 for a, b, c in taken):
                put(front, px, py, size)
    for _ in range(30):
        size = min(0.024, 0.0075 * rng.random() ** -0.6)
        px, py = rng.choice([-0.5, 0.5]) + rng.normal(0, 0.005), 0.5 - 0.42 * rng.random() ** 1.6
        if all(np.hypot(px - a, py - b) > (size + c) * 0.5 for a, b, c in taken):
            put(front, px, py, size)
    put(front, -0.70, -0.27, 0.125, 0.0045, 0.9)
    # 下のふちは、ページの地へ消えていきます。
    fade = (1 - smooth(0.80, 0.99, np.linspace(0, 1, side)))[:, None, None]
    for name, canvas in (("bubbles-back", back), ("bubbles-front", front)):
        canvas = canvas * fade
        alpha = canvas[..., 3:]
        picture = np.dstack([np.where(alpha > 0.004, canvas[..., :3] / np.maximum(alpha, 0.004), 0.5), alpha])
        save(picture, name, 74)
        save(np.clip(fit(picture, 1040, 1040), 0, 1), f"{name}-phone", 72)


# ---------- 虹色memory ----------


def rainbow():
    """紙と、紙に落ちた虹の光を、別々の層にします。光の層は、紙の上に置いたジャケットにも重なります。"""
    raw = to_linear(load("rainbow.jpg"))[:, 4:-6][:, ::-1]
    level = raw @ LUMA
    color = gaussian_filter(np.ptp(raw / level[..., None], axis=-1), 3)
    # 左のふちから続く3本の弧だけが虹。紙の色むらは拾いません。
    ids, _ = label(color > 0.27)
    sizes = np.bincount(ids.ravel())
    arcs = np.isin(ids, [i for i in np.unique(ids[:, :4]) if i and sizes[i] > 2000])
    near = gaussian_filter(binary_dilation(arcs, iterations=18).astype(np.float32), 9)
    # 虹の通っていない場所だけから、紙の明るさのむらを推定します。
    plain = 1 - smooth(0, 0.4, gaussian_filter(binary_dilation(arcs, iterations=22).astype(np.float32), 6))
    weight = gaussian_filter(plain, 60) + 1e-4
    paper = each(lambda c: gaussian_filter(c * plain, 60) / weight, raw)
    tone = (paper @ LUMA)[..., None] / np.mean(paper @ LUMA)
    fibre = (level - gaussian_filter(level, 2.0))[..., None]
    lilac = to_linear(np.array([0xCF, 0xCA, 0xEE]) / 255) * tone**0.5 + fibre * 0.4
    light = each(lambda c: gaussian_filter(c, 2.6), raw - paper) * near[..., None]
    # 光が強くて振り切れる所は、白く飛ばさず、色合いを保ったまま明るさだけを抑えます。
    sum_ = np.clip(lilac + light * 2.1, 0, None)
    base, lit = to_screen(np.clip(lilac, 0, 1)), to_screen(sum_ / np.maximum(sum_.max(-1, keepdims=True), 1))
    # 紙の上に重ねると元の写真と同じ色になる、いちばん薄い色の層を求めます。
    change = lit - base
    alpha = np.max(np.where(change > 0, change / np.maximum(1 - base, 1e-3), -change / np.maximum(base, 1e-3)), -1)
    alpha = np.clip(gaussian_filter(alpha, 2.4), 0, 1)
    alpha = np.where(alpha < 0.012, 0, alpha)
    tint = np.clip(base + change / np.maximum(alpha, 0.02)[..., None], 0, 1)
    save(grain(fit(base, 2400, 1350), 0.010), "paper", 80)
    save(np.clip(fit(np.dstack([tint, alpha]), 1280, 720), 0, 1), "rainbow", 62)


if __name__ == "__main__":
    sky()
    bubbles()
    rainbow()
