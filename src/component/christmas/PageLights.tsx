"use client";

import { useEffect, useRef, type RefObject } from "react";
import { clamp, Night, smooth, standTree } from "../../lib/night";
import { isPhone, onFrame, prefersStill, wake, winter } from "../../lib/winter";

export type PageTree = { canvas: HTMLCanvasElement; night: Night };

/** 題名の右、曲目の上の空いている所にツリーを立てます。題名がジャケットの下へ回る幅では、ジャケットの右に立てます。 */
function place(canvas: HTMLCanvasElement) {
  const front = canvas.parentElement!;
  const origin = canvas.getBoundingClientRect();
  const box = (selector: string) => front.querySelector(selector)!.getBoundingClientRect();
  const { width } = origin;
  const jacket = box(".xm-sleeve");
  const top = jacket.top - origin.top + 18;
  const bottom = jacket.bottom - origin.top;
  if (box(".xm-words").top >= jacket.bottom) {
    const x = (jacket.right + width) / 2;
    return standTree(isPhone()
      ? { x, top, bottom: bottom + 2, width: Math.min(150, width - jacket.right - 12), tall: 2.2, tallest: 3.1, blur: 0.115 }
      : { x, top, bottom: bottom - 4, width: 320, tall: 2.05 });
  }
  const title = document.createRange();
  title.selectNodeContents(front.querySelector("h1")!);
  const x = Math.max(title.getBoundingClientRect().right + 40, Math.min(width / 2 + 480, width - 110));
  return standTree({ x, top, bottom: bottom - 4, width: Math.min(400, 2 * (width - x) + 120), tall: 2.05, tallest: 3.4 });
}

/**
 * アルバムの紙面に置く、ピントの外れたツリーです。開いた瞬間だけピントが合い、すぐ手前のジャケットへ移ります。
 * 再生すると、このツリーにピントが合いながら再生画面へ変わります（NowPlaying.tsx）。その間はここでは描きません。
 */
export default function PageLights({ tree, isAway }: { tree: RefObject<PageTree | null>; isAway: RefObject<boolean> }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const night = new Night(canvas, { scene: false });
    tree.current = { canvas, night };
    let opening = prefersStill() ? 1 : 0;
    let odd = false;

    const settle = () => {
      night.view = place(canvas);
      night.resize();
      wake();
    };
    settle();

    const stop = onFrame((elapsed) => {
      if (isAway.current) return false;
      opening = Math.min(1, opening + elapsed / 1.9);
      night.focus = 1 - smooth(0.15, 1, opening);
      night.heard = winter.heard;
      night.bands = winter.speed ? winter.bands : undefined;
      night.power = winter.heard < 1 ? 0.6 + 0.4 * winter.speed : 1;
      night.spin = winter.spin;
      night.step(elapsed, winter.speed);
      winter.spin = night.spin;
      // ぼけた光はゆっくりしか変わらないので、開いた直後のほかは1コマおきに描けば足ります。
      odd = !odd;
      const moving = opening < 1 || winter.speed > 0;
      if ((opening < 1 || odd || !moving) && canvas.getBoundingClientRect().bottom > 0) night.draw();
      return moving;
    });
    const resize = new ResizeObserver(settle);
    resize.observe(canvas.parentElement!);
    // 書体が後から届いて題名の幅が変わったときも、重ならない位置へ置き直します。
    document.fonts.ready.then(settle);
    return () => { stop(); resize.disconnect(); tree.current = null; };
  }, [tree, isAway]);

  return <canvas ref={ref} className="xm-lights" aria-hidden="true" />;
}

/** ツリーが画面に見えているときだけ、その位置を画面の座標で返します。 */
export function treeOnScreen(tree: PageTree | null) {
  if (!tree || !(tree.night.view.unit > 0)) return undefined;
  const { left, top } = tree.canvas.getBoundingClientRect();
  const { view } = tree.night;
  const y = view.y + top;
  return y > clamp(window.innerHeight * 0.12, 60, 120) ? { ...view, x: view.x + left, y } : undefined;
}
