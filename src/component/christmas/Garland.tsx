"use client";

import { useEffect, useRef } from "react";
import { fit, onFrame, prefersStill, winter } from "../../lib/winter";
import { drawBranch, drawBulbs, drawGlows, litUp, restingLevel, type Bulb } from "../../lib/winter-draw";

/**
 * ヘッダーの下に渡した、もみの枝と電球です。
 * 枝は最初に一度だけ描き、電球の明るさだけを変えます。左の電球が低い音、右の電球が高い音で、
 * 曲を再生するとプレイヤーの白い棒と同じ動きで明滅します。再生していない間は静かに灯ったままです。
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
    let clock = 0;
    let visible = true;

    const build = () => {
      scene = fit(light);
      const { context, width } = fit(branch);
      bulbs = drawBranch(context, width);
    };
    const draw = () => {
      scene.context.clearRect(0, 0, scene.width, scene.height);
      drawBulbs(scene.context, bulbs, glows);
    };
    const rest = () => {
      bulbs.forEach((bulb, i) => { bulb.level = restingLevel(i); });
      draw();
    };
    const frame = (elapsed: number) => {
      clock += elapsed;
      let moving = clock < 2.2;
      bulbs.forEach((bulb, i) => {
        const target = winter.playing ? Math.min(1, 0.16 + winter.bars[bulb.bar] * 1.05) : restingLevel(i);
        const change = (target * litUp(i, bulbs.length, clock) - bulb.level) * Math.min(1, elapsed * (winter.playing ? 22 : 5));
        if (Math.abs(change) > 0.0015) moving = true;
        bulb.level += change;
      });
      if (visible) draw();
      return moving || winter.playing;
    };

    build();
    if (still) rest();
    let width = branch.clientWidth;
    const resize = new ResizeObserver(() => {
      if (branch.clientWidth === width) return;
      width = branch.clientWidth;
      build();
      rest();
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
