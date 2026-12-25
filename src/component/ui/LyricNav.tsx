"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { ChevronRight } from "lucide-react";
import type { LyricItem } from "../../lib/lyric-items";
import TrackTitle from "./TrackTitle";

const normalize = (value: string) => (value.endsWith("/") ? value : `${value}/`);
const useCurrentIndex = (items: LyricItem[]) => {
  const pathname = normalize(usePathname());
  return items.findIndex((item) => normalize(item.href) === pathname);
};

/** いま開いている歌詞が、アルバムの何曲目かを表示します（例：Disc 1の5曲目）。 */
export function LyricPosition({ items }: { items: LyricItem[] }) {
  const index = useCurrentIndex(items);
  if (index < 0) return null;
  return <p className="lyric-position">{items[index].position}</p>;
}

/**
 * 歌詞を読み終えた位置に置く「次の歌詞／前の歌詞」です。順番はアルバムの収録順です。
 * 歌詞が1曲だけの作品では何も表示しません。キーボードの操作を横取りするショートカットは付けていません。
 */
export function LyricPager({ items }: { items: LyricItem[] }) {
  const index = useCurrentIndex(items);
  if (index < 0 || items.length < 2) return null;
  const rows = [
    { label: "次の歌詞", item: items[index + 1] },
    { label: "前の歌詞", item: items[index - 1] },
  ];
  return (
    <nav aria-label="前後の歌詞" className="lyric-pager">
      {rows.map(({ label, item }) => item && (
        <a key={label} href={item.href}>
          <span className="lyric-pager-label">{label}</span>
          <span className="track-name">
            <span className="track-title"><TrackTitle>{item.title}</TrackTitle></span>
            {item.credit && <span className="track-credit">{item.credit}</span>}
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </a>
      ))}
    </nav>
  );
}

const sizes = ["small", "normal", "large"] as const;
type LyricSize = (typeof sizes)[number];
const storageKey = "gu-sakkyoku-lyric-size";

/**
 * 歌詞の文字サイズを「小・標準・大」から選べます。選んだ大きさはこの端末に記憶し、次の歌詞でも使います。
 * 歌詞の文字そのものには触れず、歌詞を包む要素（.lyric-sheet）へ data-lyric-size を付けるだけです。
 * JavaScriptが動かない環境では表示されず、歌詞は標準の大きさで読めます。
 */
export function LyricSizeControl() {
  const [size, setSize] = useState<LyricSize | null>(null);

  useEffect(() => {
    // 保存された値は一覧にあるものだけを採用します（想定外の文字列を属性へ入れないため）。
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(storageKey);
    } catch {
      // プライベートブラウズなどで保存領域が使えない場合は、標準の大きさのままにします。
    }
    setSize(sizes.find((value) => value === saved) ?? "normal");
  }, []);

  useEffect(() => {
    if (!size) return;
    document.querySelectorAll<HTMLElement>(".lyric-sheet").forEach((sheet) => {
      sheet.dataset.lyricSize = size;
    });
    try {
      window.localStorage.setItem(storageKey, size);
    } catch {
      // 保存できなくても、このページでの表示には反映されています。
    }
  }, [size]);

  if (!size) return null;
  return (
    <SegmentedControl
      label="歌詞の文字サイズ"
      size="sm"
      value={size}
      onChange={(value) => setSize(sizes.find((item) => item === value) ?? "normal")}
    >
      <SegmentedControlItem value="small" label="小" />
      <SegmentedControlItem value="normal" label="標準" />
      <SegmentedControlItem value="large" label="大" />
    </SegmentedControl>
  );
}
