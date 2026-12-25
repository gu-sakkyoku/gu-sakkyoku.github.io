import type { ReactNode } from "react";
import Cheader from "./header";
import Cfooter from "./footer";
import World from "./World";
import { worldMode, type WorldName } from "../data/worlds";

/**
 * 全ページ共通の外枠です（名前は既存の歌詞ページとの連続性のために残しています）。
 * worldで作品ごとのテーマ（色・書体・角の丸さ）を選び、ヘッダー・本文・フッターをまとめて包みます。
 * 本文の先頭余白はglobals.cssのsite-mainが決めるので、新しいページもこれで囲めばタイトルが隠れません。
 */
export default function ClientWrapper({
  children,
  className = "",
  world = "tansan",
  mode = worldMode[world],
}: {
  children: ReactNode;
  className?: string;
  world?: WorldName;
  /** 作品の配色の、明るいほう・暗いほう。ふつうは作品ごとに決まっています。 */
  mode?: "light" | "dark";
}) {
  return (
    <World name={world} mode={mode}>
      <div className={`site-world site-world--${world}`}>
        {/* キーボード利用者が、毎回メニューを通らずに本文へ進めるためのリンクです。 */}
        <a href="#main" className="site-skip-link">本文へ移動</a>
        <Cheader onDark={mode === "dark"} />
        <main id="main" className={`site-main ${className}`}>{children}</main>
        <Cfooter />
      </div>
    </World>
  );
}
