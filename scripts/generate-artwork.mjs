// ジャケットなどのPNG・JPEGから、画面幅に合った軽いWebPを作ります。
// 元の画像は変更・削除しません。画像を差し替えたら `node scripts/generate-artwork.mjs` を実行し、
// public/art/ と src/data/artwork.generated.json を一緒にコミットしてください。
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
// URLの .pathname は日本語のフォルダ名を %E7… のように変換してしまうため、fileURLToPath で実際のパスにします。
import { fileURLToPath } from "node:url";

// sharpはNext.jsに同梱されているものを使い、依存関係を増やしません。
const sharp = createRequire(import.meta.resolve("next"))("sharp");

// 表示する大きさの候補（px）。元画像より大きい幅は作りません。
const widths = [160, 480, 960, 1500];
// ジャケットなど。public/ からの位置で書きます。
const sources = [
  { file: "christmas-2026.jpg" },
  { file: "cover2026-tansan-yohou.png" },
  { file: "cover1.png" },
  { file: "cover2.png" },
  { file: "cover31.png" },
  { file: "gamoji.png" },
];

const publicDir = new URL("../public/", import.meta.url);
const outDir = new URL("art/", publicDir);
await mkdir(outDir, { recursive: true });

const manifest = {};
for (const { file } of sources) {
  const input = sharp(fileURLToPath(new URL(file, publicDir)));
  const { width, height } = await input.metadata();
  const name = file.replace(/\.(png|jpe?g)$/i, "").replaceAll("/", "-");
  const targets = widths.filter((value) => value <= width);
  const variants = [];
  for (const target of targets) {
    const output = `art/${name}-${target}.webp`;
    await input
      .clone()
      .resize({ width: target })
      .webp({ quality: target <= 160 ? 78 : 82 })
      .toFile(fileURLToPath(new URL(output, publicDir)));
    variants.push({ width: target, src: `/${output}` });
  }
  manifest[`/${file}`] = { width, height, variants };
}

// ヘッダーのロゴ。表示は最大104px幅なので、高解像度の画面（3倍）でもにじまない320px幅のWebPだけを作ります。
// 元のPNG（2084px・4167px）は、検索結果・SNSで共有したときの画像としてそのまま使います。
for (const file of ["site-logo-blue.png", "site-logo-white.png"]) {
  const output = `art/${file.replace(/\.png$/i, "")}-320.webp`;
  await sharp(fileURLToPath(new URL(file, publicDir)))
    .resize({ width: 320 })
    .webp({ quality: 90, alphaQuality: 100 })
    .toFile(fileURLToPath(new URL(output, publicDir)));
}

// クリスマスアルバムのプレイヤーの背景。クロスフェード動画と同じく、ジャケットの写真をぼかして敷きます。
// ブラウザで毎回ぼかすとスマホで重くなるので、先にぼかした小さな画像（数KB）を引き伸ばして使います。
await sharp(fileURLToPath(new URL("christmas-2026.jpg", publicDir)))
  .resize({ width: 640 })
  .blur(20)
  .webp({ quality: 70 })
  .toFile(fileURLToPath(new URL("art/christmas-2026-blur.webp", publicDir)));

// 同じく、トップの題字とレコードのラベルに使う白いロゴ。周りの透明な余白を切り落とします。
await sharp(fileURLToPath(new URL("site-logo-white.png", publicDir)))
  .trim()
  .resize({ width: 1200 })
  .webp({ quality: 88, alphaQuality: 100 })
  .toFile(fileURLToPath(new URL("art/site-logo-white-trim.webp", publicDir)));

await writeFile(
  new URL("../src/data/artwork.generated.json", import.meta.url),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(`generated ${Object.values(manifest).flatMap((item) => item.variants).length} files`);
