import type { CSSProperties } from "react";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { Album } from "../data/albums";
import CrossfadeVideo from "./CrossfadeVideo";
import TansanBurst from "./TansanBurst";
import ViewportPlay from "./ViewportPlay";
import World from "./World";
import Artwork from "./ui/Artwork";

/** 最新のアルバムは、ジャケットと試聴動画を並べて紹介します。
 * 「泡をはじく」と題字の演出は、この区画だけ従来の炭酸予報テーマで動かします。
 */
export default function NewAlbumAnnouncement({ album }: { album: Album }) {
  const tracks = album.discs.reduce((total, disc) => total + disc.tracks.length, 0);

  return (
    <World name="tansan">
      <section className="site-world--tansan site-section" aria-labelledby="new-album-title">
        <ViewportPlay />
        <article className="site-container tansan-hero-inner" data-play-on-view="0.15">
          <VStack gap={4} className="tansan-hero-copy">
            <h2 id="new-album-title" aria-label={album.title} className="tansan-title">
              {[...album.title].map((character, index) => (
                <span key={index} aria-hidden="true" style={{ "--i": index } as CSSProperties}>
                  {character}
                </span>
              ))}
            </h2>
            <Text as="p" weight="bold" id="crossfade">{album.year}年アルバム{album.crossfadeVideoId && "　クロスフェード"}</Text>
            {album.crossfadeVideoId && <CrossfadeVideo videoId={album.crossfadeVideoId} albumTitle={album.title} />}
            <HStack gap={4} wrap="wrap" vAlign="center">
              {album.detailPath && (
                <Link isStandalone hasUnderline href={album.detailPath}>作品・歌詞を見る</Link>
              )}
              <Link href={`/download/#album-${album.year}`} isStandalone hasUnderline>
                {album.downloadEnabled ? "ダウンロードページへ" : album.unavailableReason === "paused" ? "ダウンロード一時停止中" : "ダウンロード準備中"}
              </Link>
            </HStack>
          </VStack>
          {album.artwork && (
            // スマホでは題字と絵が別々の高さに来るため、絵が見えてからジャケットの演出を始めます。
            <div className="tansan-hero-art" data-tilt data-play-on-view="0.25">
              <TansanBurst>
                <span className="tansan-disc" aria-hidden="true" />
                <div className="tansan-polaroid-frame">
                  <Artwork
                    src={album.artwork}
                    alt={`${album.title}のアルバムジャケット`}
                    sizes="(max-width: 640px) 72vw, 320px"
                  />
                  <span aria-hidden="true" className="tansan-shine" />
                  <p className="tansan-polaroid-caption">
                    <span>{album.year}</span>
                    <span>{album.discs.length}枚組 / 全{tracks}曲</span>
                  </p>
                </div>
              </TansanBurst>
            </div>
          )}
        </article>
      </section>
    </World>
  );
}
