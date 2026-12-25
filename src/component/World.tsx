"use client";

import type { ReactNode } from "react";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import jaJP from "@astryxdesign/core/locales/ja-JP.generated.js";
import { Theme } from "@astryxdesign/core/theme";
import { themes } from "../astryx-themes";
import type { WorldName } from "../data/worlds";

/**
 * 子要素をAstryxのテーマで包みます。テーマの実体は src/themes/<名前>/ にあり、
 * `npx astryx theme build` で作ったCSSを読み込むので、JavaScriptが動く前から色が付きます。
 * サイト内のリンクは、Next.jsの画面切り替え（Link）を使わず、通常のページ移動にしています。
 * Next.js 15の静的書き出しでは、裏で取りに行く画面データ（index.txt）の取得に失敗すると、
 * そのデータファイル自体へ移動して文字の羅列が表示される不具合があるためです（2026-11-12に本番で発生）。
 * 静的なサイトなので通常の移動でも十分速く、裏での先読み通信もなくなります。
 * 明暗（mode）は世界ごとに決まっていますが、炭酸予報の歌詞ページだけは、空の中で読む暗いほうの配色です。
 */
export default function World({ name, mode, children }: { name: WorldName; mode: "light" | "dark"; children: ReactNode }) {
  return (
    // 部品が自分で出す文言（「閉じる」「必須」など）は、Astryx同梱の日本語にします。
    <InternationalizationProvider locale="ja-JP" messages={{ "ja-JP": jaJP }}>
      <Theme theme={themes[name]} mode={mode}>
        {children}
      </Theme>
    </InternationalizationProvider>
  );
}
