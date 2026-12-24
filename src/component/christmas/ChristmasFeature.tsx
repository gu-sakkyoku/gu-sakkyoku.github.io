import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Play } from "lucide-react";
import { christmas } from "../../data/christmas";
import { site } from "../../data/site";
import FreeDownload from "./FreeDownload";
import HomeNight from "./HomeNight";

/**
 * トップの最上部。左に部のロゴと題名、右に、全部の灯りがともったレコードのツリーを置いています。
 * 同じツリーが特設ページにもあり、そちらでは聴いた曲の分だけ灯りがともります。
 */
export default function ChristmasFeature() {
  const isComplete = christmas.tracks.every((track) => track.audio);
  return (
    <section className="xm-home" aria-labelledby="christmas-title">
      <HomeNight />
      <div className="xm-home-words site-container">
        {/* eslint-disable-next-line @next/next/no-img-element -- 静的書き出しのため、用意した軽い画像をそのまま使います。 */}
        <img src={site.logoOnDarkLarge} alt="群馬大学作曲部" width={1200} height={636} fetchPriority="high" className="xm-home-logo" />
        <Heading level={2} id="christmas-title">{christmas.title}</Heading>
        <p className="xm-en" lang="en">{christmas.titleEn}</p>
        <div className="xm-acts">
          <Button label={isComplete ? `全${christmas.tracks.length}曲を聴く` : "アルバムを聴く"} href={christmas.path} variant="primary" size="lg"
            icon={<Play size={17} fill="currentColor" />} />
          <FreeDownload />
        </div>
      </div>
    </section>
  );
}
