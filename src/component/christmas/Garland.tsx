"use client";

import { useEffect, useRef } from "react";
import { BARS } from "../../lib/album-playback";
import { fit, onFrame, prefersStill, seeded, winter } from "../../lib/winter";

type Bulb = { x: number; y: number; tilt: number; hue: 0 | 1 | 2; bar: number; level: number };

// 街灯の白熱色を主役に、赤と、写真の光の筋の青を少しだけ混ぜます。
const colors = ["255 206 138", "255 96 78", "164 194 255"] as const;

/** 電球の光のにじみ。1色につき1枚だけ描いて使い回します。 */
function drawGlows() {
  return colors.map((color) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 160;
    const context = canvas.getContext("2d")!;
    const glow = context.createRadialGradient(80, 80, 0, 80, 80, 80);
    glow.addColorStop(0, `rgb(${color} / 95%)`);
    glow.addColorStop(0.09, `rgb(${color} / 60%)`);
    glow.addColorStop(0.24, `rgb(${color} / 20%)`);
    glow.addColorStop(0.55, `rgb(${color} / 5%)`);
    glow.addColorStop(1, `rgb(${color} / 0%)`);
    context.fillStyle = glow;
    context.fillRect(0, 0, 160, 160);
    return canvas;
  });
}

/**
 * ヘッダーの下に渡した、もみの枝と電球です。
 * 枝は最初に一度だけ描き、電球の明るさだけを変えます。左の電球が低い音、右の電球が高い音で、
 * 曲を再生すると下のスペクトラムと同じ動きで明滅します。再生していない間は静かに灯ったままです。
 */
export default function Garland() {
  const branchRef = useRef<HTMLCanvasElement>(null);
  const lightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const branch = branchRef.current!;
    const light = lightRef.current!;
    const glows = drawGlows();
    const still = prefersStill();
    let scene = fit(light);
    let bulbs: Bulb[] = [];
    let clock = still ? 9 : 0;
    let visible = true;

    const build = () => {
      const random = seeded(1224);
      scene = fit(light);
      const { context, width } = fit(branch);
      const swags = Math.max(1, Math.round(width / 580));
      const step = width / swags;
      const sag = width < 640 ? 34 : 54;
      const wire = (x: number) => 5 + sag * (1 - ((((x % step) + step) % step) / step * 2 - 1) ** 2);
      const count = width < 640 ? 13 : width < 1100 ? 22 : BARS;

      bulbs = Array.from({ length: count }, (_, i) => {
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
    };

    const draw = () => {
      const { context, width, height } = scene;
      context.clearRect(0, 0, width, height);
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
    };

    const frame = (elapsed: number) => {
      clock += elapsed;
      let moving = clock < 2.2;
      bulbs.forEach((bulb, i) => {
        // 開いたときに左から順に灯り、その後は曲の音に合わせます。
        const lit = Math.min(1, Math.max(0, (clock - 0.15 - (i / bulbs.length) * 1.1) / 0.45));
        const target = winter.playing ? 0.16 + winter.bars[bulb.bar] * 1.05 : 0.6 + ((i * 7) % 5) * 0.045;
        const next = bulb.level + (Math.min(1, target) * lit - bulb.level) * Math.min(1, elapsed * (winter.playing ? 22 : 5));
        if (Math.abs(next - bulb.level) > 0.0015) moving = true;
        bulb.level = next;
      });
      if (visible) draw();
      return moving || winter.playing;
    };

    const settle = () => {
      bulbs.forEach((bulb, i) => { bulb.level = 0.6 + ((i * 7) % 5) * 0.045; });
      draw();
    };
    build();
    if (still) settle();
    let width = branch.clientWidth;
    const resize = new ResizeObserver(() => {
      if (branch.clientWidth === width) return;
      width = branch.clientWidth;
      build();
      settle();
    });
    resize.observe(branch);
    const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    watch.observe(light);
    const stop = still ? undefined : onFrame(frame);
    return () => { stop?.(); resize.disconnect(); watch.disconnect(); };
  }, []);

  return (
    <figure className="xm-garland" aria-hidden="true">
      <canvas ref={branchRef} />
      <canvas ref={lightRef} />
    </figure>
  );
}
