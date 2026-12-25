import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { album2026 } from "../src/data/album2026.ts";
import { archiveAlbums } from "../src/data/archiveAlbums.ts";
import { titlePhrases } from "../src/lib/title-phrases.ts";

const source = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("曲名は、言葉の切れ目でだけ折り返す", () => {
  assert.deepEqual(titlePhrases("フワっと！スペースえすけ〜ぷ！！ feat. 知声, 花隈千冬"), ["フワっと！", "スペースえすけ〜ぷ！！", " ", "feat. 知声, 花隈千冬"]);
  assert.deepEqual(titlePhrases("春風のレクイエム―君を消した空の下で―"), ["春風のレクイエム―", "君を消した空の下で―"]);
  assert.deepEqual(titlePhrases("Dissolve(feat.符色)"), ["Dissolve", "(feat.符色)"]);
  assert.deepEqual(titlePhrases("Tidal Cascade"), ["Tidal Cascade"]);
});

test("まとまりに分けても、曲名の文字は変わらない", () => {
  const titles = [album2026, ...Object.values(archiveAlbums)].flatMap((album) => album.discs.flatMap((disc) => disc.tracks.map((track) => track.title)));
  assert.equal(titles.length, 18 + 23 + 11);
  for (const title of titles) assert.equal(titlePhrases(title).join(""), title);
});

test("曲リスト・歌詞の題名・次の歌詞は、同じ部品で曲名を出す", async () => {
  for (const file of ["TrackList", "LyricSheet", "LyricNav"]) assert.match(await source(`src/component/ui/${file}.tsx`), /<TrackTitle>\{[a-z]+\.title\}<\/TrackTitle>/);
  assert.match(await source("src/app/globals.css"), /\.phrase \{\s*display: inline-block;/);
});
