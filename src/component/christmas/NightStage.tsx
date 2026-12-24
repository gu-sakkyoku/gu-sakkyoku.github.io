import type { Ref } from "react";
import { site } from "../../data/site";
import { starOf, type Night, type View } from "../../lib/night";

export const starSource = "/art/christmas/star.webp";

/* eslint-disable @next/next/no-img-element -- 静的書き出しのため、用意した軽い画像をそのまま使います。 */

/**
 * 夜空と、雪の上のレコードです。灯りは、この上に重ねるcanvasへ lib/night.ts が描きます。
 * 雪の絵は、月明かりだけのものと灯りに照らされたものの2枚。灯りがともった分だけ、2枚目を濃くします。
 */
export default function NightStage({ ref, priority = false }: { ref?: Ref<HTMLDivElement>; priority?: boolean }) {
  const fetchPriority = priority ? "high" : "low";
  return (
    <div className="xm-stage" ref={ref} aria-hidden="true">
      <img src="/art/christmas/sky.webp" alt="" width={200} height={200} className="xm-sky" fetchPriority={fetchPriority} />
      <div className="xm-floor">
        <div className="xm-ground">
          <img src="/art/christmas/snow.webp" alt="" width={2000} height={983} fetchPriority={fetchPriority} />
          <img src="/art/christmas/snow-lit.webp" alt="" width={2000} height={983} className="xm-lit" fetchPriority={fetchPriority} />
        </div>
        {/* 盤と紙は雪の絵に入っています。ここで回るのは、紙に刷られた文字だけです。 */}
        <div className="xm-print">
          <img src={site.logoOnDarkLarge} alt="" width={1200} height={636} />
          <b>CHRISTMAS</b>
          <small>2026</small>
        </div>
      </div>
    </div>
  );
}

/** 雪・レコード・夜空を、灯りと同じ位置と大きさに合わせます。 */
export function dressStage(stage: HTMLElement, view: View) {
  const { style } = stage;
  style.setProperty("--x", `${view.x}px`);
  style.setProperty("--y", `${view.y}px`);
  style.setProperty("--unit", `${view.unit}px`);
  style.setProperty("--star", `${starOf(view).y}px`);
}

/** 灯りの数と強さに合わせて雪を照らし、レーベルを回します。 */
export function lightStage(stage: HTMLElement, night: Night) {
  stage.style.setProperty("--lit", (night.heard ** 0.45 * night.power).toFixed(3));
  stage.style.setProperty("--turn", `${(night.spin - 1.16).toFixed(4)}rad`);
}
