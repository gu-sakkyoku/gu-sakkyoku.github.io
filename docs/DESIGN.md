# サイトのデザインのしくみ

このサイトは、作品ごとに見た目の「世界」を持っています。ボタン・メニュー・入力欄・曲リストなどの部品は全ページ共通（[Astryx Design System](https://github.com/meta/astryx)）で、色・書体・角の丸さ・飾りだけが作品によって変わります。新しい年度を追加するときも、部品やページの作りを複製する必要はありません。

## 4つの世界

| 世界 | 使うページ | ジャケットから取ったもの |
| --- | --- | --- |
| `tansan`（炭酸予報） | トップの試聴欄、2026年の作品・歌詞、ダウンロード | 夏空の青、白い雲と白いふち、光の玉、白いしぶき、題字の淡いグラデーションと薄紫の影 |
| `horoscope` | 2025年の作品・歌詞 | 群青の宇宙、月の白い光、細かな星、題字の上下にずれるシアン・マゼンタ・黄、走査線の横縞 |
| `nijiiro`（虹色memory） | 2024年の作品・歌詞 | 青紫の枠、薄い緑と桃色の色面、虹色の題字と白いふち、ずらして重ねる影（版ずれ印刷） |
| `christmas`（クリスマスEP） | トップと特設ページ（`/christmas/`） | 部から届いた夜の街灯と雪の写真。夜の紺、白い題字、淡い青と電飾の金色 |

各世界は、OSのライト／ダーク設定に関係なく固定です（`horoscope`とクリスマスEPの特設は暗い背景）。

## どこを直すか

| 直したいもの | ファイル |
| --- | --- |
| 色・書体・角の丸さ・ボタンの形、作品ページの面・枠・題字（下の「作品ごとの部品の見た目」） | `src/themes/<世界>/<世界>Theme.ts` → `npx astryx theme build src/themes/<世界>/<世界>Theme.ts` |
| 絵・題字・動きの飾り | `src/app/worlds/<世界>.css` |
| 全ページ共通の並べ方（曲リスト、歌詞、ダウンロードなど） | `src/app/worlds/shared.css` |
| ヘッダーの高さ・本文の幅・フッター | `src/app/globals.css` |
| メニューの行き先・連絡先 | `src/data/navigation.ts` |
| 年度と世界の対応 | `src/data/worlds.ts` |
| 書体の読み込み | `src/lib/site-fonts.ts`、`src/lib/album2026-font.ts` |

テーマのファイル（`*Theme.ts`）を直したら、必ず`npx astryx theme build`で`.css`と`.js`を作り直してください。生成されたファイルは手で編集しません。CSSを先に読み込むので、JavaScriptが動く前から色が付きます。

## 書体

| 役割 | 炭酸予報 | Horoscope | 虹色memory |
| --- | --- | --- | --- |
| 題字・見出し | Mochiy Pop One | Orbitron | Mochiy Pop One（和文）＋ Fugaz One（欧文） |
| 本文・ボタン | Zen Maru Gothic | Geist（和文はZen Maru Gothic） | Zen Maru Gothic |
| 歌詞本文 | Zen Old Mincho | Zen Old Mincho | Zen Old Mincho |

クリスマスEPでは欧文の題字にInstrument Serif、和文の副題にZen Old Mincho、本文にZen Kaku Gothic Newを使います。

すべてGoogle Fontsで配布されているOFLライセンスの書体です。`next/font`がビルド時に取得して、このサイトから配信します（閲覧時に外部のフォントAPIへ問い合わせません）。ライセンス文は`public/licenses/`にあります。

## 作品ごとの部品の見た目（Astryxのテーマのvariant）

作品ページは、すべてAstryxの部品（Section・Grid・VStack・Card・AspectRatio・List・Heading・Textなど）で組み立てています。
作品ごとの見た目は、各テーマの`components`に足した**同じ名前のvariant**で切り替わります。ページ側は同じ部品の組み合わせのまま、テーマが変わるだけで世界観が変わります。

| 部品と名前 | 炭酸予報 | Horoscope | 虹色memory |
| --- | --- | --- | --- |
| `Section variant="stage"`（ページ最上部） | 夏空のグラデーション | 群青の夜空と月の光 | 青紫・桃色・薄緑の色面 |
| `Section variant="band"`（横幅いっぱいの帯） | 空の濃い青 | 深い夜 | 方眼の紙 |
| `Section variant="panel"`（曲リストなどの面） | 白い泡の面 | 夜空が透けるガラス | 版ずれの紙 |
| `Card variant="jacket"`（ジャケット・動画の枠） | 白いふちの写真 | 月明かりの細い線 | 濃い線とずれた影 |
| `Heading type="album-title"` | 淡いグラデーションの2×2の題字 | Orbitronの白に黄の影 | 虹色の題字 |
| `Text type="eyebrow"` / `"track-number"` | 丸い書体 / 泡の玉 | シアンの小さな文字 / 光る数字 | 貼ったラベル / 斜体の数字 |

濃い面の上の文字は`MediaTheme mode="dark"`で白にし、その上のボタンの色は各テーマの`onDark`で決めています。
テーマで描けない絵（雲・泡・星・目盛り環・虹のアーチなど）だけを`src/app/worlds/<世界>.css`に書きます。

### 3作品の構図

同じテンプレートにそろえず、ジャケットから構図そのものを変えています。

- 炭酸予報：夏空いっぱいに、ジャケットと同じ2×2の題字「炭酸／予報」。写真をその右肩に重ね、開いた瞬間に泡が一度だけ吹き上がります。
- Horoscope：夜空の観測記録。左の列（題字・ジャケット・天体観測器の目盛り環）をPC幅で画面に留め、右の列で動画と星図のような曲リストを読み進めます。
- 虹色memory：題字を大きく掲げ、ジャケットの隣で曲リストが1曲ずつ虹の七色をたどります。

## 動き

- 動きは、各ページの**ひとつの見せ場で一度だけ**（炭酸予報は題字と泡、Horoscopeは題字の版が集まる動き、クリスマスEPはジャケットからのぞくレコード）。段落や見出しごとにふわっと現れる演出は付けません。繰り返し動き続ける飾りも置きません。
- スクロールに合わせて飾りがわずかに動きますが、スクロールの速さや位置は変えません。
- 歌詞本文、ヘッダー、ダウンロードの入力欄は動かしません。
- OSで「視差効果を減らす」「アニメーションを減らす」を選んだ人には、最初から止まった状態で表示します。
- 動きの共通処理は`src/component/AlbumMotion.tsx`です。`data-depth`・`data-tilt`で奥行きと傾きの基準を指定します。
- 動きはCSSで書きます（アニメーション用のライブラリは読み込みません）。トップの新作紹介のように「画面に入ったら一度だけ」動かすものは、要素に`data-play-on-view`を付けると、`src/component/ViewportPlay.tsx`が画面に入った時点で`data-play`を付け、CSSはそれを合図に再生します。止まった状態が完成形で、動きはそこへ戻ってくるだけです。
- ぼかした光（同じ位置に色付きの影を広げる表現）は使いません。光らせたいときは、題字と同じく色をずらして重ねます（版ずれ）。

## ページの移り変わり

- ページを移るとき、ヘッダーはそのまま残り、本文だけが短く入れ替わります。作品一覧のカードを押すと、そのジャケットが作品ページの大きなジャケットの位置まで移ってきます。
- ブラウザ自身のページ移動の機能（`globals.css`の`@view-transition`）なので、JavaScriptのページ切り替えは使いません。対応していないブラウザと、動きを減らす設定では、ふつうのページ移動です。
- つなぐジャケットは、作品ページでは`album-jacket`のクラスが付いた1枚、作品一覧では押したカードの絵です（`src/component/ui/JacketHandoff.tsx`が、移る直前に画面に見えているカードだけを選びます）。同じ名前が1ページに2つあるとブラウザはつなぎを取りやめるので、ほかの要素に`view-transition-name: album-jacket`を付けないでください。

## 文字の組み方とブラウザが描く部分

- 見出し・ボタン・リンク・曲の行は、言葉（文節）の途中で折り返しません（`word-break: auto-phrase`。Chrome・Edgeで有効）。見出しは各行の長さをそろえ、文章は最後の行に1〜2文字だけ残らないようにします。歌詞は原稿の改行どおりなので対象外です。
- 選択した文字の色、入力中の点滅する線、チェックボックス、押した瞬間の色、スクロールバーも、開いている作品の色にそろえます（`globals.css`）。Horoscopeのページは、スマホのアドレスバーなども濃紺にします（`src/app/Horoscope/layout.tsx`）。
- 題字の上に小さなラベル（「群馬大学作曲部 3rdアルバム」など）を置きません。作品の情報は、炭酸予報ではポラロイドの余白の書き込み、Horoscopeでは観測記録の「作品」の行に置きます。虹色memoryの貼り紙のラベルは、ノートに貼った紙という作品の見た目そのものなので残しています。

## デザインの点検

見た目を変えたら、ビルドしたページを次のスキル・道具で点検しています。どれも点検の材料で、最終的には実際の画面を見て判断します。

- [Impeccable](https://impeccable.style)の検出器：`impeccable detect`で、ビルドしたページ（例：`http://localhost:3124/`）をPC幅とスマホ幅（`--viewport 390x844`）で走査します。
- 作品の見た目として意図したもの（ジャケットの題字のグラデーション、虹色memoryの方眼、DAWのトラック色など）は、理由を付けて`.impeccable/config.json`に例外として記録しています。例外を足すときも、必ず理由を書いてください。
- Vercelの[Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines)とReactの性能の指針：ページ全体をブラウザ専用の部品（`"use client"`）にしない、重いライブラリを読み込まない、などを確認します。

## サイト内のリンク

サイト内のリンクは、Next.jsの画面切り替え（`next/link`）を使わず、通常のページ移動にしています。Next.js 15の静的書き出しでは、裏で取りに行く画面データ（`index.txt`）の取得に失敗すると、そのデータファイル自体へ移動して文字の羅列が表示される不具合があるためです（2026-11-12に本番で発生）。`next/link`・`useRouter`・Astryxの`LinkProvider`は使わないでください（`tests/header-layout.test.mjs`で確認しています）。

## ジャケット画像

元のPNGやJPEGは残したまま、`scripts/generate-artwork.mjs`で画面幅に合った軽いWebP（`public/art/`）を作って表示しています。ヘッダーのロゴも同じスクリプトで320px幅のWebP（10〜15KB）を作って表示し、元のPNGは検索結果・SNSの共有画像に使います。ジャケットやロゴを差し替えたら、次を実行して生成物も一緒にコミットしてください。

```bash
node scripts/generate-artwork.mjs
```

## 守っていること

- 歌詞本文・改行・曲順・作者表記・URLは変更しない（`tests/album-2026.test.mjs`、`tests/archive-albums.test.mjs`で確認）。
- 頼まれていない宣伝文句や、飾りの番号は足さない。
- 歌詞へのリンクは、色だけでなく下線と矢印でもリンクだと分かるようにする。
- 押せるところは指で押しやすい大きさ（44px以上）にし、キーボードでも操作でき、選択中の場所が見えるようにする。
- 作品ごとの飾りのCSSは、その作品の世界の中だけに効くようにする（`tests/worlds.test.mjs`で確認）。

## クリスマスEP

- トップの告知は`src/component/christmas/ChristmasFeature.tsx`、特設は`src/app/christmas/page.tsx`です。ジャケットは同じ写真を使い、トップだけ画面の形に合わせて表示範囲を変えます。
- 画像の元は`public/christmas-ep.jpg`です。レコード盤は`src/app/worlds/christmas.css`、電飾と星・雪の結晶は`src/component/christmas/WinterLights.tsx`で描いています。最初だけ電球が順に灯り、動きを減らす設定では最初から点灯しています。
- `src/component/christmas/ChristmasPlayer.tsx`では全曲で1つの再生機を使い、選んだ曲名と再生位置に電飾と同じ金色を使います。曲目をスクロールしている間はヘッダーの下に操作部が残ります。横向きなど高さが少ない画面では固定を外します。
- 曲送りとリピートの規則は`src/lib/ep-playback.ts`にまとめています。曲の追加だけならこのファイルの編集は不要です。
- [曲の登録方法](../README.md#christmas-ep)と[登録データ](../src/data/christmas.ts)を参照してください。

## 新しい年度を追加するとき（デザイン面）

1. `src/themes/`に新しい世界のフォルダを作ります。既存の世界を参考に`<名前>Theme.ts`と`<名前>Theme.doc.mjs`を書き、`npx astryx theme build`と`npx astryx theme add <名前>`を実行します。
2. `src/data/worlds.ts`に年度と世界の対応を1行足し、`src/component/World.tsx`の`worldMode`に明るさ（light / dark）を足します。
3. 飾りが必要なら`src/app/worlds/<名前>.css`を作り、`globals.css`で読み込みます。
4. ジャケットの軽量版を作ります（上の「ジャケット画像」）。

ページの組み立て（曲リスト、歌詞ページ、ダウンロード）は共通部品なので、作り直す必要はありません。
