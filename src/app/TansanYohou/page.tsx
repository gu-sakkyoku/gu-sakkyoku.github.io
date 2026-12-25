import type { Metadata } from "next";
import AlbumEventNotice from "../../component/AlbumEventNotice";
import ClientWrapper from "../../component/ClientWrapper";
import AlbumPage from "../../component/album/AlbumPage";
import Fact, { FactList } from "../../component/album/Fact";
import { album2026 } from "../../data/album2026";

const title = "炭酸予報 | 群馬大学作曲部 3rdアルバム";
const description = "群馬大学作曲部の2026年アルバム「炭酸予報」。クロスフェード、全18曲の曲目・歌詞、M3-2026秋の出展情報を掲載しています。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: album2026.detailPath },
  openGraph: { title, description, url: album2026.detailPath, images: [album2026.artwork] },
  twitter: { title, description, images: [album2026.artwork] },
};

/** 「炭酸予報」の作品ページです。組み方は全作品共通の AlbumPage、空と泡の場面は src/app/worlds/tansan.css にあります。 */
export default function TansanYohouPage() {
  return (
    <ClientWrapper world="tansan" className="album-main">
      <AlbumPage
        year={album2026.year}
        title={album2026.title}
        artwork={album2026.artwork}
        edition="3rdアルバム"
        videoId={album2026.crossfadeVideoId}
        anchors={{ tracks: "track-list", disc: "disc", crossfade: "crossfade" }}
        discs={album2026.discs.map((disc) => ({
          name: disc.name,
          tracks: disc.tracks.map((track) => ({
            title: track.title,
            credits: [track.artist],
            lyricHref: track.lyricSlug ? `${album2026.detailPath}${track.lyricSlug}/` : undefined,
          })),
        }))}
        facts={
          <>
            <Fact id="album-credits" title="クレジット">
              <FactList items={album2026.credits.map((credit) => ({ label: credit.role, value: credit.name }))} />
            </Fact>
            <AlbumEventNotice event={album2026.event} />
          </>
        }
      />
    </ClientWrapper>
  );
}
