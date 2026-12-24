import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import { canListen, christmas } from "../src/data/christmas.ts";
import { eventNavigation } from "../src/data/navigation.ts";
import { nextIndex, playableIndices, timeLabel } from "../src/lib/ep-playback.ts";
import { site } from "../src/data/site.ts";

const source = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");

test("クリスマスEPの特設、メニュー、ジャケットとサイトマップが一致する", async () => {
  assert.equal(christmas.path, "/christmas/");
  assert.ok(eventNavigation.some(({ href, label }) => href === christmas.path && label === christmas.title));
  const sitemap = await source("public/sitemap.xml");
  assert.ok(sitemap.includes(`<loc>${new URL(christmas.path, site.url)}</loc>`));
  const manifest = JSON.parse(await source("src/data/artwork.generated.json"));
  assert.equal(manifest[christmas.artwork].height, manifest[christmas.artwork].width);
  assert.match(await source("public/licenses/instrument-serif-OFL.txt"), /SIL OPEN FONT LICENSE Version 1.1/);
});

test("EPは公開音源だけを再生し、曲名しかないときは再生を案内しない", async () => {
  assert.equal(canListen, christmas.tracks.filter((track) => track.src).length > 0);
  for (const track of christmas.tracks) {
    assert.ok(track.title.trim() && track.artist.trim());
    if (!track.src) continue;
    if (track.src.startsWith("/")) {
      assert.match(track.src, /^\/audio\/christmas\/[\w.-]+\.mp3$/);
      await access(new URL(`../public${track.src}`, import.meta.url));
    } else {
      const url = new URL(track.src);
      assert.equal(url.protocol, "https:");
      assert.equal(url.username + url.password, "");
    }
  }
  const player = await source("src/component/christmas/ChristmasPlayer.tsx");
  assert.equal(player.match(/<audio\s/g)?.length, 1);
  assert.match(player, /<audio\s[^>]*preload="none"/);
  assert.doesNotMatch(player, /autoPlay/);
  assert.match(player, /type="range" aria-label="再生位置"/);
  assert.match(player, /role="alert"/);
});

test("曲番号を保ち、未公開曲を飛ばして順に再生する", () => {
  const order = playableIndices([{}, { src: "/01.mp3" }, {}, { src: "/02.mp3" }, {}]);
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

test("シーク表示は分秒をそろえ、未取得の長さを0秒と誤表示しない", () => {
  assert.equal(timeLabel(0), "0:00");
  assert.equal(timeLabel(63.7), "1:03");
  assert.equal(timeLabel(600.3), "10:00");
  assert.equal(timeLabel(NaN), "–:––");
  assert.equal(timeLabel(Infinity), "–:––");
});
