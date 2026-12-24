"use client";

import { useEffect, useRef, type ReactNode, type RefObject, type TouchEvent } from "react";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ChevronDown } from "lucide-react";
import { clamp, mix, Night, smooth, standTree, type View } from "../../lib/night";
import { isPhone, onFrame, prefersStill, wake, winter } from "../../lib/winter";
import NightStage, { dressStage, lightStage, starSource } from "./NightStage";
import { treeOnScreen, type PageTree } from "./PageLights";

/** 閉じているときのバーと、再生画面とで、同じ役割の部品。開閉のときに互いの位置へ移ります。 */
const pairs = [[".xm-dock .xm-song", ".xm-deck .xm-song"], [".xm-dock .xm-keys", ".xm-deck .xm-keys"], [".xm-dock .xm-line", ".xm-seek"]];

function carry(opening: boolean) {
  for (const [small, large] of pairs) {
    const node = document.querySelector<HTMLElement>(large)!;
    const from = document.querySelector(small)!.getBoundingClientRect();
    const to = node.getBoundingClientRect();
    const size = large === ".xm-seek" ? from.width / to.width : clamp(from.height / to.height, 0.45, 1);
    const away = {
      transform: `translate(${from.x + from.width / 2 - to.x - to.width / 2}px, ${from.y + from.height / 2 - to.y - to.height / 2}px) scale(${size})`,
    };
    const here = { transform: "none" };
    node.animate(opening ? [away, here] : [here, away], {
      duration: opening ? 640 : 380,
      easing: opening ? "cubic-bezier(0.22, 1, 0.36, 1)" : "cubic-bezier(0.5, 0, 0.75, 0.3)",
    });
  }
}

/**
 * 全画面の再生画面です。ページの奥でぼけていたツリーにピントが合い、紙面のほうがぼけて消えます。
 * ピント（focus）はひとつの値で、開くと1、閉じると0へ動きます。途中でも逆向きに変えられ、下へなぞると指に付いてきます。
 * 画面の重なり・背後の操作の停止・Escapeや戻る操作は、ブラウザ標準のdialogに任せています。
 */
export default function NowPlaying({ isOpen, onClose, tree, isAway, children }: {
  isOpen: boolean;
  onClose: () => void;
  tree: RefObject<PageTree | null>;
  /** 紙面のツリーを、こちらで預かっている間はtrue。 */
  isAway: RefObject<boolean>;
  /** 曲名と操作。 */
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pull = useRef<(to: number, seconds: number) => void>(null);
  const hold = useRef<(focus: number) => void>(null);
  const seen = useRef(false);

  useEffect(() => {
    const box = dialog.current!;
    const scene = stage.current!;
    const floor = scene.querySelector<HTMLElement>(".xm-floor")!;
    const sky = scene.querySelector<HTMLElement>(".xm-sky")!;
    const deck = box.querySelector<HTMLElement>(".xm-deck")!;
    const back = box.querySelector<HTMLElement>(".xm-back")!;
    const front = document.querySelectorAll<HTMLElement>(".site-header, .xm-front, .site-footer");
    const paper = document.querySelector<HTMLElement>(".xm-front")!;
    const star = new Image();
    star.onload = wake;
    star.src = starSource;
    const night = new Night(canvas.current!, { scene: true, star });
    night.focus = 0;

    let near: View = night.view;
    let far: View = night.view;
    let from = 0;
    let to = 0;
    let time = 0;
    let length = 0;

    /** ピントを動かします。紙面と夜は、同じ値から決まるので、いつ止めても釣り合います。 */
    const show = (focus: number) => {
      night.focus = focus;
      night.snow = smooth(0.2, 1, focus);
      night.view = {
        x: mix(far.x, near.x, focus), y: mix(far.y, near.y, focus), unit: mix(far.unit, near.unit, focus),
        tall: mix(far.tall, near.tall, focus), blur: mix(far.blur, near.blur, focus),
      };
      const { x, y, unit } = night.view;
      floor.style.transform = focus < 1 ? `translate(${x - near.x}px, ${y - near.y}px) scale(${unit / near.unit})` : "";
      floor.style.opacity = sky.style.opacity = String(smooth(0.15, 0.9, focus));
      deck.style.opacity = back.style.opacity = String(smooth(0.45, 1, focus));
      const gone = smooth(0, 0.42, focus);
      for (const element of front) {
        element.style.opacity = gone ? String(1 - gone) : "";
        element.style.visibility = gone === 1 ? "hidden" : "";
      }
      // 大きな面をぼかすのはスマホでは重いので、PCだけにします。
      const lens = gone > 0 && gone < 1 && !prefersStill();
      paper.style.filter = lens && !isPhone() ? `blur(${gone * 12}px)` : "";
      paper.style.scale = lens ? String(1 + gone * 0.035) : "";
    };

    const layout = () => {
      const { innerWidth: width, innerHeight: height } = window;
      const phone = isPhone();
      const isWide = height < 480 && width > height;
      near = standTree(isWide
        ? { x: width * 0.27, top: 36, bottom: height - 14, width: width * 0.46 }
        : { x: width / 2, top: phone ? 84 : 80, bottom: deck.offsetTop - (phone ? 18 : 26), width: Math.min(width - (phone ? 32 : 120), 640), tallest: phone ? 2.85 : 2.6 });
      box.style.setProperty("--deck", `${Math.round(near.unit * 2)}px`);
      box.style.setProperty("--floor", `${deck.offsetTop}px`);
      night.sky = { left: -99, top: -99, right: isWide ? deck.offsetLeft : Infinity, bottom: isWide ? Infinity : deck.offsetTop, soft: 40 };
      night.brim = phone ? 56 : 0;
      floor.style.transformOrigin = `${near.x}px ${near.y}px`;
      dressStage(scene, near);
      night.resize();
    };

    /** 紙面だけの状態に戻します。戻る操作などで、ブラウザが動きを待たずに閉じたときも通ります。 */
    const rest = () => {
      if (box.open || !isAway.current) return;
      from = to = time = length = 0;
      show(0);
      if (tree.current) tree.current.canvas.style.visibility = "";
      isAway.current = false;
      wake();
    };

    pull.current = (target, seconds) => {
      if (target && !box.open) {
        // iPhoneのSafariは、指で開いても選択中の枠を出します。枠は、キーボードで開いたときと、開いてからキーを押したときに出します。
        box.toggleAttribute("data-touched", !document.activeElement?.matches(":focus-visible"));
        box.showModal();
        layout();
        // 紙面のツリーが見えていれば、その場所から。スクロールで見えなければ、その場でピントだけを合わせます。
        far = treeOnScreen(tree.current) ?? { ...near, unit: near.unit * 0.88, blur: 0.1 };
        isAway.current = true;
        if (tree.current) tree.current.canvas.style.visibility = "hidden";
        paper.style.transformOrigin = `50% ${window.innerHeight * 0.42 - paper.getBoundingClientRect().top}px`;
        box.querySelector<HTMLElement>(".xm-play")!.focus({ preventScroll: true });
      }
      from = night.focus;
      to = target;
      time = 0;
      length = prefersStill() ? 0 : seconds * Math.abs(to - from);
      wake();
    };
    hold.current = (focus) => { from = to = focus; time = length = 0; wake(); };

    const stop = onFrame((elapsed) => {
      if (!box.open) return false;
      time = Math.min(length, time + elapsed);
      const t = length ? time / length : 1;
      show(mix(from, to, to > from ? 1 - (1 - t) ** 3.4 : t * t * (3 - 2 * t)));
      night.heard = winter.heard;
      night.bands = winter.speed ? winter.bands : undefined;
      night.power = 0.6 + 0.4 * winter.speed;
      night.spin = winter.spin;
      night.step(elapsed, winter.speed);
      winter.spin = night.spin;
      lightStage(scene, night);
      night.draw();
      if (t === 1 && to === 0) {
        box.close();
        rest();
        return false;
      }
      return t < 1 || winter.speed > 0;
    });
    const resize = () => { if (box.open) { layout(); wake(); } };
    window.addEventListener("resize", resize);
    box.addEventListener("close", rest);
    return () => {
      stop();
      box.removeEventListener("close", rest);
      window.removeEventListener("resize", resize);
      show(0);
    };
  }, [tree, isAway]);

  useEffect(() => {
    if (isOpen) {
      pull.current!(1, seen.current ? 0.76 : 1.3);
      if (seen.current && !prefersStill()) carry(true);
      seen.current = true;
    } else if (dialog.current!.open) {
      if (!prefersStill()) carry(false);
      pull.current!(0, 0.48);
    }
  }, [isOpen]);

  // 下へなぞると、指の動きに合わせてピントが紙面へ戻ります。
  const swipe = useRef<{ x: number; y: number; at: number; down: number }>(null);
  const start = (event: TouchEvent) => {
    const touch = event.touches[0];
    swipe.current = event.touches.length === 1 && !(event.target as Element).closest(".xm-seek")
      ? { x: touch.clientX, y: touch.clientY, at: event.timeStamp, down: 0 } : null;
  };
  const move = (event: TouchEvent) => {
    const from = swipe.current;
    if (!from) return;
    const down = event.touches[0].clientY - from.y;
    if (!from.down && (down < 10 || down < Math.abs(event.touches[0].clientX - from.x) * 1.4)) return;
    from.down = Math.max(1, down);
    hold.current!(1 - clamp(down / (window.innerHeight * 0.8), 0, 0.85));
  };
  const end = (event: TouchEvent) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from?.down) return;
    if (from.down > 110 || from.down / (event.timeStamp - from.at) > 0.55) onClose();
    else pull.current!(1, 0.9);
  };

  return (
    <dialog ref={dialog} className="xm-now" aria-label="再生画面"
      onCancel={(event) => { event.preventDefault(); onClose(); }} onClose={onClose}
      onKeyDown={(event) => event.currentTarget.removeAttribute("data-touched")}
      onTouchStart={start} onTouchMove={move} onTouchEnd={end} onTouchCancel={end}>
      <NightStage ref={stage} />
      <canvas ref={canvas} className="xm-night" aria-hidden="true" />
      <IconButton variant="ghost" className="xm-back" label="アルバムに戻る" icon={<ChevronDown size={26} />} onClick={onClose} />
      <div className="xm-deck">{children}</div>
    </dialog>
  );
}
