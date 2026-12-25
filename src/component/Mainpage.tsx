import { Heading } from "@astryxdesign/core/Heading";
import AlbumTiles from "./album/AlbumTiles";
import ChristmasFeature from "./christmas/ChristmasFeature";
import TextLink from "./ui/TextLink";
import { contactNavigation, downloadNavigation } from "../data/navigation";
import { site } from "../data/site";

/** 上から、クリスマスアルバム → 年度別の作品 → 作曲部について。 */
export default function MainPage() {
  return (
    <>
      <Heading level={1} className="sr-only">{site.name} 公式サイト</Heading>
      <ChristmasFeature />

      <section aria-labelledby="past-albums" className="site-container home-albums">
        <header className="catalogue-heading">
          <Heading level={2} id="past-albums">作品一覧</Heading>
          <TextLink href={downloadNavigation.href}>ダウンロードカードをお持ちの方</TextLink>
        </header>
        <AlbumTiles />
      </section>

      <section aria-labelledby="about-club" className="site-container home-about">
        <div>
          <Heading level={2} id="about-club">群馬大学作曲部について</Heading>
          {/* 以前トップの読み込み画面に出していた、部の言葉です。 */}
          <p className="home-motto">音楽とは、命だ</p>
          <p>群馬大学作曲部では、部員が制作したオリジナル曲をアルバムにまとめ、発表しています。</p>
        </div>
        <div>
          <Heading level={2}>作曲部とつながる</Heading>
          <ul className="home-contact">
            {contactNavigation.map((item) => (
              <li key={item.href}>
                <a href={item.href}><span>{item.kind}</span>{item.label}</a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
