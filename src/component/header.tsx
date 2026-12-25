"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { MobileNav } from "@astryxdesign/core/MobileNav";
import { SideNavItem } from "@astryxdesign/core/SideNav";
import { TopNav, TopNavItem } from "@astryxdesign/core/TopNav";
import { albumNavigation, downloadNavigation, eventNavigation, homeNavigation, isCurrentPath } from "../data/navigation";
import { site } from "../data/site";

/**
 * 全ページ共通のヘッダーです。AstryxのTopNav（PC）とMobileNav（スマホの引き出しメニュー）で組み立てています。
 * - 暗い配色のページ（onDark）では、支給された白色版のロゴを使います。
 * - 行き先は src/data/navigation.ts の1か所で管理します。作品は年度データから自動で並びます。
 * - いま見ている作品は、文字の明るさで示します（歌詞ページでも同じ）。
 * - ダウンロードはメニューを開かなくても押せるよう、スマホでも常に表示します。
 * - 引き出しメニューのEscape・背景クリックで閉じる動作、フォーカスの戻し方はMobileNavが受け持ちます。
 */
export default function Cheader({ onDark }: { onDark: boolean }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [past, setPast] = useState(false);

  // 作品ページの先頭の絵が、ヘッダーの下を通り過ぎたかどうか。絵の上と本文で帯の色を変える作品（炭酸予報）が使います。
  useEffect(() => {
    const hero = document.querySelector(".album-hero");
    if (!hero) return;
    const observer = new IntersectionObserver(([entry]) => setPast(!entry.isIntersecting), { rootMargin: "-160px 0px 0px" });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // PC幅（64rem以上）へ広げたら、開いたままのスマホ用メニューを閉じます。globals.cssの切り替え幅と揃えること。
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  const works = [...eventNavigation, ...albumNavigation];

  return (
    <header className="site-header" data-past={past || undefined}>
      <TopNav
        label="メインメニュー"
        heading={
          <a href={homeNavigation.href} aria-label="群馬大学作曲部 トップページ" className="site-brand">
            <Image
              src={onDark ? site.headerLogoOnDark : site.headerLogo}
              alt="群馬大学作曲部のロゴ"
              width={site.headerLogoSize}
              height={site.headerLogoSize}
              sizes="(min-width: 1024px) 104px, 96px"
              priority
            />
            {/* ページのh1と区別するため、サイト名は見出しではなくspanにします。 */}
            <span>群馬大学作曲部</span>
          </a>
        }
        startContent={
          <HStack gap={1} vAlign="center" className="site-nav-desktop">
            {works.map((item) => (
              <TopNavItem key={item.href} label={item.label} href={item.href} isSelected={isCurrentPath(pathname, item.href)} />
            ))}
          </HStack>
        }
        endContent={
          <HStack gap={1} vAlign="center">
            <TopNavItem
              label={downloadNavigation.label}
              href={downloadNavigation.href}
              isSelected={isCurrentPath(pathname, downloadNavigation.href)}
            />
            <HStack className="site-nav-menu-button">
              <IconButton
                label={menuOpen ? "メニューを閉じる" : "メニューを開く"}
                icon={<Icon icon="menu" />}
                variant="ghost"
                onClick={() => setMenuOpen(true)}
              />
            </HStack>
          </HStack>
        }
      />

      <MobileNav isOpen={menuOpen} onOpenChange={setMenuOpen} header="メニュー" side="end" width={300}>
        {[homeNavigation, ...works, downloadNavigation].map((item) => (
          <SideNavItem
            key={item.href}
            label={item.label}
            href={item.href}
            isSelected={isCurrentPath(pathname, item.href)}
            onClick={() => setMenuOpen(false)}
          />
        ))}
      </MobileNav>
    </header>
  );
}
