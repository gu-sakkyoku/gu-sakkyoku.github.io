import { BARS } from "./album-playback";

/**
 * クリスマスのページで動くもの（雪・電球・レコード・スペクトラム）の共通の時計です。
 * プレイヤーが曲の状態を書き、雪と電球がそれを読みます。動くものがなくなれば自分で止まり、
 * 止まっている間は1コマも計算しません（別のタブを見ている間は、ブラウザが止めます）。
 */
export const winter = {
  playing: false,
  /** いま鳴っている音の大きさ（低音から高音の順、0〜1）。止まっているときは0に戻ります。 */
  bars: new Float32Array(BARS),
};

/** 前のコマからの秒数を受け取り、まだ動きが残っていれば true を返します。 */
type Frame = (elapsed: number) => boolean;

const frames = new Set<Frame>();
let request = 0;
let previous = 0;

function tick(now: number) {
  const elapsed = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  let moving = false;
  for (const frame of frames) moving = frame(elapsed) || moving;
  request = moving ? requestAnimationFrame(tick) : 0;
}

export function wake() {
  if (request || !frames.size) return;
  previous = performance.now();
  request = requestAnimationFrame(tick);
}

export function onFrame(frame: Frame) {
  frames.add(frame);
  wake();
  return () => { frames.delete(frame); };
}

export const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 毎回同じ絵になる乱数。読み込むたびに枝ぶりや雪の位置が変わらないようにします。 */
export function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** 表示の大きさと画面の細かさに合わせて、描く面を用意します。 */
export function fit(canvas: HTMLCanvasElement) {
  const { clientWidth: width, clientHeight: height } = canvas;
  const scale = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d")!;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  return { context, width, height };
}
