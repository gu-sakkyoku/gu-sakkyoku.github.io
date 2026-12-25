"use client";

import { useEffect, useRef, type ReactNode, type RefObject, type TouchEvent } from "react";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ChevronDown } from "lucide-react";
import { clamp, mix, Night, smooth, standTree, type View } from "../../lib/night";
import { isPhone, onFrame, prefersStill, wake, winter } from "../../lib/winter";
import NightStage, { dressStage, lightStage, starSource } from "./NightStage";
import { treeOnScreen, type PageTree } from "./PageLights";

/** 触らないまま、歌詞の下の操作を隠すまで（ミリ秒）。 */
const REST = 4000;

/** 0と1の間を動く値。途中でも、止めたり逆向きに変えたりできます。 */
class Lever {
  at = 0;
  to = 0;
  private from = 0;
  private time = 0;
  private length = 0;

  go(to: number, seconds: number) {
    this.from = this.at;
    this.to = to;
    this.time = 0;
    this.length = prefersStill() ? 0 : seconds * Math.abs(to - this.at);
  }

  set(at: number) {
    this.at = this.from = this.to = at;
    this.time = this.length = 0;
  }

  /** 秒数ぶん動かします。まだ途中なら true です。 */
  step(elapsed: number) {
    this.time = Math.min(this.length, this.time + elapsed);
    const t = this.length ? this.time / this.length : 1;
    this.at = mix(this.from, this.to, this.to > this.from ? 1 - (1 - t) ** 3.4 : t * t * (3 - 2 * t));
    return t < 1;
  }
}

const between = (from: View, to: View, amount: number): View => ({
  x: mix(from.x, to.x, amount), y: mix(from.y, to.y, amount), unit: mix(from.unit, to.unit, amount),
  tall: mix(from.tall, to.tall, amount), blur: mix(from.blur, to.blur, amount),
});

/** 歌詞の置き方。wide は左にツリー・右に歌詞、tall は画面いっぱい、short は横向きのスマホで左に歌詞・右に操作です。 */
function viewOfScreen() {
  const { innerWidth: width, innerHeight: height } = window;
  return width > height && height < 480 ? "short" : width >= 1024 && width >= height * 1.25 ? "wide" : "tall";
}

/** 閉じているときのバーと、再生画面とで、同じ役割の部品を互いの位置へ移します。 */
function carry(box: HTMLElement, opening: boolean, reading: boolean) {
  const song = reading && box.dataset.view === "tall" ? ".xm-head .xm-song" : ".xm-deck .xm-song";
  for (const [small, large] of [[".xm-dock .xm-song", song], [".xm-dock .xm-keys", ".xm-deck .xm-keys"], [".xm-dock .xm-line", ".xm-seek"]]) {
    const node = box.querySelector<HTMLElement>(large)!;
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

/** 縦長の画面では、曲名が操作の上から上端へ移って、歌詞に場所をゆずります。戻すときは逆です。 */
function hand(box: HTMLElement, reading: boolean) {
  if (box.dataset.view !== "tall") return;
  const [low, high] = [".xm-deck .xm-song", ".xm-head .xm-song"].map((song) => box.querySelector<HTMLElement>(song)!);
  const [from, to] = reading ? [low, high] : [high, low];
  const [start, end] = [from, to].map((song) => song.querySelector(".xm-song-title > span")!.getBoundingClientRect());
  const frame = to.getBoundingClientRect();
  const size = start.height / end.height;
  to.animate([{
    transformOrigin: "0 0",
    transform: `translate(${start.x - frame.x - (end.x - frame.x) * size}px, ${start.y - frame.y - (end.y - frame.y) * size}px) scale(${size})`,
  }, { transformOrigin: "0 0", transform: "none" }], { duration: 640, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
}

/**
 * 全画面の再生画面です。ページの奥でぼけていたツリーにピントが合い、紙面のほうがぼけて消えます。
 * ピント（focus）はひとつの値で、開くと1、閉じると0へ動きます。途中でも逆向きに変えられ、下へなぞると指に付いてきます。
 * 歌詞を開くと、横に広い画面ではツリーが左へ寄り、ほかの画面ではピントが手前の歌詞へ移って、ツリーは背景の丸い光になります。
 * 画面の重なり・背後の操作の停止・Escapeや戻る操作は、ブラウザ標準のdialogに任せています。
 */
export default function NowPlaying({ isOpen, onClose, isPlaying, isReading, reader, lyrics, head, tree, isAway, children }: {
  isOpen: boolean;
  onClose: () => void;
  isPlaying: boolean;
  /** 歌詞を出しているかどうか。 */
  isReading: boolean;
  /** 歌詞を出し入れするボタン。歌詞のない曲では何も置きません。 */
  reader: ReactNode;
  lyrics: ReactNode;
  /** 縦長の画面で歌詞を出している間、上端に置く小さなジャケットと曲名。 */
  head: ReactNode;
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
  const read = useRef<(reading: boolean) => void>(null);
  const seen = useRef(false);
  const live = useRef({ isPlaying, isReading });
  /** 最後に触れた時刻。 */
  const touched = useRef(0);

  useEffect(() => {
    const box = dialog.current!;
    const scene = stage.current!;
    const floor = scene.querySelector<HTMLElement>(".xm-floor")!;
    const sky = scene.querySelector<HTMLElement>(".xm-sky")!;
    const deck = box.querySelector<HTMLElement>(".xm-deck")!;
    const back = box.querySelector<HTMLElement>(".xm-back")!;
    const sheet = box.querySelector<HTMLElement>(".xm-sheet")!;
    const front = document.querySelectorAll<HTMLElement>(".site-header, .xm-front, .site-footer");
    const paper = document.querySelector<HTMLElement>(".xm-front")!;
    const star = new Image();
    star.onload = wake;
    star.src = starSource;
    const night = new Night(canvas.current!, { scene: true, star });
    night.focus = 0;

    const focus = new Lever();
    const page = new Lever();
    let near: View = night.view;
    let far: View = night.view;
    /** 歌詞を出している間の、ツリーの位置。 */
    let aside: View = night.view;
    let isWide = false;
    let edge = 0;

    /** ピントを動かします。紙面・夜・歌詞は、同じ2つの値から決まるので、いつ止めても釣り合います。 */
    const show = () => {
      const { at } = focus;
      // 歌詞の背景になる分だけ、ツリーのピントを外します。
      const soft = isWide ? 0 : page.at;
      const view = page.at ? between(near, aside, page.at) : near;
      night.focus = at * (1 - soft);
      night.melt = soft * at;
      night.snow = smooth(0.2, 1, at) * (1 - soft);
      night.sky.right = isWide ? mix(edge, window.innerWidth * 0.5, page.at) : edge;
      night.view = between(far, view, at);
      const { x, y, unit } = night.view;
      floor.style.transform = at < 1 || page.at ? `translate(${x - near.x}px, ${y - near.y}px) scale(${unit / near.unit})` : "";
      floor.style.opacity = String(smooth(0.15, 0.9, at) * (1 - soft));
      floor.style.visibility = soft === 1 ? "hidden" : "";
      sky.style.opacity = String(smooth(0.15, 0.9, at));
      deck.style.transform = isWide && page.at ? `translateX(${(aside.x - near.x) * page.at}px)` : "";
      // 歌詞ボタンは曲によって出入りするので、そのつど探します。
      for (const part of [deck, back, sheet, box.querySelector<HTMLElement>(".xm-reader")]) {
        if (part) part.style.opacity = String(smooth(0.45, 1, at));
      }
      const gone = smooth(0, 0.42, at);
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
      const view = box.dataset.view = viewOfScreen();
      const isShort = view === "short";
      isWide = view === "wide";
      near = standTree(isShort
        ? { x: width * 0.27, top: 36, bottom: height - 14, width: width * 0.46 }
        : { x: width / 2, top: phone ? 84 : 80, bottom: deck.offsetTop - (phone ? 18 : 26), width: Math.min(width - (phone ? 32 : 120), 640), tallest: phone ? 2.85 : 2.6 });
      box.style.setProperty("--deck", `${Math.round(near.unit * 2)}px`);
      box.style.setProperty("--floor", `${deck.offsetTop}px`);
      box.style.setProperty("--foot", `${height - deck.offsetTop - box.querySelector<HTMLElement>(".xm-seek")!.offsetTop}px`);
      aside = isWide
        ? standTree({ x: width * 0.275, top: 80, bottom: deck.offsetTop - 26, width: Math.min(width * 0.45, 640), tallest: 2.6 })
        : { x: width * 0.76, y: height * 0.9, unit: Math.max(width * 0.6, height * 0.32), tall: 2.7, blur: 0.15 };
      edge = isShort ? deck.offsetLeft : width + 99;
      night.sky = { left: -99, top: -99, right: edge, bottom: isShort ? Infinity : deck.offsetTop, soft: 40 };
      night.brim = phone ? 56 : 0;
      floor.style.transformOrigin = `${near.x}px ${near.y}px`;
      dressStage(scene, near);
      night.resize();
    };

    /** 紙面だけの状態に戻します。戻る操作などで、ブラウザが動きを待たずに閉じたときも通ります。 */
    const rest = () => {
      if (box.open || !isAway.current) return;
      focus.set(0);
      show();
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
        touched.current = performance.now();
      }
      focus.go(target, seconds);
      wake();
    };
    hold.current = (at) => { focus.set(at); wake(); };
    read.current = (reading) => {
      touched.current = performance.now();
      if (!box.open) { page.set(Number(reading)); return; }
      page.go(Number(reading), 0.8);
      if (!prefersStill()) hand(box, reading);
      wake();
    };

    const stop = onFrame((elapsed) => {
      if (!box.open) return false;
      const isPulling = focus.step(elapsed);
      const isTurning = page.step(elapsed);
      show();
      const { isPlaying, isReading } = live.current;
      if (isReading && isPlaying && performance.now() - touched.current > REST && !deck.querySelector(":focus-visible:not([data-touched] *)")) {
        box.toggleAttribute("data-quiet", true);
      }
      night.heard = winter.heard;
      night.bands = winter.speed ? winter.bands : undefined;
      night.power = 0.6 + 0.4 * winter.speed;
      night.spin = winter.spin;
      night.step(elapsed, winter.speed);
      winter.spin = night.spin;
      if (!floor.style.visibility) lightStage(scene, night);
      night.draw();
      if (!isPulling && focus.to === 0) {
        box.close();
        rest();
        return false;
      }
      return isPulling || isTurning || winter.speed > 0;
    });
    const resize = () => { if (box.open) { layout(); wake(); } };
    window.addEventListener("resize", resize);
    box.addEventListener("close", rest);
    return () => {
      stop();
      box.removeEventListener("close", rest);
      window.removeEventListener("resize", resize);
      focus.set(0);
      show();
    };
  }, [tree, isAway]);

  useEffect(() => { read.current!(isReading); }, [isReading]);

  // 歌詞のない曲へ移って歌詞ボタンが消えたら、選択中だったボタンの代わりに再生ボタンを選びます。
  const hasReader = Boolean(reader);
  useEffect(() => {
    const box = dialog.current!;
    if (!hasReader && box.open && document.activeElement === document.body) {
      box.querySelector<HTMLElement>(".xm-play")!.focus({ preventScroll: true });
    }
  }, [hasReader]);

  useEffect(() => {
    const { isReading } = live.current;
    const box = dialog.current!;
    if (isOpen) {
      pull.current!(1, seen.current ? 0.76 : 1.3);
      if (seen.current && !prefersStill()) carry(box, true, isReading);
      seen.current = true;
    } else if (box.open) {
      if (!prefersStill()) carry(box, false, isReading);
      pull.current!(0, 0.48);
    }
  }, [isOpen]);

  /** 触れている間と、触れた少しあとまでは、操作を出しておきます。 */
  const stir = () => {
    touched.current = performance.now();
    dialog.current!.removeAttribute("data-quiet");
  };

  useEffect(() => {
    live.current = { isPlaying, isReading };
    touched.current = performance.now();
    dialog.current!.removeAttribute("data-quiet");
    wake();
  }, [isPlaying, isReading]);

  // 下へなぞると、指の動きに合わせてピントが紙面へ戻ります。
  const swipe = useRef<{ x: number; y: number; at: number; down: number }>(null);
  const start = (event: TouchEvent) => {
    const touch = event.touches[0];
    swipe.current = event.touches.length === 1 && !(event.target as Element).closest(".xm-seek, .xm-roll")
      ? { x: touch.clientX, y: touch.clientY, at: event.timeStamp, down: 0 } : null;
  };
  const move = (event: TouchEvent) => {
    if ((event.target as Element).closest(".xm-roll")) stir();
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
    <dialog ref={dialog} className="xm-now" aria-label="再生画面" data-reading={isReading ? "" : undefined}
      onCancel={(event) => { event.preventDefault(); onClose(); }} onClose={onClose}
      onKeyDown={(event) => { event.currentTarget.removeAttribute("data-touched"); stir(); }}
      onPointerMove={(event) => { if (event.pointerType === "mouse") stir(); }} onWheel={stir}
      onClick={(event) => {
        // 歌詞の何もない所を押すと、下の操作を出し入れします。
        const { currentTarget: box, target } = event;
        const isBlank = (target as Element).closest(".xm-roll") && !(target as Element).closest("button");
        if (isBlank && isPlaying && !box.hasAttribute("data-quiet")) box.setAttribute("data-quiet", "");
        else stir();
      }}
      onTouchStart={start} onTouchMove={move} onTouchEnd={end} onTouchCancel={end}>
      <NightStage ref={stage} />
      <canvas ref={canvas} className="xm-night" aria-hidden="true" />
      <IconButton variant="ghost" className="xm-back" label="アルバムに戻る" icon={<ChevronDown size={26} />} onClick={onClose} />
      {reader}
      <div className="xm-sheet">
        {lyrics}
        <div className="xm-head" aria-hidden="true">{head}</div>
      </div>
      <div className="xm-deck">{children}</div>
    </dialog>
  );
}
