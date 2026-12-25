import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import test from "node:test";
import { christmas } from "../src/data/christmas.ts";
import { eventNavigation } from "../src/data/navigation.ts";
import { nextIndex, playableIndices, readSpectrum, timeLabel } from "../src/lib/album-playback.ts";
import { site } from "../src/data/site.ts";

const source = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");
const publicFile = (path) => new URL(`../public${path}`, import.meta.url);

test("クリスマスアルバムの題名・メニュー・ジャケット・サイトマップが一致する", async () => {
  assert.equal(christmas.title, "クリスマスアルバム 2026");
  assert.equal(christmas.path, "/christmas/");
  assert.deepEqual(eventNavigation, [{ href: christmas.path, label: christmas.title }]);
  assert.ok((await source("public/sitemap.xml")).includes(`<loc>${new URL(christmas.path, site.url)}</loc>`));
  const manifest = JSON.parse(await source("src/data/artwork.generated.json"));
  assert.equal(manifest[christmas.artwork].height, manifest[christmas.artwork].width);
  for (const path of [christmas.cover, site.logoOnDarkLarge]) await access(publicFile(path));
  const scene = await Promise.all(["snow", "snow-lit", "star", "sky"].map((name) => stat(publicFile(`/art/christmas/${name}.webp`))));
  assert.ok(scene.reduce((sum, { size }) => sum + size, 0) < 700_000, "雪とレコードの絵は、4枚で700KBまでに保つ");
});

test("決まった曲順で、曲名・作者・参加メンバーをクロスフェード動画の表記どおりに掲載する", () => {
  assert.deepEqual(christmas.tracks.map((track) => track.id), [
    "rewind-eve", "neon-christmas", "chocolat", "snowflake", "christmas", "awatenbou-santa", "negai-giftbox",
    "working-on-christmas", "jingle-bell-remix", "wintry", "byakuya", "kumori-nochi-hare", "pop-pop", "noelude",
  ]);
  const names = Object.fromEntries(christmas.tracks.map((track) => [track.id, [track.title, track.note, track.artist].filter(Boolean).join(" / ")]));
  assert.equal(names["rewind-eve"], "Rewind Eve / Howl");
  assert.equal(names["negai-giftbox"], "願い×giftbox / feat.四国めたん / スカイリバー");
  assert.equal(names["kumori-nochi-hare"], "曇りのち晴れ / winter remix feat.AiSuu / C7 (Remixed by コロッケクリームガニ)");
  assert.equal(names["byakuya"], "白夜 / feat.知声 / 花曇");
  assert.equal(names["pop-pop"], "pop / ILLIT (Remixed by naruru)");
  assert.equal(christmas.members.length, 12);
  for (const { artist } of christmas.tracks) {
    if (artist) assert.ok(christmas.members.some((member) => artist.includes(member)), `${artist} が参加メンバーにいません`);
  }
});

test("全14曲の曲名と作者がそろっている", () => {
  for (const track of christmas.tracks) assert.ok(track.title && track.artist);
});

test("音源は取り込みスクリプトが作ったMP3だけを使い、再生を押すまで読み込まない", async () => {
  for (const { id, audio } of christmas.tracks) {
    if (!audio) continue;
    // 曲順ではなく曲の名前で置くので、並べ替えても別の曲が流れません。
    assert.equal(audio.src, `/audio/christmas/${id}.mp3`);
    await access(publicFile(audio.src));
    // 棒の高さは32本×毎秒20コマ。長さが曲と合わないと、音と動きがずれます。
    const { size } = await stat(publicFile(audio.spectrum));
    assert.ok(Math.abs(size / (32 * 20) - audio.seconds) < 0.2, `${id} のスペクトラムの長さ`);
  }
  const player = await source("src/component/christmas/ChristmasPlayer.tsx");
  assert.equal(player.match(/<audio\s/g)?.length, 1);
  assert.match(player, /<audio\s[^>]*preload="none"/);
  assert.doesNotMatch(player, /autoPlay/);
  assert.match(player, /type="range" aria-label="再生位置"/);
  assert.match(player, /role="alert"/);
  // 開ける前の再生バーは見えないので、キーボードでも選べないようにします。
  assert.match(player, /className="xm-dock"[^>]*inert=\{!opened\}/);
});

test("無料ダウンロードは、部のReleasesに置いたZIPへ、トップ・アルバム・ダウンロードの各ページから直接つなぐ", async () => {
  assert.match(christmas.download.href, /^https:\/\/github\.com\/gu-sakkyoku\/gu-sakkyoku\.github\.io\/releases\/download\/christmas-2026\/[a-z0-9-]+\.zip$/);
  assert.match(christmas.download.size, /^\d+MB$/);
  for (const file of ["src/component/christmas/ChristmasFeature.tsx", "src/app/christmas/page.tsx"]) {
    assert.match(await source(file), /<FreeDownload \/>/, file);
  }
  assert.match(await source("src/app/download/page.tsx"), /christmas\.download\.href/);
  // 作ったZIPの置き場所は、gitに入れません。
  assert.match(await source(".gitignore"), /^\/local-output\/$/m);
});

test("曲番号を保ち、音源のない曲を飛ばして順に再生する", () => {
  const order = playableIndices([{}, { audio: {} }, {}, { audio: {} }, {}]);
  assert.deepEqual(order, [1, 3]);
  assert.equal(nextIndex(order, 1, "off", "ended"), 3);
  assert.equal(nextIndex(order, 3, "off", "ended"), undefined);
  assert.equal(nextIndex(order, 1, "off", "prev"), 3);
  assert.equal(nextIndex(order, 3, "off", "next"), 1);
  assert.equal(nextIndex([], 0, "all", "ended"), undefined);
});

test("リピートは曲の終了時だけ適用し、1曲リピート中も手動で次へ移れる", () => {
  assert.equal(nextIndex([0, 2], 0, "one", "ended"), 0);
  assert.equal(nextIndex([0, 2], 0, "one", "next"), 2);
  assert.equal(nextIndex([0, 2], 2, "all", "ended"), 0);
  assert.equal(nextIndex([3], 3, "all", "ended"), 3);
  assert.equal(nextIndex([3], 3, "off", "ended"), undefined);
});

test("再生時間は分秒をそろえ、未取得の長さを0秒と誤表示しない", () => {
  assert.equal(timeLabel(0), "0:00");
  assert.equal(timeLabel(63.7), "1:03");
  assert.equal(timeLabel(600.3), "10:00");
  assert.equal(timeLabel(NaN), "–:––");
  assert.equal(timeLabel(Infinity), "–:––");
});

test("白い棒の高さはコマの間をなめらかにつなぎ、曲の終わりを過ぎたら0にする", () => {
  const data = new Uint8Array(64);
  data[0] = 0; data[32] = 255;
  const levels = new Float32Array(32);
  readSpectrum(data, 0.025, levels);
  assert.ok(Math.abs(levels[0] - 0.5) < 0.01);
  readSpectrum(data, 99, levels);
  assert.equal(levels[0], 0);
});

test("雪・電球・レコードは再生と開いた直後だけ動き、動きを減らす設定では止める", async () => {
  const winter = await source("src/lib/winter.ts");
  assert.match(winter, /prefers-reduced-motion: reduce/);
  assert.match(winter, /request = moving \? requestAnimationFrame\(tick\) : 0/);
  for (const file of ["HomeNight", "PageLights", "NowPlaying"]) {
    assert.match(await source(`src/component/christmas/${file}.tsx`), /prefersStill\(\)/, file);
  }
  const css = await source("src/app/worlds/christmas.css");
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /forced-colors: active/);
  // ジャケットはページと一緒に流します。画面に留めると、スクロールに付いてくるように見えて不自然です。
  assert.doesNotMatch(css.match(/\.xm-sleeve \{[^}]*\}/g).join(""), /sticky|fixed/);
});
