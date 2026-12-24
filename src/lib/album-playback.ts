export type RepeatMode = "off" | "all" | "one";

/** 音源のない曲を飛ばします。画面の曲番号には元の配列の位置を使います。 */
export function playableIndices(tracks: { audio?: unknown }[]) {
  return tracks.flatMap((track, index) => track.audio ? [index] : []);
}

/** 手動の曲送りは端で折り返します。自動再生は、リピートを選んだ場合だけ折り返します。 */
export function nextIndex(order: number[], current: number, mode: RepeatMode, action: "prev" | "next" | "ended") {
  const position = order.indexOf(current);
  if (position < 0) return undefined;
  if (action === "ended") {
    if (mode === "one") return current;
    if (mode === "off") return order[position + 1];
  }
  const step = action === "prev" ? -1 : 1;
  return order[(position + step + order.length) % order.length];
}

export function timeLabel(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "–:––";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export const BARS = 32;
const FPS = 20;

/** 取り込みスクリプトが作った音の大きさ（32本×毎秒20コマ、0〜255）から、いまの高さを0〜1で読みます。 */
export function readSpectrum(data: Uint8Array, seconds: number, into: Float32Array) {
  const at = Math.max(0, seconds * FPS);
  const frame = Math.floor(at);
  const mix = at - frame;
  for (let bar = 0; bar < BARS; bar++) {
    const now = data[frame * BARS + bar] ?? 0;
    const next = data[(frame + 1) * BARS + bar] ?? now;
    into[bar] = (now + (next - now) * mix) / 255;
  }
}
