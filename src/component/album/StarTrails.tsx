"use client";

import { useEffect, useRef } from "react";

/** 星の色。青白い星を多く、黄色や橙の星を少しだけ混ぜます。 */
const colors = ["198 207 255", "240 241 255", "255 241 205", "255 219 178"];
const colorShare = [0.56, 0.84, 0.95, 1];
/** シャッターを開けていた角度。どの星も同じだけ回ります。 */
const span = (34 * Math.PI) / 180;
/** 明るさの段階と、1本の軌跡の分け方（後ろほど淡く消えます）。 */
const levels = 6;
const parts = 7;
const seconds = 2.8;

type Star = { radius: number; angle: number };

// 毎回同じ星空になるよう、決まった種から乱数を作ります。
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** 半径1の円の中に、同じ密度で星を置きます。暗い星ほど多く、明るい星はわずかです。 */
function scatter(count: number) {
  const next = random(2025);
  const groups: Star[][] = Array.from({ length: colors.length * levels }, () => []);
  for (let index = 0; index < count; index++) {
    const radius = Math.sqrt(next());
    const angle = next() * Math.PI * 2;
    const tint = next();
    const level = Math.min(levels - 1, Math.floor(next() ** 4.2 * levels));
    groups[colorShare.findIndex((share) => tint < share) * levels + level].push({ radius, angle });
  }
  return groups;
}

/**
 * Horoscopeの夜空です。北極星を中心に長時間露光で撮った写真と同じように、星が弧を描きます。
 * 回転の中心は、同じ場面にあるジャケット（歌詞ページでは左上のジャケット）の真ん中です。
 * 開いたときに一度だけ、点の星が弧へ伸びます。動きを減らす設定では、伸びたあとの夜空だけを見せます。
 */
export default function StarTrails() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const jacket = element.parentElement?.querySelector(".scene-jacket") ?? element.closest("main")?.querySelector(".album-jacket");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let started = 0;
    let progress = 0;
    let groups: Star[][] = [];
    let view = { width: 0, height: 0, x: 0, y: 0, reach: 0 };

    const measure = () => {
      const box = element.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const center = jacket?.getBoundingClientRect() ?? box;
      const x = center.left + center.width / 2 - box.left;
      const y = center.top + center.height / 2 - box.top;
      const reach = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
      element.width = Math.round(box.width * ratio);
      element.height = Math.round(box.height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      view = { width: box.width, height: box.height, x, y, reach };
      groups = scatter(Math.round(Math.min(2100, (Math.PI * reach * reach) / 1500)));
    };

    const draw = () => {
      const { width, height, x, y, reach } = view;
      context.clearRect(0, 0, width, height);
      const turned = span * Math.max(progress, 0.002);
      groups.forEach((stars, group) => {
        const level = (group % levels) / (levels - 1);
        context.lineWidth = 0.7 + level * 1.1;
        for (let part = 0; part < parts; part++) {
          context.strokeStyle = `rgb(${colors[Math.floor(group / levels)]} / ${((0.1 + level ** 1.3 * 0.78) * ((part + 1) / parts) ** 1.4).toFixed(3)})`;
          context.lineCap = part === parts - 1 ? "round" : "butt";
          context.beginPath();
          for (const star of stars) {
            const radius = star.radius * reach;
            const from = star.angle + (turned * part) / parts;
            context.moveTo(x + Math.cos(from) * radius, y + Math.sin(from) * radius);
            context.arc(x, y, radius, from, star.angle + (turned * (part + 1)) / parts);
          }
          context.stroke();
        }
      });
    };

    const step = (now: number) => {
      started ||= now;
      const time = Math.min(1, (now - started) / (seconds * 1000));
      progress = 1 - (1 - time) ** 3;
      draw();
      frame = time < 1 ? requestAnimationFrame(step) : 0;
    };

    // 画面に入ってから伸ばします。大きさが変わったら、伸びた分はそのままに描き直します。
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      if (still.matches) {
        progress = 1;
        draw();
      } else frame = requestAnimationFrame(step);
    }, { threshold: 0.2 });
    const resized = new ResizeObserver(() => {
      measure();
      draw();
    });
    resized.observe(element);
    seen.observe(element);
    return () => {
      seen.disconnect();
      resized.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={canvas} className="scene-stars" aria-hidden="true" />;
}
