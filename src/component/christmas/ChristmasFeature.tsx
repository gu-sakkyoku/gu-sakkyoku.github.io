import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { canListen, christmas } from "../../data/christmas";
import { site } from "../../data/site";
import Artwork from "../ui/Artwork";
import Garland from "./Garland";
import Snow from "./Snow";

/**
 * トップの最上部。クロスフェード動画の冒頭（街灯と雪の写真に、白いロゴと題名）を、そのまま入口にしています。
 * ボタンで特設ページへ移ると、動画と同じように背景の写真がぼけてプレイヤーに変わります。
 */
export default function ChristmasFeature() {
  return (
    <section className="xm-hero" aria-labelledby="christmas-title" data-depth>
      <Artwork src={christmas.artwork} alt="" sizes="100vw" priority className="xm-photo" />
      <Snow />
      <Garland />
      {/* eslint-disable-next-line @next/next/no-img-element -- 静的書き出しのため、用意した軽い画像をそのまま使います。 */}
      <img src={site.logoOnDarkLarge} alt="群馬大学作曲部" width={1200} height={636} fetchPriority="high" className="xm-hero-logo" />
      <Heading level={2} id="christmas-title" className="xm-hero-title">{christmas.title}</Heading>
      <p className="xm-hero-sub" lang="en">{christmas.titleEn}</p>
      <Button className="xm-hero-link" label={canListen ? `全${christmas.tracks.length}曲を聴く` : "収録曲を見る"} href={christmas.path} variant="primary" size="lg" />
    </section>
  );
}
