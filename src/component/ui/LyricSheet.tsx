import type { ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { ChevronLeft } from "lucide-react";
import { worldOfYear } from "../../data/worlds";
import type { LyricItem } from "../../lib/lyric-items";
import { LyricScene } from "../album/AlbumScene";
import Artwork from "./Artwork";
import { LyricPager, LyricPosition, LyricSizeControl } from "./LyricNav";
import TrackTitle from "./TrackTitle";

/**
 * 全年度共通の歌詞ページの枠です。歌詞の文字・改行には触れず、周りの案内だけを受け持ちます。
 * 広い画面では左にジャケットと案内、右に歌詞。スマホでは上に小さなジャケット、その下が歌詞です。
 * headingを渡すと曲名（h1）と作者をここで表示します。2024・2025年の歌詞ページは、
 * 本文の中に元からh1があるので、headingは渡しません。
 */
export default function LyricSheet({
  album,
  trackListHref,
  items,
  heading,
  children,
}: {
  album: { year: number; title: string; artwork: string };
  /** 作品ページの曲リストの位置（例：/TansanYohou/#track-list）。 */
  trackListHref: string;
  /** この作品で歌詞を掲載している曲の一覧（収録順）。 */
  items: LyricItem[];
  heading?: { title: string; artist: string };
  children: ReactNode;
}) {
  return (
    <>
      <LyricScene world={worldOfYear(album.year)} />
      <div className="lyric-page site-container">
        <aside className="lyric-side" aria-label="収録アルバム">
          <Artwork src={album.artwork} alt={`${album.title}のアルバムジャケット`} priority sizes="(max-width: 63.99rem) 72px, 272px" className="lyric-jacket album-jacket" />
          <div className="lyric-album">
            <p>{album.title}</p>
            <LyricPosition items={items} />
            <a href={trackListHref} className="text-link"><ChevronLeft size={17} aria-hidden="true" />曲リストへ戻る</a>
          </div>
          <LyricSizeControl />
        </aside>

        <div>
          <article className="lyric-sheet">
            {heading && (
              <>
                <Heading level={1}><TrackTitle>{heading.title}</TrackTitle></Heading>
                <p className="lyric-artist">{heading.artist}</p>
              </>
            )}
            {children}
          </article>
          <LyricPager items={items} />
        </div>
      </div>
    </>
  );
}
