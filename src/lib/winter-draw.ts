import { BARS } from "./album-playback";

/*
 * もみの枝・電球・雪の描き方です。時計や画面の都合は持たず、渡された面に描くだけなので、
 * サイト（Garland.tsx・Snow.tsx）と、Remotionで作る告知動画の両方で同じ絵になります。
 */

/** 毎回同じ絵になる乱数。読み込むたびに枝ぶりや雪の位置が変わらないようにします。 */
export function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function sprite(size: number, paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  paint(canvas.getContext("2d")!);
  return canvas;
}

// 街灯の白熱色を主役に、赤と、写真の光の筋の青を少しだけ混ぜます。
const colors = ["255 206 138", "255 96 78", "164 194 255"] as const;

export type Bulb = { x: number; y: number; tilt: number; hue: 0 | 1 | 2; bar: number; level: number };

/** 電球の光のにじみ。1色につき1枚だけ描いて使い回します。 */
export function drawGlows() {
  return colors.map((color) => sprite(160, (context) => {
    const glow = context.createRadialGradient(80, 80, 0, 80, 80, 80);
    glow.addColorStop(0, `rgb(${color} / 95%)`);
    glow.addColorStop(0.09, `rgb(${color} / 60%)`);
    glow.addColorStop(0.24, `rgb(${color} / 20%)`);
    glow.addColorStop(0.55, `rgb(${color} / 5%)`);
    glow.addColorStop(1, `rgb(${color} / 0%)`);
    context.fillStyle = glow;
    context.fillRect(0, 0, 160, 160);
  }));
}

/** 再生していないときの、電球1つずつの明るさ。わずかに差を付けて、そろいすぎないようにします。 */
export const restingLevel = (index: number) => 0.6 + ((index * 7) % 5) * 0.045;

/** 開いたときに左から順に灯る割合（0〜1）。secondsは表示してからの秒数です。 */
export const litUp = (index: number, count: number, seconds: number) =>
  Math.min(1, Math.max(0, (seconds - 0.15 - (index / count) * 1.1) / 0.45));

/** 幅に合わせて枝を1回描き、電球の位置を返します。 */
export function drawBranch(context: CanvasRenderingContext2D, width: number): Bulb[] {
  const random = seeded(1224);
  const swags = Math.max(1, Math.round(width / 580));
  const step = width / swags;
  const sag = width < 640 ? 34 : 54;
  const wire = (x: number) => 5 + sag * (1 - ((((x % step) + step) % step) / step * 2 - 1) ** 2);
  const count = width < 640 ? 13 : width < 1100 ? 22 : BARS;

  const bulbs = Array.from({ length: count }, (_, i): Bulb => {
    const x = ((i + 0.5) / count) * width + (random() - 0.5) * 10;
    return {
      x, y: wire(x) + 15 + random() * 11, tilt: (random() - 0.5) * 0.7,
      hue: i % 7 === 3 ? 1 : i % 7 === 6 ? 2 : 0,
      bar: Math.floor(((i + 0.5) / count) * BARS), level: 0,
    };
  });
  const nearest = (x: number, y: number) => {
    let lit = 0;
    for (const bulb of bulbs) {
      const distance = (bulb.x - x) ** 2 + (bulb.y - y) ** 2;
      if (distance < 5000) lit = Math.max(lit, Math.exp(-distance / 900));
    }
    return lit;
  };

  // 小枝を1本ずつ、針葉を左右に付けながら重ねます。電球に近い葉ほど明るい緑になります。
  context.lineCap = "round";
  const sprig = (x: number, y: number, angle: number, length: number, shade: number) => {
    for (let along = 0; along < length; along += 1.5) {
      const px = x + Math.cos(angle) * along;
      const py = y + Math.sin(angle) * along;
      const lit = nearest(px, py);
      for (const side of [-1, 1]) {
        const turn = angle + side * (0.62 + random() * 0.32);
        const needle = (6.5 + random() * 5) * (1 - 0.55 * (along / length));
        const tone = shade * (0.65 + random() * 0.55);
        const snow = Math.sin(turn) < -0.2 && random() < 0.2;
        context.strokeStyle = snow
          ? `rgb(214 220 228 / ${0.28 + lit * 0.4})`
          : `rgb(${(16 + lit * 104) * tone} ${(40 + lit * 92) * tone} ${(31 + lit * 28) * tone})`;
        context.lineWidth = snow ? 1.5 : 1.15;
        context.beginPath();
        context.moveTo(px, py);
        context.lineTo(px + Math.cos(turn) * needle, py + Math.sin(turn) * needle);
        context.stroke();
      }
    }
  };
  for (const layer of [0.55, 0.8, 1.1]) {
    for (let x = -30; x < width + 30; x += 8) {
      const slope = Math.atan2(wire(x + 4) - wire(x - 4), 8);
      const forward = random() < 0.5 ? 0 : Math.PI;
      const spread = (random() - 0.5) * 1.5 + (layer < 0.6 ? 0.35 : 0) * (forward ? -1 : 1);
      sprig(x + random() * 6, wire(x) + (random() - 0.5) * 5, slope + forward + spread, 15 + random() * 17, layer);
    }
  }

  // 赤い実。3粒ずつ、電球のあいだに少しだけ付けます。
  for (let i = 0; i < swags * 3; i++) {
    const cx = ((i + 0.5) / (swags * 3)) * width + (random() - 0.5) * 30;
    const cy = wire(cx) + 2;
    for (const [dx, dy] of [[-4, 1], [3.5, -1.5], [1, 5]]) {
      const lit = 0.55 + nearest(cx, cy) * 0.6;
      const berry = context.createRadialGradient(cx + dx - 1.2, cy + dy - 1.4, 0.2, cx + dx, cy + dy, 3.9);
      berry.addColorStop(0, `rgb(255 176 160 / ${Math.min(1, lit + 0.2)})`);
      berry.addColorStop(0.3, `rgb(${200 * lit} ${34 * lit} ${36 * lit})`);
      berry.addColorStop(1, `rgb(${84 * lit} ${8 * lit} ${16 * lit})`);
      context.fillStyle = berry;
      context.beginPath();
      context.arc(cx + dx, cy + dy, 3.7, 0, 6.29);
      context.fill();
    }
  }
  return bulbs;
}

/** 電球を、それぞれの明るさ（level）で描きます。 */
export function drawBulbs(context: CanvasRenderingContext2D, bulbs: Bulb[], glows: HTMLCanvasElement[]) {
  for (const bulb of bulbs) {
    const color = colors[bulb.hue];
    context.globalCompositeOperation = "source-over";
    context.save();
    context.translate(bulb.x, bulb.y);
    context.rotate(bulb.tilt);
    context.fillStyle = "rgb(22 34 28)";
    context.fillRect(-2.2, -10, 4.4, 5);
    context.fillStyle = `rgb(${color} / ${0.24 + bulb.level * 0.76})`;
    context.beginPath();
    context.moveTo(-2.6, -5.5);
    context.bezierCurveTo(-6, 0, -4.2, 5.4, 0, 8.4);
    context.bezierCurveTo(4.2, 5.4, 6, 0, 2.6, -5.5);
    context.fill();
    context.fillStyle = `rgb(255 250 240 / ${0.12 + bulb.level * 0.8})`;
    context.beginPath();
    context.ellipse(0, 0.4, 1.7, 3.6, 0, 0, 6.29);
    context.fill();
    context.restore();
    context.globalCompositeOperation = "lighter";
    const radius = 30 + bulb.level * 46;
    context.globalAlpha = 0.1 + bulb.level * 0.72;
    context.drawImage(glows[bulb.hue], bulb.x - radius, bulb.y - radius, radius * 2, radius * 2);
    context.globalAlpha = 1;
  }
  context.globalCompositeOperation = "source-over";
}

export type Flake = { x: number; y: number; depth: number; size: number; speed: number; sprite: number; sway: number };

/** ジャケットの写真の雪と同じ、輪郭のそろわない小さな塊を数種類だけ先に描いておきます。 */
export function drawFlakes() {
  const random = seeded(12);
  return Array.from({ length: 6 }, () => sprite(64, (context) => {
    for (let i = 0; i < 6; i++) {
      const x = 32 + (random() - 0.5) * 18;
      const y = 32 + (random() - 0.5) * 18;
      const radius = 6 + random() * 11;
      const soft = context.createRadialGradient(x, y, 0, x, y, radius);
      soft.addColorStop(0, "rgb(250 243 232 / 80%)");
      soft.addColorStop(0.5, "rgb(240 231 219 / 42%)");
      soft.addColorStop(1, "rgb(230 222 212 / 0%)");
      context.fillStyle = soft;
      context.fillRect(0, 0, 64, 64);
    }
  }));
}

export function scatterFlakes(width: number, height: number): Flake[] {
  const random = seeded(2026);
  const count = Math.round(Math.min(130, Math.max(46, (width * height) / 11000)));
  return Array.from({ length: count }, () => {
    // 小さな雪を多く、手前の大きな雪はごく少なくします。
    const depth = random() ** 3.4;
    return {
      x: random() * width, y: random() * height, depth,
      size: 4 + depth * 34, speed: 34 + depth * 210,
      sprite: Math.floor(random() * 6), sway: random() * 6.28,
    };
  });
}

/** streakは流れて伸びて見える度合い（0〜1）。止まっているときは0です。 */
export function drawFlake(context: CanvasRenderingContext2D, sprites: HTMLCanvasElement[], flake: Flake, streak: number) {
  // 手前の大きな雪ほど、ピントが外れたように淡くします。
  context.globalAlpha = 0.85 - flake.depth * 0.5;
  context.save();
  context.translate(flake.x, flake.y);
  // 写真と同じく、左上から右下へ流れる向きに少し伸ばします。
  context.rotate(1.12);
  const length = flake.size * (1.25 + streak * 0.5);
  context.drawImage(sprites[flake.sprite], -length / 2, -flake.size / 2, length, flake.size);
  context.restore();
  context.globalAlpha = 1;
}
