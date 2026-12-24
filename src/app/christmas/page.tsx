import type { Metadata, Viewport } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/VStack";
import ClientWrapper from "../../component/ClientWrapper";
import ChristmasPlayer from "../../component/christmas/ChristmasPlayer";
import Garland from "../../component/christmas/Garland";
import Snow from "../../component/christmas/Snow";
import Artwork from "../../component/ui/Artwork";
import { canListen, christmas } from "../../data/christmas";
import { homeNavigation } from "../../data/navigation";
import { site } from "../../data/site";

const title = `${christmas.title} | ${site.name}`;
const description = `${site.name}の「${christmas.title}」。全${christmas.tracks.length}曲の収録曲と参加メンバーを掲載しています。${canListen ? "このページで試聴できます。" : "音源は準備中です。"}`;
const images = [{ url: christmas.artwork, alt: christmas.artworkAlt }];

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: christmas.path },
  openGraph: { title, description, url: christmas.path, siteName: site.name, images, locale: "ja_JP" },
  twitter: { card: "summary_large_image", title, description, images },
};

export const viewport: Viewport = { themeColor: "#07080c", colorScheme: "dark" };

/**
 * 「クリスマスアルバム 2026」の特設ページです。部のクロスフェード動画を基準に、動画の再生画面がそのままページになっています。
 * 背景はジャケットの写真をぼかしたもの、その手前に雪、いちばん上にもみの枝と電球を重ねます。
 */
export default function ChristmasPage() {
  return (
    <ClientWrapper world="christmas" className="xm-page">
      {/* eslint-disable-next-line @next/next/no-img-element -- 静的書き出しのため、先にぼかした数KBの画像をそのまま敷きます。 */}
      <img src="/art/christmas-2026-blur.webp" alt="" width={640} height={640} className="xm-backdrop" />
      <Snow />
      <Garland />
      <ChristmasPlayer
        title={christmas.title}
        titleEn={christmas.titleEn}
        tracks={christmas.tracks}
        logo={site.logoOnDarkLarge}
        jacket={
          <Artwork src={christmas.artwork} alt={christmas.artworkAlt} priority
            sizes="(min-width: 64rem) 400px, 66vw" className="album-jacket" />
        }
      >
        <VStack className="xm-members" gap={3}>
          <Heading level={2}>参加メンバー</Heading>
          <ul>{christmas.members.map((name) => <li key={name}>{name}</li>)}</ul>
          <Link href={`${homeNavigation.href}#past-albums`} hasUnderline isStandalone>ほかのアルバムを見る</Link>
        </VStack>
      </ChristmasPlayer>
    </ClientWrapper>
  );
}
