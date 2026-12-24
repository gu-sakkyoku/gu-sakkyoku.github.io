import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ChevronRight } from "lucide-react";
import NewAlbumAnnouncement from "./NewAlbumAnnouncement";
import ChristmasFeature from "./christmas/ChristmasFeature";
import AlbumShelf from "./ui/AlbumShelf";
import AppIcon, { type AppIconName } from "./ui/AppIcon";
import { albums } from "../data/albums";
import { contactNavigation, downloadNavigation } from "../data/navigation";
import { site } from "../data/site";

// 最新作は年度データから選びます。新しい年度を追加すると、トップの試聴欄も自動で入れ替わります。
const latestAlbum = [...albums].sort((a, b) => b.year - a.year)[0];
const contactIcons: AppIconName[] = ["mail", "atSign", "circlePlay"];

/** 特設の告知と、いつでも見られる年度別の作品一覧を分けておきます。 */
export default function MainPage() {
  return (
    <>
      <Heading level={1} className="sr-only">{site.name} 公式サイト</Heading>
      <ChristmasFeature />

      <section aria-labelledby="past-albums" className="site-container home-albums">
        <header className="catalogue-heading">
          <Heading level={2} id="past-albums">作品一覧</Heading>
          <a href={downloadNavigation.href} className="xm-more">
            ダウンロードカードをお持ちの方<ChevronRight size={17} aria-hidden="true" />
          </a>
        </header>
        <AlbumShelf />
      </section>

      {latestAlbum && <NewAlbumAnnouncement album={latestAlbum} />}

      <section aria-labelledby="about-club" className="site-container site-section home-about">
        <VStack gap={5} hAlign="start">
          <Heading level={2} id="about-club">群馬大学作曲部について</Heading>
          {/* 以前トップの読み込み画面に出していた、部の言葉です。 */}
          <p className="home-motto">音楽とは、命だ</p>
          <Text as="p">
            群馬大学作曲部では、部員が制作したオリジナル曲をアルバムにまとめ、発表しています。
          </Text>
        </VStack>
        <VStack gap={3} className="home-contact">
          <Heading level={3}>作曲部とつながる</Heading>
          <List hasDividers edge="flush" density="spacious">
            {contactNavigation.map((item, index) => (
              <ListItem
                key={item.href}
                href={item.href}
                startContent={<AppIcon name={contactIcons[index]} color="accent" />}
                label={item.label}
                description={item.kind}
              />
            ))}
          </List>
        </VStack>
      </section>
    </>
  );
}
