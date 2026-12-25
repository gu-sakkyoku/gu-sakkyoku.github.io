"use client";

import { Fragment, memo, useEffect, useMemo, useRef } from "react";
import type { LyricSource } from "../../data/christmas-lyrics";
import { readLyrics, spring, stopAt, timetable, type Line, type Mora, type Stop } from "../../lib/lyrics";
import { clamp, mix, smooth } from "../../lib/night";
import { onFrame, prefersStill, wake } from "../../lib/winter";

/** 歌った所と、これからの所の境目のやわらかさ（文字の大きさに対する比）。christmas.css の .xm-mora と同じ値です。 */
const SOFT = 0.3;
/** これより長く伸ばす声は、歌っている間だけふくらんで光ります（秒）。 */
const LONG = 0.9;
/** 自分で歌詞を動かしたあと、歌っている行へ戻るまで（ミリ秒）。 */
const BACK = 3000;
/** ばねが止まるまで（秒）と、その間の動きを何コマに分けて渡すか。 */
const LAST = 1;
const STEPS = 45;

/** いまの再生位置（秒）と、音が進んでいるかどうか。 */
export type Hear = () => { time: number; isPlaying: boolean };

// 時計が進むたびに全部の文字を描き直さないよう、ここは曲が変わるまで1度しか描きません。
const Verses = memo(function Verses({ lines, stops }: { lines: Line[]; stops: Stop[] }) {
  const rests = new Set(stops.filter(({ kind }) => kind === "rest").map(({ line }) => line));
  return (
    <ol>
      {lines.map(({ text, phrases, isApart }, i) => (
        <Fragment key={i}>
          {rests.has(i) && <li className="xm-rest" data-line={i} aria-hidden="true"><span><i /><i /><i /></span></li>}
          <li className="xm-verse" data-apart={isApart ? "" : undefined}>
            <button type="button" tabIndex={-1} aria-label={text} lang={/^[ -~]+$/.test(text) ? "en" : undefined}>
              {phrases.map((phrase, p) => (
                <span key={p} className="xm-phrase">
                  {phrase.map((mora, m) => <Fragment key={m}><span className="xm-mora">{mora.text}</span>{mora.space}</Fragment>)}
                </span>
              ))}
            </button>
          </li>
        </Fragment>
      ))}
    </ol>
  );
});

type Mark = Mora & {
  node: HTMLElement;
  left: number;
  /** この文字を歌う間に、光の先が進む範囲（行の左端から）。 */
  start: number;
  end: number;
  /** 前の文字から光が続かない所。行の先頭、空白や折り返しのあと、息継ぎのあとです。 */
  isHead: boolean;
  width: number;
  isOn?: boolean;
  x?: string;
  glow?: string;
};

/**
 * 歌詞を歌に付いて動かします。返した関数で止まります。
 * - 行の移動は、スクロール位置を先に決めてから、目に見えるずれだけをばねで戻します。指でのスクロールも、行を押す位置も、
 *   ブラウザの標準の動きのままです。
 * - 文字を光らせるのは、いま歌っている行だけです。音が止まれば、1コマも描きません。
 */
function follow(roll: HTMLElement, lines: Line[], stops: Stop[], hear: Hear, onSing: (seconds: number) => void) {
  const list = roll.querySelector("ol")!;
  const items = Array.from(roll.querySelectorAll<HTMLElement>("li, .xm-credit"));
  const rows = items.filter((item) => item.matches(".xm-verse"));
  const buttons = rows.map((row) => row.querySelector("button")!);
  const rests = new Map(items.filter((item) => item.matches(".xm-rest")).map((item) => [Number(item.dataset.line), item]));
  const moves = new Map<HTMLElement, { run: Animation; x: number; v: number; delay: number }>();
  const listen = new AbortController();
  /** 画面がいまどこまで進んだか（stopsの番号）。 */
  let place = NaN;
  let marks: Mark[] = [];
  let soft = 0;
  let clock = 0;
  let seen = 0;
  /** 最後に自分で歌詞を動かした時刻。0の間は、歌に付いていきます。 */
  let browsed = 0;
  let isStale = false;

  /* ---------- 行の移動 ---------- */

  /** ばねで動いている途中の、いまのずれと速さ。 */
  const drift = (item: HTMLElement) => {
    const move = moves.get(item);
    if (!move) return { x: 0, v: 0 };
    const seconds = Number(move.run.currentTime ?? 0) / 1000 - move.delay;
    return seconds > 0 ? spring(move.x, move.v, seconds) : move;
  };

  const launch = (item: HTMLElement, x: number, v: number, delay: number) => {
    moves.get(item)?.run.cancel();
    moves.delete(item);
    if (Math.abs(x) < 0.5 && Math.abs(v) < 5) return;
    const frames = Array.from({ length: STEPS + 1 }, (_, i) => (
      { transform: `translateY(${i < STEPS ? spring(x, v, (i / STEPS) * LAST).x.toFixed(2) : 0}px)` }));
    const run = item.animate(frames, { duration: LAST * 1000, delay: delay * 1000, fill: "backwards" });
    moves.set(item, { run, x, v, delay });
    run.onfinish = () => { if (moves.get(item)?.run === run) moves.delete(item); };
  };

  const anchor = () => parseFloat(getComputedStyle(list).paddingTop);
  /** いまの行が、決まった高さへ来るスクロール位置。 */
  const home = () => {
    const stop = stops[place];
    return (stop?.kind === "rest" ? rests.get(stop.line)! : rows[stop?.line ?? 0]).offsetTop - anchor();
  };

  /** change で並びとスクロール位置を変え、目に見えるずれをばねで戻します。lag を付けると、上の行から順に動きます。 */
  const glide = (change: () => void, lag = 0) => {
    if (prefersStill()) { change(); return; }
    const from = items.map((item) => item.offsetHeight ? item.offsetTop - roll.scrollTop + drift(item).x : NaN);
    change();
    const { scrollTop: top, clientHeight: tall } = roll;
    let order = 0;
    let gap = 0;
    items.forEach((item, i) => {
      const high = item.offsetHeight;
      if (!high) return;
      const to = item.offsetTop - top;
      // いま現れた点は、すぐ上の行と一緒に動かします。
      const start = Number.isNaN(from[i]) ? to + gap : from[i];
      gap = start - to;
      // 動いている途中で指が歌詞を送っても重ならないよう、画面の1つ外まで動かします。
      const isNear = Math.min(start, to) < tall * 2 && Math.max(start, to) > -tall;
      launch(item, isNear ? gap : 0, isNear ? drift(item).v : 0, lag * order);
      if (start > -high / 2 && order < 8) order++;
    });
  };

  /* ---------- 文字の光 ---------- */

  const measure = (line: number): Mark[] => {
    const nodes = Array.from(rows[line].querySelectorAll<HTMLElement>(".xm-mora"));
    soft = SOFT * parseFloat(getComputedStyle(buttons[line]).fontSize);
    const { morae } = lines[line];
    const isHead = (i: number) => (
      !i || Boolean(morae[i - 1].space) || nodes[i].offsetTop !== nodes[i - 1].offsetTop || morae[i].from - morae[i - 1].to > 0.05);
    return morae.map((mora, i) => {
      const node = nodes[i];
      const { offsetLeft: left, offsetWidth: width } = node;
      const head = isHead(i);
      return {
        ...mora, node, left, width, isHead: head,
        start: head ? left - soft : nodes[i - 1].offsetLeft + nodes[i - 1].offsetWidth,
        end: left + width + (i + 1 === morae.length || isHead(i + 1) ? soft : 0),
      };
    });
  };

  const paint = (time: number) => {
    const stop = stops[place];
    if (stop?.kind === "rest") { count(rests.get(stop.line)!, time - stop.at, stops[place + 1].at - stop.at); return; }
    const isStill = prefersStill();
    let front = 0;
    marks.forEach((mark, i) => {
      const { node, left, width, from, to } = mark;
      if (mark.isHead) {
        front = mark.start;
        for (let k = i; k < marks.length && (k === i || !marks[k].isHead) && time >= marks[k].from; k++) {
          front = mix(marks[k].start, marks[k].end, clamp((time - marks[k].from) / (marks[k].to - marks[k].from)));
        }
      }
      const x = `${clamp(isStill ? Infinity : front - left, -soft, width + soft).toFixed(1)}px`;
      if (x !== mark.x) node.style.setProperty("--x", mark.x = x);
      if (isStill) return;
      const isOn = time >= from;
      if (isOn !== mark.isOn) node.toggleAttribute("data-on", mark.isOn = isOn);
      const long = to - from;
      if (long < LONG) return;
      const glow = (smooth(0, Math.min(0.6, long * 0.45), time - from) * (1 - smooth(-Math.min(0.9, long * 0.4), 0.06, time - to))).toFixed(3);
      if (glow === mark.glow) return;
      node.style.setProperty("--glow", mark.glow = glow);
      node.toggleAttribute("data-glow", Number(glow) > 0);
    });
  };

  /** 歌のない間の、3つの点。次の歌い出しに近づくほど点が埋まり、直前に1度ふくらんで消えます。 */
  const count = (rest: HTMLElement, time: number, length: number) => {
    const group = rest.firstElementChild as HTMLElement;
    const isStill = prefersStill();
    const filled = clamp((time - 0.3) / (length - 1.1)) * 3;
    const leaving = isStill ? 0 : smooth(length - 0.7, length, time);
    const breath = isStill ? 0 : 0.055 * Math.sin((time / 3.4) * Math.PI * 2);
    const swell = leaving < 0.45 ? mix(1, 1.22, leaving / 0.45) : mix(1.22, 0, (leaving - 0.45) / 0.55);
    group.style.scale = (mix(0.7, 1, isStill ? 1 : smooth(0, 0.5, time)) * (1 + breath) * swell).toFixed(3);
    group.style.opacity = (smooth(0, 0.5, time) * (1 - smooth(0.6, 1, leaving))).toFixed(3);
    Array.from(group.children, (dot, i) => { (dot as HTMLElement).style.opacity = mix(0.3, 1, smooth(0, 1, filled - i)).toFixed(3); });
  };

  /* ---------- いまの行を変える ---------- */

  /** 自分で動かしている間と、歌い終えたあとは、全部の行にピントを合わせます。 */
  const free = () => roll.toggleAttribute("data-free", browsed > 0 || stops[place]?.kind === "end");

  const dress = () => {
    const stop = stops[place];
    const now = stop?.kind === "line" ? stop.line : -1;
    const next = stop?.line ?? 0;
    rows.forEach((row, i) => {
      row.toggleAttribute("data-now", i === now);
      if (i === now) buttons[i].setAttribute("aria-current", "true");
      else buttons[i].removeAttribute("aria-current");
      // 離れた行ほどぼかします。
      const away = stop?.kind === "rest" && i >= next ? i - next + 1 : Math.abs(i - next);
      row.style.setProperty("--away", String(Math.min(away, 5)));
      if (!roll.contains(document.activeElement)) buttons[i].tabIndex = i === next ? 0 : -1;
    });
    for (const [line, rest] of rests) rest.toggleAttribute("data-now", stop?.kind === "rest" && line === next);
    free();
  };

  const measureNow = () => {
    const stop = stops[place];
    marks = stop?.kind === "line" ? measure(stop.line) : [];
  };

  const turn = (to: number) => {
    const isNext = to === place + 1;
    for (const { node } of marks) {
      node.removeAttribute("data-on");
      node.removeAttribute("data-glow");
    }
    place = to;
    glide(() => {
      dress();
      if (!browsed) roll.scrollTop = home();
    }, isNext && !browsed ? 0.04 : 0);
    measureNow();
  };

  /** 開いたときは、見えている行が下から順に着きます。 */
  const enter = (to: number) => {
    place = to;
    dress();
    roll.scrollTop = home();
    measureNow();
    if (prefersStill()) return;
    let order = 0;
    for (const item of items) {
      const y = item.offsetTop - roll.scrollTop;
      if (!item.offsetHeight || y < -item.offsetHeight || y > roll.clientHeight) continue;
      launch(item, 40 + order * 14, 0, order * 0.035);
      order++;
    }
  };

  const stopFrames = onFrame(() => {
    // 再生画面が開くまでは、行の位置を測れません。
    if (!roll.clientHeight) return false;
    const { time, isPlaying } = hear();
    const now = performance.now();
    // 再生位置が飛び飛びに届く端末でもなめらかに光るよう、自分の時計を進めながら、少しずつ音へ合わせます。
    const guess = clock + (now - seen) / 1000;
    clock = isPlaying && !prefersStill() && Math.abs(time - guess) < 0.2 ? Math.max(clock, guess + (time - guess) * 0.12) : time;
    seen = now;
    const to = stopAt(stops, clock);
    if (Number.isNaN(place)) enter(to);
    // キーボードで行を選んでいる間は、選んだ行が画面の外へ出ないよう、戻らずに待ちます。
    else if (browsed && isPlaying && now - browsed > BACK && !roll.querySelector(":focus-visible")) { join(); isStale = true; }
    if (to !== place || isStale) { isStale = false; turn(to); }
    paint(clock);
    return isPlaying;
  });

  /* ---------- 自分で動かす ---------- */

  const browse = () => { browsed = performance.now(); free(); };
  const join = () => { browsed = 0; free(); };

  const { signal } = listen;
  const passive = { passive: true, signal };
  roll.addEventListener("wheel", browse, passive);
  roll.addEventListener("touchmove", browse, passive);
  // 指を離したあとの惰性の間も、動かしているものとして待ちます。
  roll.addEventListener("scroll", () => { if (browsed) browsed = performance.now(); }, passive);
  roll.addEventListener("click", (event) => {
    const line = buttons.indexOf((event.target as Element).closest("button") as HTMLButtonElement);
    if (line < 0) return;
    join();
    isStale = true;
    // 子音の頭が切れないよう、ほんの少し手前から。
    onSing(Math.max(0, lines[line].from - 0.1));
  }, { signal });
  roll.addEventListener("keydown", (event) => {
    const chosen = buttons.indexOf(document.activeElement as HTMLButtonElement);
    // 歌に付いて進んでいる間は、いまの行から数えます。
    const line = browsed ? chosen : stops[place]?.line ?? 0;
    const to = { ArrowDown: line + 1, ArrowUp: line - 1, Home: 0, End: rows.length - 1 }[event.key];
    if (chosen < 0 || to === undefined) return;
    event.preventDefault();
    const next = clamp(to, 0, rows.length - 1);
    browse();
    buttons[chosen].tabIndex = -1;
    buttons[next].tabIndex = 0;
    buttons[next].focus({ preventScroll: true });
    glide(() => { roll.scrollTop = rows[next].offsetTop - anchor(); });
  }, { signal });
  const resize = new ResizeObserver(() => {
    if (Number.isNaN(place) || !roll.clientHeight) return;
    if (!browsed) roll.scrollTop = home();
    measureNow();
    paint(clock);
  });
  resize.observe(list);
  resize.observe(roll);

  return () => {
    stopFrames();
    listen.abort();
    resize.disconnect();
    for (const { run } of moves.values()) run.cancel();
  };
}

/** 触らずに歌詞を追えるよう、スマホの画面が自動で暗くなるのを止めます。返した関数で元に戻ります。 */
function stayAwake() {
  if (!("wakeLock" in navigator)) return;
  let lock: WakeLockSentinel | undefined;
  let isOver = false;
  // 別のタブやアプリへ移ると、ブラウザが自動で解除します。戻ってきたら、もう一度止めます。
  const hold = () => {
    if (document.visibilityState !== "visible") return;
    navigator.wakeLock.request("screen").then((sentinel) => {
      if (isOver) sentinel.release();
      else lock = sentinel;
    }).catch(() => {}); // 省電力モードなどで断られても、歌詞は変わらず見られます。
  };
  hold();
  document.addEventListener("visibilitychange", hold);
  return () => {
    isOver = true;
    document.removeEventListener("visibilitychange", hold);
    lock?.release();
  };
}

/**
 * 歌に合わせて進む歌詞です。いま歌っている行が明るくなり、歌った文字まで光が満ちます。
 * 行を押すとそこから聴け、指やホイールで動かしたあとは、少し待つと歌っている行へ戻ります。
 */
export default function Lyrics({ source, isShown, isPlaying, hear, onSing }: {
  source: LyricSource;
  /** 画面に出ている間だけ動かします。 */
  isShown: boolean;
  isPlaying: boolean;
  hear: Hear;
  /** 押した行の頭から再生します。 */
  onSing: (seconds: number) => void;
}) {
  const roll = useRef<HTMLDivElement>(null);
  const sing = useRef(onSing);
  const lines = useMemo(() => readLyrics(source.text), [source]);
  const stops = useMemo(() => timetable(lines), [lines]);

  // 曲の長さが後から届いて onSing が替わっても、行の動きを初めからやり直さないようにします。
  useEffect(() => { sing.current = onSing; }, [onSing]);

  useEffect(() => {
    if (!isShown) return;
    const stop = follow(roll.current!, lines, stops, hear, (seconds) => sing.current(seconds));
    wake();
    return stop;
  }, [isShown, lines, stops, hear]);

  useEffect(() => isShown && isPlaying ? stayAwake() : undefined, [isShown, isPlaying]);

  return (
    <section className="xm-lyrics" aria-label="歌詞">
      <div className="xm-roll" ref={roll}>
        <Verses lines={lines} stops={stops} />
        {source.credit && <p className="xm-credit">{source.credit}</p>}
      </div>
    </section>
  );
}
