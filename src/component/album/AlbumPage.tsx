import type { ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { albums } from "../../data/albums";
import { worldOfYear } from "../../data/worlds";
import CrossfadeVideo from "../CrossfadeVideo";
import AlbumShelf from "../ui/AlbumShelf";
import Artwork from "../ui/Artwork";
import TextLink from "../ui/TextLink";
import TrackList, { type TrackDisc } from "../ui/TrackList";
import AlbumScene, { SceneJacket } from "./AlbumScene";
import Fact from "./Fact";

/**
 * 作品ページの本体です。上から、作品の場面（ジャケットと題名）→ 曲リスト → クロスフェード → 情報 → ほかのアルバム。
 * 場面の絵と構図は作品ごとに違い（AlbumScene と src/app/worlds/）、読む部分の組み方は全作品で同じです。
 * 曲名・曲順・クレジット・歌詞の有無は作品データのまま表示し、ここで文字を足したり変えたりしません。
 */
export default function AlbumPage({
  year,
  title,
  artwork,
  edition,
  videoId,
  discs,
  anchors,
  insert,
  facts,
}: {
  year: number;
  title: string;
  artwork: string;
  /** 「3rdアルバム」のような、何枚目かの表記。 */
  edition: string;
  videoId: string;
  discs: TrackDisc[];
  /** ページの中の位置。以前から使っているURL（#track-list など）を変えません。 */
  anchors: { tracks: string; disc: string; crossfade: string };
  /** 曲リストの最後に添える絵。 */
  insert?: ReactNode;
  /** クレジットなど、作品だけの情報。 */
  facts?: ReactNode;
}) {
  const world = worldOfYear(year);
  const count = discs.reduce((total, disc) => total + disc.tracks.length, 0);
  // ダウンロードの配信状態は、年度データ（albums.ts）の同じ年度から読みます。
  const download = albums.find((item) => item.year === year)!;
  const downloadHref = `/download/#album-${year}`;
  return (
    <>
      <section className="album-hero" aria-labelledby="album-title">
        <AlbumScene world={world} priority>
          <div className="album-hero-inner site-container">
            <SceneJacket world={world} priority>
              <Artwork
                src={artwork}
                alt={`${title}のアルバムジャケット`}
                sizes="(max-width: 47.99rem) 72vw, 416px"
                className="scene-jacket album-jacket"
                priority
              />
            </SceneJacket>
            <div className="album-hero-copy">
              <Heading level={1} id="album-title">{title}</Heading>
              <p className="album-hero-meta">
                <span>群馬大学作曲部 {edition}</span>
                <span>{year}年</span>
                <span>{discs.length > 1 && `${discs.length}枚組 `}全{count}曲</span>
              </p>
              <div className="album-acts">
                <Button label="クロスフェードを聴く" href={`#${anchors.crossfade}`} variant="primary" size="lg" />
                <Button label="ダウンロード" href={downloadHref} variant="secondary" size="lg" />
              </div>
            </div>
          </div>
        </AlbumScene>
      </section>

      <section className="album-section album-tracks site-container" data-discs={discs.length} aria-labelledby={anchors.tracks}>
        <Heading level={2} id={anchors.tracks}>曲リスト</Heading>
        <TrackList discs={discs} idPrefix={anchors.disc} insert={insert} />
      </section>

      <section className="album-section site-container" aria-labelledby={anchors.crossfade}>
        <Heading level={2} id={anchors.crossfade}>クロスフェード</Heading>
        <CrossfadeVideo videoId={videoId} albumTitle={title} />
      </section>

      <div className="album-section album-facts site-container">
        {facts}
        <Fact title="ダウンロードカード" id="download-card">
          <p>
            {download.downloadEnabled
              ? "ダウンロードカードをお持ちの方は、カードのコードで音源を受け取れます。"
              : download.unavailableReason === "paused"
                ? "現在、ダウンロードを一時停止しています。修正版の準備ができ次第、再開します。"
                : "ダウンロードは準備中です。公開までしばらくお待ちください。"}
          </p>
          <TextLink href={downloadHref}>{year}年の音源を受け取る</TextLink>
        </Fact>
      </div>

      <section className="album-section site-container" aria-labelledby="other-albums">
        <Heading level={2} id="other-albums">ほかのアルバム</Heading>
        <AlbumShelf exceptYear={year} />
      </section>
    </>
  );
}
