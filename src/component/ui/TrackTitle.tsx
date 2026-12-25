import { titlePhrases } from "../../lib/title-phrases";

/**
 * 曲名です。文字は変えずに、「フワっと！／スペースえすけ〜ぷ！！／feat. …」のような言葉の切れ目で折り返します。
 * iPhoneのSafariは文節での改行（word-break: auto-phrase）に対応していないため、「可／不」のような改行をここで防ぎます。
 */
export default function TrackTitle({ children }: { children: string }) {
  const phrases = titlePhrases(children);
  if (phrases.length < 2) return children;
  return phrases.map((phrase, index) => (phrase.trim() ? <span key={index} className="phrase">{phrase}</span> : phrase));
}
