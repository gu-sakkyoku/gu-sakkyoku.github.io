import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
import test from "node:test";
import { canListen, christmas } from "../src/data/christmas.ts";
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
  for (const path of ["/art/christmas-2026-blur.webp", site.logoOnDarkLarge]) await access(publicFile(path));
  assert.ok((await stat(publicFile("/art/christmas-2026-blur.webp"))).size < 20_000, "背景は数KBに保つ");
});

test("曲目と参加メンバーを、クロスフェード動画の表記・順番どおりに掲載する", () => {
  assert.equal(christmas.tracks.length, 14);
  const names = christmas.tracks.map((track) => [track.title, track.note, track.artist].filter(Boolean).join(" / "));
  assert.equal(names[0], "Rewind Eve / Howl");
  assert.equal(names[8], "願い×giftbox / feat.四国めたん / スカイリバー");
  assert.equal(names[12], "曇りのち晴れ / winter remix feat.AiSuu / C7 (Remixed by コロッケクリームガニ)");
  assert.equal(names[13], "白夜 / feat.知声 / 花曇");
  assert.equal(christmas.members.length, 12);
  for (const { artist } of christmas.tracks) {
    if (artist) assert.ok(christmas.members.some((member) => artist.includes(member)), `${artist} が参加メンバーにいません`);
  }
});

// 8曲目の曲名が決まったら、todo を外して「必ず全曲そろっている」確認にします。
test("全14曲の曲名と作者がそろっている", { todo: "8曲目の曲名が未確定" }, () => {
  for (const track of christmas.tracks) assert.ok(track.title && track.artist);
});

test("音源は取り込みスクリプトが作ったMP3だけを使い、1つもなければ準備中と案内する", async () => {
  assert.equal(canListen, christmas.tracks.some((track) => track.audio));
  for (const [index, { audio }] of christmas.tracks.entries()) {
    if (!audio) continue;
    const name = String(index + 1).padStart(2, "0");
    assert.equal(audio.src, `/audio/christmas/${name}.mp3`);
    await access(publicFile(audio.src));
    // 棒の高さは32本×毎秒20コマ。長さが曲と合わないと、音と動きがずれます。
    const { size } = await stat(publicFile(audio.spectrum));
    assert.ok(Math.abs(size / (32 * 20) - audio.seconds) < 0.2, `${name}曲目のスペクトラムの長さ`);
  }
  const player = await source("src/component/christmas/ChristmasPlayer.tsx");
  assert.equal(player.match(/<audio\s/g)?.length, 1);
  assert.match(player, /<audio\s[^>]*preload="none"/);
  assert.doesNotMatch(player, /autoPlay/);
  assert.match(player, /type="range" aria-label="再生位置"/);
  assert.match(player, /role="alert"/);
  assert.match(player, /音源は準備中です/);
  // 開ける前の再生バーは見えないので、キーボードでも選べないようにします。
  assert.match(player, /className="xm-dock"[^>]*inert=\{!opened\}/);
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
  for (const file of ["Snow", "Garland", "ChristmasPlayer"]) {
    assert.match(await source(`src/component/christmas/${file}.tsx`), /prefersStill\(\)/, file);
  }
  const css = await source("src/app/worlds/christmas.css");
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /forced-colors: active/);
  // ジャケットはページと一緒に流します。画面に留めると、スクロールに付いてくるように見えて不自然です。
  assert.doesNotMatch(css.match(/\.xm-sleeve \{[^}]*\}/g).join(""), /sticky|fixed/);
});
