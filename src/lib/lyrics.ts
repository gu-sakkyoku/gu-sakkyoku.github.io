/**
 * 歌詞を歌に合わせて進めるための計算です。画面のことは持ちません（表示は component/christmas/Lyrics.tsx）。
 * 歌詞の書き方は data/christmas-lyrics.ts の先頭にあります。
 */

/** 1度に光る文字のまとまり。ふつうは1文字で、「明日」のように分けて読めない言葉は1つにまとめます。 */
export type Mora = {
  text: string;
  /** 後ろに続く空白。 */
  space: string;
  /** 歌い始めと、声が切れる時刻（秒）。 */
  from: number;
  to: number;
};

export type Line = {
  text: string;
  /** 文節。この途中では折り返しません。 */
  phrases: Mora[][];
  morae: Mora[];
  from: number;
  to: number;
  /** 前の行とのあいだを1行あけます。 */
  isApart: boolean;
};

export function readLyrics(source: string): Line[] {
  const lines: Line[] = [];
  let isApart = false;
  for (const row of source.trim().split("\n")) {
    const marks = Array.from(row.matchAll(/<(\d+):([\d.]+)>([^<]*)/g), ([, minutes, seconds, text]) => (
      { at: Number(minutes) * 60 + Number(seconds), text }));
    if (!marks.length) { isApart = true; continue; }
    const phrases: Mora[][] = [[]];
    marks.forEach(({ at, text }, i) => {
      const [, word, space, fold] = text.match(/^(.*?)(\s*)(\|?)$/)!;
      if (word) phrases.at(-1)!.push({ text: word, space, from: at, to: marks[i + 1].at });
      if (fold) phrases.push([]);
    });
    const morae = phrases.flat();
    lines.push({
      text: morae.map((mora) => mora.text + mora.space).join(""), phrases, morae,
      from: morae[0].from, to: morae.at(-1)!.to, isApart: isApart && lines.length > 0,
    });
    isApart = false;
  }
  return lines;
}

/**
 * 画面が次へ進む時刻。line は歌っている行、rest は歌のない間（line は次に歌う行）、end は最後の行を歌い終えたあとです。
 */
export type Stop = { kind: "line" | "rest" | "end"; at: number; line: number };

/** 歌のない間がこれより長ければ、次の歌い出しまでを3つの点で待ちます（秒）。 */
const REST = 3.5;

export function timetable(lines: Line[]): Stop[] {
  const stops: Stop[] = [];
  let quiet = 0;
  lines.forEach(({ from, to }, line) => {
    // 声が出る時には決まった場所へ着いているように、少し前に行を送ります。続けて歌う行では、前の行の終わりにかけません。
    const at = from - Math.min(0.55, Math.max(0.12, from - quiet));
    if (from - quiet > REST) stops.push({ kind: "rest", at: quiet && quiet + 0.4, line });
    stops.push({ kind: "line", at, line });
    quiet = to;
  });
  stops.push({ kind: "end", at: quiet + 1.2, line: lines.length - 1 });
  return stops;
}

/** その時刻に、画面がどこまで進んでいるか。最初の行の前なら -1 です。 */
export function stopAt(stops: Stop[], time: number) {
  let place = -1;
  while (place + 1 < stops.length && stops[place + 1].at <= time) place++;
  return place;
}

const STIFF = 9.6;
const DAMP = 0.86;

/** 行を送るばね。いまの場所から x（px）ずれ、速さ v（px/秒）で動いている行の、seconds 秒後のずれと速さです。 */
export function spring(x: number, v: number, seconds: number) {
  const slow = STIFF * DAMP;
  const turn = STIFF * Math.sqrt(1 - DAMP * DAMP);
  const side = (v + slow * x) / turn;
  const cos = Math.cos(turn * seconds);
  const sin = Math.sin(turn * seconds);
  const left = Math.exp(-slow * seconds);
  return {
    x: left * (x * cos + side * sin),
    v: left * ((side * turn - slow * x) * cos - (x * turn + slow * side) * sin),
  };
}
