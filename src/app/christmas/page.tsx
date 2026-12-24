import type { Metadata, Viewport } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { ChevronRight } from "lucide-react";
import ClientWrapper from "../../component/ClientWrapper";
import ChristmasPlayer from "../../component/christmas/ChristmasPlayer";
import FreeDownload from "../../component/christmas/FreeDownload";
import Artwork from "../../component/ui/Artwork";
import { christmas } from "../../data/christmas";
import { homeNavigation } from "../../data/navigation";
import { site } from "../../data/site";

const title = `${christmas.title} | ${site.name}`;
const description = `${site.name}の「${christmas.title}」。全${christmas.tracks.length}曲をこのページで聴けて、無料でダウンロードできます。収録曲と参加メンバーも掲載しています。`;
const images = [{ url: christmas.artwork, alt: christmas.artworkAlt }];

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: christmas.path },
  openGraph: { title, description, url: christmas.path, siteName: site.name, images, locale: "ja_JP" },
  twitter: { card: "summary_large_image", title, description, images },
};

export const viewport: Viewport = { themeColor: "#090b11", colorScheme: "dark" };

/**
 * 「クリスマスアルバム 2026」の特設ページです。
 * 手前にアルバムの紙面、奥にレコードのツリーがあり、再生するとピントが奥へ移って再生画面になります。
 */
export default function ChristmasPage() {
  return (
    <ClientWrapper world="christmas" className="xm-page">
      <ChristmasPlayer
        title={christmas.title}
        titleEn={christmas.titleEn}
        artist={site.name}
        tracks={christmas.tracks}
        cover={christmas.cover}
        jacket={
          <Artwork src={christmas.artwork} alt={christmas.artworkAlt} priority
            sizes="(min-width: 48rem) 400px, 64vw" className="album-jacket" />
        }
        download={<FreeDownload />}
      >
        <section className="xm-members" aria-labelledby="members">
          <Heading level={2} id="members">参加メンバー</Heading>
          <ul>{christmas.members.map((name) => <li key={name}>{name}</li>)}</ul>
          <a className="xm-more" href={`${homeNavigation.href}#past-albums`}>ほかのアルバムを見る<ChevronRight size={17} aria-hidden="true" /></a>
        </section>
      </ChristmasPlayer>
    </ClientWrapper>
  );
}
