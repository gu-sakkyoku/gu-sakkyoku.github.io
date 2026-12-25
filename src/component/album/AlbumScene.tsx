import type { ReactNode } from "react";
import type { WorldSlug } from "../../data/worlds";
import StarTrails from "./StarTrails";

const art = "/art/worlds";

/**
 * 背景や光の写真です。飾りなのでaltは空にし、読み上げません。スマホ用があるものは、縦長に切り出した軽い画像を使います。
 * decoding="sync" で、ほかの層と同時に描きます（"async" だと、画面を描き直すときに空や虹だけが遅れて出ることがあります）。
 */
function Layer({ name, className, phone = false, priority }: { name: string; className: string; phone?: boolean; priority: boolean }) {
  return (
    <picture className={className}>
      {phone && <source media="(max-width: 47.99rem)" srcSet={`${art}/${name}-phone.webp`} />}
      <img src={`${art}/${name}.webp`} alt="" loading={priority ? "eager" : "lazy"} decoding="sync" />
    </picture>
  );
}

/**
 * 作品の世界を、層で組み立てた1つの場面です。中身（ジャケットと題名）は、奥の層と手前の層のあいだに入ります。
 * - 炭酸予報：夏空 → 奥の泡 → ジャケット → 手前の泡（泡は SceneJacket が、ジャケットの前後に置きます）
 * - Horoscope：星の軌跡 → ジャケット（回転の中心）
 * - 虹色memory：藤色の紙 → 紙に落ちた虹 → ジャケット → ジャケットに落ちた虹
 * 作品ページの先頭と、トップの作品一覧で同じ場面を使います。位置と大きさは作品のCSS（src/app/worlds/）が決めます。
 */
export default function AlbumScene({ world, priority = false, children }: { world: WorldSlug; priority?: boolean; children: ReactNode }) {
  return (
    <div className="scene">
      {world === "tansan" && <Layer name="sky" className="scene-sky" phone priority={priority} />}
      {world === "horoscope" && <StarTrails />}
      {world === "nijiiro" && (
        <>
          <Layer name="paper" className="scene-paper" priority={priority} />
          <Layer name="rainbow" className="scene-rainbow" priority={priority} />
        </>
      )}
      {children}
      {world === "nijiiro" && <Layer name="rainbow" className="scene-rainbow scene-rainbow--front" priority={priority} />}
    </div>
  );
}

/** 場面の中のジャケットです。炭酸予報では、ジャケットの両脇を、炭酸の泡がジャケットの前と後ろに分かれてのぼります。 */
export function SceneJacket({ world, priority = false, children }: { world: WorldSlug; priority?: boolean; children: ReactNode }) {
  return (
    <div className="scene-stage">
      {world === "tansan" && <Layer name="bubbles-back" className="scene-bubbles scene-bubbles--back" phone priority={priority} />}
      {children}
      {world === "tansan" && <Layer name="bubbles-front" className="scene-bubbles scene-bubbles--front" phone priority={priority} />}
    </div>
  );
}

/** 歌詞ページの背景です。作品の場面のうち、文字を読む邪魔をしない層だけを、ページの上のほうに敷きます。 */
export function LyricScene({ world }: { world: WorldSlug }) {
  return (
    <div className="scene lyric-scene" aria-hidden="true">
      {world === "tansan" && <Layer name="bubbles-back" className="scene-bubbles" phone priority />}
      {world === "horoscope" && <StarTrails />}
      {world === "nijiiro" && (
        <>
          <Layer name="paper" className="scene-paper" priority />
          <Layer name="rainbow" className="scene-rainbow" priority />
        </>
      )}
    </div>
  );
}
