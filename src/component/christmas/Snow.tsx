"use client";

import { useEffect, useRef } from "react";
import { fit, onFrame, prefersStill, wake, winter } from "../../lib/winter";
import { drawFlake, drawFlakes, scatterFlakes, seeded, type Flake } from "../../lib/winter-draw";

/**
 * 画面の奥に降る雪です。止まっている間は写真のように空中で静止し、曲を再生すると降り出します。
 * 開いた直後の数秒と、スクロールした間だけは、再生していなくても少し舞います（スノードームを揺らしたように）。
 * 動きを減らす設定では、最初から最後まで静止した雪だけを描きます。
 */
export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const sprites = drawFlakes();
    const random = seeded(7);
    let scene = fit(canvas);
    let flakes: Flake[] = [];
    let speed = 0;
    let stir = prefersStill() ? 0 : 1;
    let settle = 3;

    const draw = () => {
      scene.context.clearRect(0, 0, scene.width, scene.height);
      for (const flake of flakes) drawFlake(scene.context, sprites, flake, Math.min(1, speed));
    };
    const reset = () => {
      scene = fit(canvas);
      flakes = scatterFlakes(scene.width, scene.height);
      draw();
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

    reset();
    const resize = new ResizeObserver(() => {
      if (canvas.clientWidth !== scene.width || canvas.clientHeight !== scene.height) reset();
    });
    resize.observe(canvas);
    if (prefersStill()) return () => resize.disconnect();

    const shake = () => { stir = Math.max(stir, 0.55); settle = Math.max(settle, 0.25); wake(); };
    window.addEventListener("scroll", shake, { passive: true });
    const stop = onFrame(frame);
    return () => { stop(); resize.disconnect(); window.removeEventListener("scroll", shake); };
  }, []);

  return <canvas ref={ref} className="xm-snow" aria-hidden="true" />;
}
