import type { ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { ChevronRight } from "lucide-react";
import Artwork from "./Artwork";
import TrackTitle from "./TrackTitle";

export type TrackRow = {
  title: string;
  /** 作者・ボーカルなどの表記。データに書かれた文字列を、そのまま1行ずつ表示します。 */
  credits?: string[];
  /** 歌詞ページがある曲だけ指定します。行全体が歌詞ページへのリンクになります。 */
  lyricHref?: string;
  artwork?: { src: string; alt: string };
};
export type TrackDisc = { name: string; tracks: TrackRow[] };

/**
 * 全年度共通の曲リストです。曲順・曲名・作者表記はデータの順番と文字のまま表示します。
 * 歌詞のある曲は、行のどこを押しても歌詞ページへ進めます。右端の「歌詞」の文字と印でリンクだと分かるようにします。
 * 2枚組は、広い画面ではディスクを左右に並べます。
 */
export default function TrackList({ discs, idPrefix, insert }: { discs: TrackDisc[]; idPrefix: string; insert?: ReactNode }) {
  return (
    <div className="track-discs" data-count={discs.length}>
      {discs.map((disc, discIndex) => (
        <div key={disc.name} className="track-disc">
          {/* 1枚だけの作品では、すぐ上の「曲リスト」が見出しを兼ねます。 */}
          <Heading level={3} id={`${idPrefix}-${discIndex + 1}`} className={discs.length > 1 ? undefined : "sr-only"}>{disc.name}</Heading>
          <ol>
            {disc.tracks.map((track, index) => {
              const row = (
                <>
                  <span className="track-number">{index + 1}</span>
                  <span className="track-name">
                    <span className="track-title"><TrackTitle>{track.title}</TrackTitle></span>
                    {track.credits?.map((credit) => <span key={credit} className="track-credit">{credit}</span>)}
                  </span>
                  {track.artwork && <Artwork src={track.artwork.src} alt={track.artwork.alt} sizes="48px" className="track-artwork" />}
                  {track.lyricHref && <span className="track-lyric">歌詞<ChevronRight size={16} aria-hidden="true" /></span>}
                </>
              );
              return (
                <li key={track.title}>
                  {track.lyricHref ? <a href={track.lyricHref} className="track-row">{row}</a> : <div className="track-row">{row}</div>}
                </li>
              );
            })}
          </ol>
          {discIndex === discs.length - 1 && insert}
        </div>
      ))}
    </div>
  );
}
