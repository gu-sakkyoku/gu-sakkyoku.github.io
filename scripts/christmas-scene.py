# /// script
# requires-python = ">=3.12"
# dependencies = ["mitsuba>=3.10,<3.11", "numpy>=2", "pillow>=11", "scipy>=1.15"]
# ///
"""トップと再生画面の背景（public/art/christmas/ の4枚）を描くスクリプトです。

    uv run scripts/christmas-scene.py              # 描き直して public/art/christmas/ に置く（約2分）
    uv run scripts/christmas-scene.py --draft /tmp/scene   # 粗い下描きを別の場所に置く（約20秒）

- snow.webp      雪とレコード。夜空の青い光だけで照らした状態
- snow-lit.webp  同じ場所を、灯りの輪だけで照らした状態。サイトでは上の絵に重ね、ともった灯りの分だけ明るくします
- star.webp      ツリーの頂点の街灯
- sky.webp       夜空。ジャケットの写真から雪・灯り・柱を消し、光の筋だけを残したもの

3DCGの計算ソフト Mitsuba 3 で光の反射を計算して描いています。画像生成AIは使っていません。
座標は 1 = レコードの半径で、x は右、y は上、z は手前です。カメラの高さと距離（TILT・FAR）は
src/lib/night.ts と同じ値です。片方だけ変えると、灯りとレコードの位置がずれます。
"""

import argparse
import tempfile
import time
from pathlib import Path

import mitsuba as mi
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, grey_opening, median_filter

# Appleシリコンは画面の計算装置（GPU）、ほかの機種はCPUで計算します。
mi.set_variant(next(name for name in ("metal_ad_rgb", "cuda_ad_rgb", "llvm_ad_rgb", "scalar_rgb") if name in mi.variants()))
mi.set_log_level(mi.LogLevel.Error)
T = mi.ScalarTransform4f

TILT, FAR = np.radians(19), 6.4
TALL = 2.05  # ツリーの高さ
TRACKS = 14
BOX = (-2.9, 2.9, 0.95, 1.9)  # 書き出す範囲。左・右・上・下

ROOT = Path(__file__).resolve().parent.parent
TEMP = Path(tempfile.mkdtemp(prefix="christmas-scene-"))


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------- 形 ----------


def mesh(name, vertices, faces, bsdf, emitter=None):
    """なめらかな法線を付けた網目にします。"""
    a, b, c = (vertices[faces[:, k]] for k in range(3))
    flat = np.cross(b - a, c - a)
    normals = np.zeros_like(vertices)
    for k in range(3):
        for axis in range(3):
            normals[:, axis] += np.bincount(faces[:, k], flat[:, axis], len(vertices))
    normals /= np.linalg.norm(normals, axis=1, keepdims=True) + 1e-12
    shape = mi.Mesh(name, mi.TensorXu(faces.astype(np.uint32)), mi.TensorXf(vertices.astype(np.float32)),
                    mi.TensorXf(normals.astype(np.float32)), mi.TensorXf(np.zeros((len(vertices), 2), np.float32)))
    file = TEMP / f"{name}.ply"
    shape.write_ply(str(file))
    return {"type": "ply", "filename": str(file), "bsdf": bsdf} | ({"emitter": emitter} if emitter else {})


def grid(rows, columns, wrap=False):
    i = np.arange(rows * columns).reshape(rows, columns)
    if wrap:
        i = np.concatenate([i, i[:, :1]], 1)
    a, b, c, d = i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]
    return np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)])


def noise(x, z, frequency, seed):
    """なめらかな値のゆらぎ（-0.5〜0.5）。"""
    lattice = np.random.default_rng(seed).random((256, 256))
    x, z = x * frequency + 71.3, z * frequency + 33.7
    i, j = np.floor(x).astype(int), np.floor(z).astype(int)
    f, h = x - i, z - j
    f, h = (t**3 * (t * (t * 6 - 15) + 10) for t in (f, h))
    at = lambda a, b: lattice[a % 256, b % 256]
    return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - h) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * h - 0.5


def snow_height(x, z):
    r, a = np.hypot(x, z), np.arctan2(z, x)
    drift = 0.16 * noise(x, z, 0.62, 5) + 0.05 * noise(x, z, 1.7, 6) + 0.014 * noise(x, z, 4.6, 7)
    grain = 0.0062 * noise(x, z, 19, 8) + 0.0042 * noise(x, z, 47, 9) + 0.0026 * noise(x, z, 104, 10)
    # レコードが沈んだ跡。ふちのすぐ外で盛り上がり、輪郭は少しだけ不ぞろいです。
    edge = 1.012 + 0.010 * noise(np.cos(a) * 3, np.sin(a) * 3, 1.3, 11) + 0.006 * noise(np.cos(a) * 3, np.sin(a) * 3, 5, 12)
    lip = 0.046 * np.exp(-(((r - edge - 0.075) / 0.085) ** 2)) * (0.8 + 0.9 * noise(np.cos(a) * 2, np.sin(a) * 2, 1.4, 13))
    rise = smooth(edge - 0.004, edge + 0.05, r)
    calm = smooth(1.0, 1.9, r) * (0.28 + 0.72 * smooth(-2.6, 0.4, z))  # 奥の起伏は控えめにし、地平を静かに
    return -0.05 * (1 - rise) + rise * (0.012 + drift * calm + lip + grain * (0.35 + 0.65 * smooth(1.02, 1.12, r)))


def snow(resolution):
    """手前ほど細かい格子にして、カメラに近い所の粒を残します。"""
    n, m = np.linspace(-1, 1, resolution), np.linspace(0, 1, resolution)
    x, z = np.meshgrid(np.sign(n) * (2.2 * np.abs(n) + 3.4 * np.abs(n) ** 3), 3.6 - 9.8 * m**1.45)
    points = np.stack([x, snow_height(x, z), z], -1).reshape(-1, 3)
    return mesh("snow", points, grid(resolution, resolution), {"type": "twosided", "bsdf": {
        "type": "principled", "base_color": {"type": "rgb", "value": [0.90, 0.925, 0.95]}, "roughness": 0.62, "specular": 0.35, "sheen": 0.0}})


def rings(count=112, tube=0.0052, power=120.0):
    """灯りの列は回るので、時間でならした「輪」にして光らせます。輪郭は night.ts の pathAt と同じです。"""
    around, section = 96, 6
    ph, ps = (np.linspace(0, 2 * np.pi, k, endpoint=False) for k in (around, section))
    vertices, faces = [], []
    for k, u in enumerate((np.arange(count) + 0.5) / count):
        out = smooth(0, 0.075, u)
        r, y = 0.945 * (1 - out) + (0.87 * (1 - u) ** 1.05 + 0.012) * out, u**1.03 * TALL + 0.02
        vertices.append(np.stack([np.stack([(r + tube * np.cos(s)) * np.sin(ph), np.full(around, y + tube * np.sin(s)),
                                            (r + tube * np.cos(s)) * np.cos(ph)], -1) for s in ps], 1).reshape(-1, 3))
        a = np.arange(around * section).reshape(around, section)
        b, d = np.roll(a, -1, 1), np.roll(a, -1, 0)
        c = np.roll(d, -1, 1)
        faces.append(np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, d], -1).reshape(-1, 3)]) + k * around * section)
    return mesh("rings", np.concatenate(vertices), np.concatenate(faces), {"type": "diffuse", "reflectance": 0.0},
                {"type": "area", "radiance": {"type": "rgb", "value": [power, power * 0.60, power * 0.27]}})


def vinyl():
    """14曲ぶんの溝がある盤面。溝の向きに光が伸びます。"""
    n = 4096
    r, g = np.linspace(0, 1, n), np.random.default_rng(14)
    rough, base = np.full(n, 0.27), np.full(n, 0.0065)
    inner, outer = 0.385, 0.955
    gaps = inner + (outer - inner) * (np.arange(1, TRACKS) / TRACKS + g.normal(0, 0.007, TRACKS - 1))
    for gap in np.sort(np.concatenate([[inner, outer], gaps])):
        m = np.exp(-(((r - gap) / 0.0026) ** 2))
        rough = rough * (1 - m) + 0.10 * m
        base *= 1 - 0.5 * m
    for low, high in ((0, inner - 0.004), (outer + 0.004, 1)):
        m = smooth(low - 0.002, low + 0.002, r) * (1 - smooth(high - 0.002, high + 0.002, r))
        rough = rough * (1 - m) + 0.14 * m
    streak = np.convolve(g.normal(0, 1, n), np.hanning(31), "same")
    streak /= np.abs(streak).max()
    rough = np.clip(rough * (1 + 0.16 * streak), 0.07, 0.6)
    base = np.clip(base * (1 + 0.45 * streak), 0.002, 0.03)
    strip = lambda pixels: {"type": "bitmap", "bitmap": mi.Bitmap(pixels.astype(np.float32)), "raw": True, "wrap_mode": "clamp"}
    return {"type": "principled", "base_color": strip(np.repeat(np.stack([base * 0.94, base * 0.98, base * 1.2], -1)[None], 4, 0)),
            "roughness": strip(np.repeat(rough[None, :, None], 4, 0)), "anisotropic": 0.9, "specular": 0.6}


def disk(radius, y, bsdf):
    return {"type": "disk", "to_world": T().translate([0, y, 0]) @ T().rotate([1, 0, 0], -90) @ T().scale(radius), "bsdf": bsdf}


def rim():
    around = 512
    ph = np.linspace(0, 2 * np.pi, around, endpoint=False)
    profile = [(0.9965, 0.0), (1.0, -0.004), (1.0012, -0.010), (1.0, -0.016), (0.994, -0.022)]
    points = np.stack([np.stack([r * np.sin(ph), np.full(around, y), r * np.cos(ph)], -1) for r, y in profile])
    return mesh("rim", points.reshape(-1, 3), grid(len(profile), around, True)[:, ::-1], {"type": "twosided", "bsdf": {
        "type": "principled", "base_color": {"type": "rgb", "value": [0.007, 0.0075, 0.009]}, "roughness": 0.22, "specular": 0.6}})


# ---------- 撮影 ----------


def camera(scale, samples):
    """画面のうち BOX の範囲だけを切り取ります。scale は、レコードの半径あたりの画素数です。"""
    half = 4.0
    left, right, up, down = BOX
    size = round(2 * half * scale)
    return {
        "type": "perspective", "fov_axis": "x", "fov": float(np.degrees(2 * np.arctan(half / FAR))), "near_clip": 0.1, "far_clip": 60.0,
        "to_world": T().look_at([0, FAR * np.sin(TILT), FAR * np.cos(TILT)], [0, 0, 0], [0, 1, 0]),
        "film": {"type": "hdrfilm", "width": size, "height": size,
                 "crop_offset_x": round((left + half) * scale), "crop_offset_y": round((half - up) * scale),
                 "crop_width": round((right - left) * scale), "crop_height": round((up + down) * scale),
                 "pixel_format": "rgba", "rfilter": {"type": "gaussian"}},
        "sampler": {"type": "independent", "sample_count": samples},
    }


def scene(light, view, resolution):
    parts = {
        "type": "scene", "integrator": {"type": "path", "max_depth": 6, "hide_emitters": True}, "sensor": view,
        "snow": snow(resolution), "disc": disk(0.9965, 0, vinyl()), "rim": rim(),
        "label": disk(0.333, 0.0012, {"type": "diffuse", "reflectance": {"type": "rgb", "value": [0.80, 0.775, 0.735]}}),
        "hole": disk(0.0165, 0.0024, {"type": "diffuse", "reflectance": 0.0}),
    }
    if light == "warm":
        return parts | {"rings": rings()}
    return parts | {
        "lamp": {"type": "sphere", "center": [0, TALL + 0.05, 0], "radius": 0.045,
                 "emitter": {"type": "area", "radiance": {"type": "rgb", "value": [270, 268, 262]}}},
        "sky": {"type": "constant", "radiance": {"type": "rgb", "value": [0.0065, 0.0085, 0.0165]}},
        "beam": {"type": "rectangle", "to_world": T().look_at([-3.6, 2.6, -2.2], [0, 0, 0], [0, 1, 0]) @ T().scale([0.22, 1.3, 1]),
                 "emitter": {"type": "area", "radiance": {"type": "rgb", "value": [1.7, 2.1, 3.6]}}},
    }


def render(light, scale, samples, resolution):
    loaded = mi.load_dict(scene(light, camera(scale, samples), resolution))
    return np.array(mi.render(loaded, seed=0, spp=samples))[..., :3].astype(np.float32)


def positions(scale, resolution):
    """画素ごとに、写っている物の位置を調べます。盤と雪を分けて色を整えるために使います。"""
    view = camera(scale, 16)
    view["film"] |= {"pixel_format": "rgb", "rfilter": {"type": "box"}}
    parts = scene("cool", view, resolution) | {"integrator": {"type": "aov", "aovs": "p:position"}}
    return np.array(mi.render(mi.load_dict(parts), spp=16))[..., -3:].astype(np.float32)


# ---------- 仕上げ ----------


def tone(x):
    x = 1 - np.exp(-np.maximum(x, 0))
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.clip(x, 0, 1) ** (1 / 2.4) - 0.055)


def clean(x):
    """ごくまれに出る白い点を、まわりの明るさまで抑えます。"""
    peak = x.max(-1)
    return x * np.minimum(1, (gaussian_filter(peak, 1.6) * 1.8 + 0.02) / np.maximum(peak, 1e-6))[..., None]


def lens(x, z, scale):
    """盤の前後だけを鮮明にし、手前と奥はレンズのようにぼかします。"""
    amount = np.clip(np.clip(np.abs(z + 0.1) - 1.15, 0, None) * scale * 0.0085, 0, scale * 0.035)
    out, before = x.copy(), 0.0
    for sigma in (scale * 0.003, scale * 0.007, scale * 0.014, scale * 0.028):
        blurred = np.stack([gaussian_filter(x[..., k], sigma) for k in range(3)], -1)
        t = np.clip((amount - before) / (sigma - before), 0, 1)[..., None]
        out, before = out * (1 - t) + blurred * t, sigma
    return out


def grade(warm, cool, place, scale, out, width=2000):
    warm, cool = clean(warm), clean(cool)
    r, hit = np.hypot(place[..., 0], place[..., 2]), np.abs(place).sum(-1) > 1e-6
    # 盤と雪のすき間に残る粒をならします。
    seam = gaussian_filter(((r > 0.985) & (r < 1.05) & (place[..., 2] > -0.55)).astype(np.float32), 2)[..., None]
    warm = warm * (1 - seam) + np.stack([median_filter(warm[..., k], 9) for k in range(3)], -1) * seam * 0.8
    level = place[..., 1]
    disc = gaussian_filter(((r < 1.0) & (level < 0.004) & (level > -0.03) & hit).astype(np.float32), 0.6)
    label = gaussian_filter(((r < 0.3345) & (level > 0) & hit).astype(np.float32), 0.6)
    vinyl_, label_, snow_ = np.clip(disc - label, 0, 1)[..., None], label[..., None], 1 - np.clip(disc, 0, 1)[..., None]
    z = np.where(hit, place[..., 2], -6.0)

    glow = warm[..., :1]
    near = (1 - 0.80 * smooth(1.05, 2.75, r))[..., None]
    snow_warm = lens(glow / (1 + glow * 0.55) * near * [1.0, 0.60, 0.235], z, scale)  # ふちの白飛びを抑え、遠くほど暗く
    peak = gaussian_filter(cool.max(-1), scale * 0.08)[..., None]
    snow_cool = lens(cool * np.minimum(1, 0.30 / np.maximum(peak, 1e-6)) * (1 - 0.45 * smooth(1.3, 2.9, r))[..., None] * [0.74, 0.93, 1.34], z, scale)
    lit = snow_warm * 3.6 * snow_ + glow * [1.0, 0.66, 0.34] * 0.030 * vinyl_ + glow * [1.0, 0.80, 0.56] * 0.40 * label_
    night = snow_cool * 0.56 * snow_ + cool * 2.0 * vinyl_ + cool * 0.62 * label_

    # 盤の左右に、夜空が映る青い扇をうっすら足します。溝の濃淡をそのまま使います。
    streak = np.convolve(np.random.default_rng(14).normal(0, 1, 1400), np.hanning(7), "same")
    streak = 0.5 + 0.5 * streak / np.abs(streak).max()
    turn = np.arctan2(place[..., 0], place[..., 2])
    fan = np.exp(-(((np.abs(turn) - 1.25) / 0.26) ** 2)) * smooth(0.36, 0.5, r) * (1 - smooth(0.93, 1.0, r)) * np.interp(r, np.linspace(0, 1, 1400), streak)
    night = night + vinyl_ * fan[..., None] * [0.50, 0.66, 1.05] * 0.085

    # 明るい所も白くせず、灯りの色を残します。
    lit = tone(lit) * 0.45 + tone(lit.max(-1, keepdims=True) * 0.92) * [1.0, 0.80, 0.53] * 0.55
    size = (width, round(width * warm.shape[0] / warm.shape[1]))
    for name, pixels, quality in (("snow", tone(night), 74), ("snow-lit", lit, 72)):
        image = Image.fromarray((np.clip(pixels, 0, 1) * 255 + 0.5).astype(np.uint8))
        image.resize(size, Image.LANCZOS).save(out / f"{name}.webp", quality=quality, method=6)


def star(out):
    """ツリーの頂点の街灯。ジャケットの写真で測った4つの向きへ、光の筋が伸びます。"""
    n = 1000
    c = n / 2
    y, x = np.mgrid[:n, :n] + 0.5 - c
    r = np.hypot(x, y)
    rgb = np.exp(-((r / 13) ** 2))[..., None] * 1.7 * [1, 0.97, 0.88] + np.exp(-r / 24)[..., None] * 0.85 * np.array([1, 0.74, 0.42])
    for degrees, length, wide, strength in ((-52.5, 470, 3.6, 0.85), (127.5, 490, 3.6, 0.85), (-8.5, 340, 2.8, 0.6), (176, 340, 2.8, 0.6)):
        a = np.radians(degrees)
        along, across = x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a)
        fade, w = np.clip(1 - along / length, 0, 1) * (along > 0), wide + np.maximum(along, 0) * 0.022
        v = (np.exp(-((across / w) ** 2)) + 0.22 * np.exp(-((across / (w * 2.8)) ** 2))) * strength * fade**2.2
        hot, far = np.exp(-np.maximum(along, 0) / 46), np.clip(along / 300, 0, 1)
        rgb += np.stack([v * (0.52 + 0.08 * far + hot * 0.45), v * (0.64 - 0.06 * far + hot * 0.25), v * (1 - 0.34 * far)], -1)
    rgb = np.minimum(rgb, 1) * (1 - smooth(0.80, 0.99, r / c))[..., None]
    # 光の強さを透明度にして、重ねても黒い四角が出ないようにします。
    peak = rgb.max(-1)
    alpha = np.clip((peak - 0.004) / 0.996, 0, 1)
    colour = np.where(alpha[..., None] > 0, rgb / np.maximum(alpha, 1e-6)[..., None], 1.0)
    pixels = (np.dstack([colour, alpha]) * 255 + 0.5).clip(0, 255).astype(np.uint8)
    Image.fromarray(pixels, "RGBA").resize((800, 800), Image.LANCZOS).save(out / "star.webp", quality=82, alpha_quality=100, method=6)


def sky(out):
    photo = Image.open(ROOT / "public/christmas-2026.jpg").convert("RGB").resize((640, 640), Image.LANCZOS)
    grey = np.asarray(photo).astype(np.float32).mean(-1) / 255
    y, x = np.mgrid[:640, :640] / 640
    # 柱のある所だけ、横に広くならします。
    pole = np.clip((y - 0.60) / 0.06, 0, 1) * np.exp(-(((x - (0.505 + (y - 0.6) * 0.13)) / 0.06) ** 4))
    light = gaussian_filter(grey_opening(grey, 13) * (1 - pole) + grey_opening(grey, (13, 61)) * pole, 9)
    # 灯りの芯は、星の絵が上に重なるので抑えます。
    light = 0.30 * (1 - np.exp(-np.clip((light - 0.055) / 0.55, 0, 1) / 0.30)) ** 1.3
    rgb = np.array([9, 11, 17]) / 255 + light[..., None] * [0.50, 0.62, 0.98]
    image = Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).clip(0, 255).astype(np.uint8))
    image.resize((200, 200), Image.LANCZOS).save(out / "sky.webp", lossless=True, method=6)


def main():
    parser = argparse.ArgumentParser(description="クリスマスの背景（雪・レコード・街灯・夜空）を描きます。")
    parser.add_argument("out", nargs="?", type=Path, default=ROOT / "public/art/christmas", help="書き出し先")
    parser.add_argument("--draft", action="store_true", help="粗い下描き。形と明るさを試すとき")
    options = parser.parse_args()
    scale, samples, resolution = (220, 96, 900) if options.draft else (400, 1024, 1700)
    options.out.mkdir(parents=True, exist_ok=True)
    start = time.time()
    star(options.out)
    sky(options.out)
    grade(render("warm", scale, samples, resolution), render("cool", scale, samples, resolution), positions(scale, resolution), scale, options.out)
    for file in sorted(options.out.glob("*.webp")):
        print(f"{file.name}: {file.stat().st_size / 1000:.0f} KB")
    print(f"{time.time() - start:.0f}秒")


if __name__ == "__main__":
    main()
