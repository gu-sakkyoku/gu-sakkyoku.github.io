"use client";

import { useEffect, useRef } from "react";
import { fit, onFrame, prefersStill, seeded, wake, winter } from "../../lib/winter";

type Flake = { x: number; y: number; depth: number; size: number; speed: number; sprite: number; sway: number };

/** ジャケットの写真の雪と同じ、輪郭のそろわない小さな塊を数種類だけ先に描いておきます。 */
function drawSprites() {
  const random = seeded(12);
  return Array.from({ length: 6 }, () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const context = canvas.getContext("2d")!;
    for (let i = 0; i < 6; i++) {
      const x = 32 + (random() - 0.5) * 20;
      const y = 32 + (random() - 0.5) * 20;
      const radius = 7 + random() * 11;
      const glow = context.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, "rgb(236 228 216 / 70%)");
      glow.addColorStop(0.55, "rgb(226 217 206 / 34%)");
      glow.addColorStop(1, "rgb(220 212 204 / 0%)");
      context.fillStyle = glow;
      context.fillRect(0, 0, 64, 64);
    }
    return canvas;
  });
}

/**
 * 画面の奥に降る雪です。止まっている間は写真のように空中で静止し、曲を再生すると降り出します。
 * 開いた直後の数秒と、スクロールした間だけは、再生していなくても少し舞います（スノードームを揺らしたように）。
 * 動きを減らす設定では、最初から最後まで静止した雪だけを描きます。
 */
export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const sprites = drawSprites();
    const random = seeded(2026);
    let scene = fit(canvas);
    let flakes: Flake[] = [];
    let speed = 0;
    let stir = prefersStill() ? 0 : 1;
    let settle = 3;

    const scatter = () => {
      scene = fit(canvas);
      const count = Math.round(Math.min(130, Math.max(46, (scene.width * scene.height) / 11000)));
      flakes = Array.from({ length: count }, () => {
        const depth = random() ** 2.4;
        return {
          x: random() * scene.width, y: random() * scene.height, depth,
          size: 5 + depth * 34, speed: 34 + depth * 210,
          sprite: Math.floor(random() * sprites.length), sway: random() * 6.28,
        };
      });
    };

    const draw = () => {
      const { context, width, height } = scene;
      context.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        // 手前の大きな雪ほど、ピントが外れたように淡くします。
        context.globalAlpha = 0.72 - flake.depth * 0.42;
        context.save();
        context.translate(flake.x, flake.y);
        // 写真と同じく、左上から右下へ流れる向きに少し伸ばします。
        context.rotate(1.12);
        const length = flake.size * (1.25 + Math.min(1, speed) * 0.5);
        context.drawImage(sprites[flake.sprite], -length / 2, -flake.size / 2, length, flake.size);
        context.restore();
      }
    };

    const frame = (elapsed: number) => {
      settle = Math.max(0, settle - elapsed);
      if (!settle) stir = Math.max(0, stir - elapsed * 0.7);
      const bass = (winter.bars[1] + winter.bars[2] + winter.bars[3]) / 3;
      const target = Math.max(stir, winter.playing ? 0.62 + bass * 0.7 : 0);
      speed += (target - speed) * Math.min(1, elapsed * 3);
      if (speed < 0.004 && !target) speed = 0;
      const { width, height } = scene;
      for (const flake of flakes) {
        flake.sway += elapsed * speed * 1.4;
        flake.y += flake.speed * speed * elapsed;
        flake.x += (flake.speed * 0.48 + Math.sin(flake.sway) * 12) * speed * elapsed;
        if (flake.y > height + 24) { flake.y = -24; flake.x = random() * width * 1.2 - width * 0.2; }
        if (flake.x > width + 24) flake.x = -24;
      }
      draw();
      return speed > 0 || target > 0;
    };

    scatter();
    draw();
    const resize = new ResizeObserver(() => { scatter(); draw(); });
    resize.observe(canvas);
    if (prefersStill()) return () => resize.disconnect();

    const shake = () => { stir = Math.max(stir, 0.55); settle = Math.max(settle, 0.25); wake(); };
    window.addEventListener("scroll", shake, { passive: true });
    const stop = onFrame(frame);
    return () => { stop(); resize.disconnect(); window.removeEventListener("scroll", shake); };
  }, []);

  return <canvas ref={ref} className="xm-snow" aria-hidden="true" />;
}
