"use client";

import { useEffect, useRef } from "react";
import { Night, smooth, standTree } from "../../lib/night";
import { isPhone, onFrame, prefersStill, wake } from "../../lib/winter";
import NightStage, { dressStage, lightStage, starSource } from "./NightStage";

/**
 * トップの夜。再生画面と同じ場所です。開くと、灯りがレコードの溝からのぼって、頂点まで全部ともります。
 * 雪とレコードは、開いた直後の数秒とスクロールした間だけ動き、あとは写真のように止まります。
 */
export default function HomeNight() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const star = new Image();
    star.onload = wake;
    star.src = starSource;
    const night = new Night(canvas.current!, { scene: true, star });
    let speed = prefersStill() ? 0 : 1;
    let left = speed * 5;
    let climb = 1 - speed;

    const place = () => {
      const { clientWidth: width } = canvas.current!;
      const phone = isPhone();
      night.view = standTree(phone
        ? { x: width / 2, top: 88, bottom: 392, width: width - 40, tallest: 2.2 }
        : { x: Math.min(width * 0.74, width / 2 + 330), top: 100, bottom: 590, width: width * 0.42 });
      // 雪は、ヘッダーと題名には掛けません。題名の右端から先にだけ降らせます。
      const words = Math.max(...Array.from(document.querySelectorAll(".xm-home-words > :not(.xm-acts)"), (item) => item.getBoundingClientRect().right));
      night.sky = phone
        ? { left: -99, top: 64, right: Infinity, bottom: 420, soft: 40 }
        : { left: words, top: 72, right: Infinity, bottom: 640, soft: 120 };
      night.brim = phone ? 56 : 0;
      dressStage(stage.current!, night.view);
      night.resize();
      wake();
    };
    place();

    const stop = onFrame((elapsed) => {
      left = Math.max(0, left - elapsed);
      speed += ((left ? 1 : 0) - speed) * Math.min(1, elapsed * 1.6);
      if (!left && speed < 0.01) speed = 0;
      climb = Math.min(1, climb + elapsed / 2.6);
      night.heard = smooth(0, 1, climb);
      night.step(elapsed, speed);
      lightStage(stage.current!, night);
      night.draw();
      return speed > 0;
    });
    const stir = () => {
      if (prefersStill() || window.scrollY > window.innerHeight) return;
      left = Math.max(left, 0.6);
      wake();
    };
    const resize = new ResizeObserver(place);
    resize.observe(canvas.current!);
    window.addEventListener("scroll", stir, { passive: true });
    return () => { stop(); resize.disconnect(); window.removeEventListener("scroll", stir); };
  }, []);

  return (
    <>
      <NightStage ref={stage} priority />
      <canvas ref={canvas} className="xm-night" aria-hidden="true" />
    </>
  );
}
