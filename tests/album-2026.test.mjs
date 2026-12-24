import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { album2026 } from "../src/data/album2026.ts";
import { albums } from "../src/data/albums.ts";
import { lyrics2026 } from "../src/data/lyrics2026.ts";
import { albumNavigation, contactNavigation } from "../src/data/navigation.ts";
import { worldOfYear } from "../src/data/worlds.ts";
import { lyricItemsOfYear } from "../src/lib/lyric-items.ts";

const source = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const tracks = album2026.discs.flatMap((disc) => disc.tracks);
const lyricSlugs = tracks.flatMap((track) => track.lyricSlug ? [track.lyricSlug] : []);

test("2026年の正式曲目・曲順を作品ページとダウンロード一覧で共有する", () => {
  assert.equal(album2026.title, "炭酸予報");
  assert.deepEqual(album2026.discs.map((disc) => disc.tracks.length), [8, 10]);
  assert.equal(tracks.length, 18);
  assert.equal(new Set(tracks.map((track) => track.title)).size, 18);
  assert.ok(tracks.every((track) => track.title && track.artist));
  const downloadAlbum = albums.find((album) => album.year === 2026);
  assert.equal(downloadAlbum.detailPath, album2026.detailPath);
  assert.equal(downloadAlbum.crossfadeVideoId, album2026.crossfadeVideoId);
  assert.deepEqual(downloadAlbum.event, album2026.event);
  assert.deepEqual(downloadAlbum.discs, album2026.discs.map((disc) => ({ name: disc.name, tracks: disc.tracks.map((track) => track.title) })));
});

test("歌詞原稿のある5曲だけを公開し、リンク切れや同一URLの重複を作らない", () => {
  assert.equal(lyricSlugs.length, 5);
  assert.equal(new Set(lyricSlugs).size, 5);
  assert.deepEqual([...lyricSlugs].sort(), Object.keys(lyrics2026).sort());
  for (const slug of lyricSlugs) {
    assert.match(slug, /^[a-z]+(?:-[a-z]+)*$/);
    assert.ok(lyrics2026[slug].trim().length > 100);
  }
});

test("テキスト・Word原稿4曲の文字と改行を転記時に変えない", () => {
  // 提供された原稿をUTF-8・LFに揃え、前後の空白だけ除去して求めたSHA-256です。
  // 原稿ファイルそのものやMac上の個人パスはテスト実行に不要です。
  const sourceHashes = {
    magicarhythm: "bf4a2632e112f05efd565013896a86e015e608c433092c2a30581b39a67c2238",
    harukaze: "17d8d9b10e55dac9a5495380c320bf8e8231adc2d2b5c3d737cabe74b5ee5afe",
    "nemuru-shirayuri": "6c5712c43180f9206bbb71ffafb93507acf48db466319da42af3651edbbda555",
    hater: "1f20bd6856235dfee78fc77f5978f30837a1b443460d910d6cd9f3d8bc5eadfa",
  };
  for (const [slug, hash] of Object.entries(sourceHashes)) {
    assert.equal(createHash("sha256").update(lyrics2026[slug].trim()).digest("hex"), hash, slug);
  }
});

test("画像原稿3枚の境界を正しい順番につなぐ", () => {
  const text = lyrics2026.tarareba;
  assert.ok(text.startsWith("「ただいま\nごめんね、 ありがとう」"));
  assert.ok(text.includes("咲き誇ると前向くから\n\nこんなにも暗くて"));
  assert.ok(text.includes("またあなたを探すの\n\n足跡は消して歩いた"));
  assert.ok(text.endsWith("もう何も見捨てなくていい"));
});

test("M3の出展日・会場・スペース・価格と動画IDを一か所で保持する", () => {
  assert.equal(album2026.event.date, "2026-10-25");
  assert.equal(album2026.event.venue, "東京流通センター");
  assert.equal(album2026.event.space, "第二展示場 1階 お-15b");
  assert.equal(album2026.event.price, "1,000円");
  assert.equal(album2026.crossfadeVideoId, "FH9i9gJuH8Q");
  assert.equal(new URL(album2026.event.url).protocol, "https:");
});

test("全年度の音源キーと配信状態を変えず、歌詞を配信用の年度データへ含めない", () => {
  for (const year of [2024, 2025, 2026]) {
    const album = albums.find((item) => item.year === year);
    assert.equal(album.downloadEnabled, true);
    assert.equal(album.r2Key, `albums/${year}.zip`);
  }
  assert.ok(!JSON.stringify(albums).includes(lyrics2026.hater));
});

test("新しい歌詞URLをサイトマップに載せ、静的なルーティングと安全な文字列描画を使う", async () => {
  const sitemap = await source("public/sitemap.xml");
  for (const slug of ["", ...lyricSlugs.map((slug) => `${slug}/`)]) {
    assert.ok(sitemap.includes(`https://gu-sakkyoku.github.io${album2026.detailPath}${slug}</loc>`));
  }
  assert.ok(!sitemap.includes("<loc>https://gu-sakkyoku.github.io/download/</loc>"));
  const page = await source("src/app/TansanYohou/[song]/page.tsx");
  assert.match(page, /generateStaticParams/);
  assert.match(page, /dynamicParams = false/);
  assert.match(page, /notFound\(\)/);
  assert.match(page, /whitespace-pre-wrap/);
  assert.match(page, /\{text\}/);
  assert.doesNotMatch(page, /dangerouslySetInnerHTML|"use client"/);
  assert.match(await source("src/component/NewAlbumAnnouncement.tsx"), /href=\{album.detailPath\}/);
  // メニューの作品リンクは年度データから作るので、2026年の作品ページも自動で含まれます。
  assert.ok(albumNavigation.some((item) => item.href === album2026.detailPath && item.label === album2026.title));
});

test("動画は自動再生せず、遅延読み込みと代替リンクを用意する", async () => {
  const video = await source("src/component/CrossfadeVideo.tsx");
  assert.match(video, /www.youtube-nocookie.com\/embed\//);
  assert.match(video, /loading="lazy"/);
  assert.match(video, /aspect-video/);
  assert.match(video, /title=\{/);
  assert.match(video, /YouTubeでクロスフェードを聴く/);
  assert.doesNotMatch(video, /autoplay[=:;]|autoplay=1/);
});

test("ヒーローの演出は一度きりで、動きを減らす設定に対応し、フォントのライセンスを同梱する", async () => {
  const announcement = await source("src/component/NewAlbumAnnouncement.tsx");
  const burst = await source("src/component/TansanBurst.tsx");
  const play = await source("src/component/ViewportPlay.tsx");
  // 動きはCSSで、トップのJavaScriptを重くするアニメーション用のライブラリは使いません。
  assert.doesNotMatch(announcement + burst, /framer-motion|"use client"[\s\S]*NewAlbumAnnouncement|Math.random/);
  assert.doesNotMatch(announcement, /"use client"/);
  assert.match(burst, /current === burst \? 0 : current/);
  // 画面に入った合図は一度だけ。動きを減らす設定では合図を付けません。
  assert.match(play, /prefers-reduced-motion: reduce/);
  assert.match(play, /observer.disconnect\(\)/);
  const css = await source("src/app/worlds/tansan.css");
  // 題字は動かしても薄くしない（途中で止まっても読めるようにする）。
  assert.doesNotMatch(css.match(/@keyframes tansan-letter-hop \{[\s\S]*?\n\}/)[0], /opacity/);
  assert.match(css, /prefers-reduced-motion: no-preference\) \{[\s\S]*?\[data-play\]/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{[\s\S]*?\.tansan-shine \{\s*display: none;/);
  assert.match(css, /forced-colors: active/);
  assert.doesNotMatch(css, /animation:[^;]*infinite/);
  for (const license of ["zen-old-mincho", "zen-maru-gothic", "mochiypopone", "orbitron", "fugazone"]) {
    assert.match(await source(`public/licenses/${license}-OFL.txt`), /SIL OPEN FONT LICENSE Version 1.1/);
  }
});

test("作品ごとの世界（テーマ）を年度で決め、明るさをOS設定に左右させない", async () => {
  assert.equal(worldOfYear(2026), "tansan");
  assert.equal(worldOfYear(2025), "horoscope");
  assert.equal(worldOfYear(2024), "nijiiro");
  assert.equal(worldOfYear(2099), "tansan");
  const world = await source("src/component/World.tsx");
  assert.match(world, /tansan: "light"/);
  assert.match(world, /horoscope: "dark"/);
  assert.match(world, /nijiiro: "light"/);
  assert.match(world, /mode=\{worldMode\[name\]\}/);
  assert.match(world, /christmas: "light"/);
  for (const page of ["src/component/HomeContent.tsx", "src/app/christmas/page.tsx"]) {
    assert.match(await source(page), /world="christmas"/, page);
  }
  for (const page of ["src/app/TansanYohou/page.tsx", "src/app/TansanYohou/[song]/page.tsx", "src/app/download/page.tsx"]) {
    assert.match(await source(page), /world="tansan"/, page);
  }
  for (const page of ["src/app/Horoscope/page.tsx", "src/app/Nijiiro/page.tsx", "src/component/ArchiveLyricWrapper.tsx"]) {
    assert.match(await source(page), /worldOfYear\(/, page);
  }
});

test("トップは待たせる演出を置かず、新作を部の紹介より先に見せる", async () => {
  const home = await source("src/component/HomeContent.tsx");
  assert.doesNotMatch(home, /setTimeout|isLoading|"use client"/);
  const content = await source("src/component/Mainpage.tsx");
  assert.ok(content.indexOf("<NewAlbumAnnouncement") < content.indexOf('id="about-club"'));
  assert.doesNotMatch(content, /<br\s*\/>\s*<br\s*\/>/);
  assert.match(content, /音楽とは、命だ/);
});

test("連絡先は公開している3つだけで、公式YouTubeチャンネルへ移動できる", async () => {
  assert.deepEqual(contactNavigation.map((item) => item.href), [
    "mailto:gusakkyoku@gmail.com",
    "https://x.com/GUsakkyoku",
    "https://www.youtube.com/@gusakkyoku",
  ]);
  assert.equal(contactNavigation[2].label, "群馬大学作曲部のYouTubeチャンネル");
  assert.match(await source("src/component/Mainpage.tsx"), /contactNavigation\.map/);
  assert.match(await source("src/component/footer.tsx"), /contactNavigation\.map/);
});

test("ジャケット下の年度は途中で改行せず、枚数・曲数側で狭い幅に対応する", async () => {
  const css = await source("src/app/worlds/tansan.css");
  assert.match(css, /\.tansan-polaroid-caption \{[^}]*align-items: baseline;/);
  assert.match(css, /\.tansan-polaroid-caption > :first-child \{[^}]*flex-shrink: 0;[^}]*white-space: nowrap;/);
  assert.match(css, /\.tansan-polaroid-caption > :last-child \{[^}]*min-width: 0;[^}]*text-align: right;/);
});

test("歌詞の前後移動は収録順で、歌詞のない曲や別の作品を混ぜない", () => {
  const items2026 = lyricItemsOfYear(2026);
  assert.deepEqual(items2026.map((item) => item.href), lyricSlugs.map((slug) => `${album2026.detailPath}${slug}/`));
  assert.equal(items2026[0].position, "Disc 1・5曲目");
  assert.equal(lyricItemsOfYear(2025).length, 8);
  assert.ok(lyricItemsOfYear(2025).every((item) => item.href.startsWith("/Horoscope/")));
  assert.deepEqual(lyricItemsOfYear(2024).map((item) => item.href), ["/Nijiiro/kumori/"]);
  assert.deepEqual(lyricItemsOfYear(2030), []);
});
