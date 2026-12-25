# 群馬大学作曲部公式サイト

群馬大学作曲部が管理する公式Webサイトのリポジトリです。

このリポジトリは、2026年以降の歌詞掲載とダウンロードカード機能を継続的に管理するために作成しました。初期コードは、従来の歌詞サイト
[`endo1192/gu-sakkyoku-album`](https://github.com/endo1192/gu-sakkyoku-album)
の現在の公開状態を土台にしています。

> [!IMPORTANT]
> 従来のリポジトリと旧サイトは、過去に配布したCDの印刷済みURLを維持するために残します。
> このリポジトリから旧サイトを置き換えたり、旧URLを削除したりしません。

## 来年以降に管理する部員へ

まず、次の3点だけ覚えてください。

1. **古いサイトは消しません。** 以前のCDに印刷された歌詞ページのURLがあるためです。
2. **新しいサイトのダウンロード入口は毎年同じです。** カードのQRは `https://gu-sakkyoku.github.io/download/` を指します。2024・2025・2026のアルバムを同じ入口から選べます。
3. **音源ZIPとカードのコードはGitHubへ載せません。** ZIPは部の非公開Cloudflare R2、コードの実値は部内の非公開保管先、照合用ハッシュだけはCloudflareのSecretに入れます。

「GitHub」はサイトの文章・見た目を管理する場所、「GitHub Pages」はそれを公開する場所、「Cloudflare Worker」はコードを確認する場所、「R2」はZIPを保管する場所です。全部を一人で設定する必要はありません。技術担当と共同管理者で分担してください。

## 次の部員への引き継ぎ

このサイトは、今の担当者が卒業しても続けられることが大切です。**支払い責任者は部内で暫定的に決まり、R2で本番配信します。ただし、請求・支払い方法の引き継ぎは別途必要です。** 担当者の実名、カード番号、ログイン情報は、この公開リポジトリに書かず、部内の非公開の引き継ぎ先で管理してください。

役割は次のように分けて考えます。会計・支払い担当は料金と請求を確認し、サイト担当はページ・ZIP・認証の動作を確認し、共同管理者は変更内容をレビューします。同じ人が複数の役割を兼ねても構いませんが、**費用の承認と技術的な操作を一人だけの判断にしない**ことを勧めます。

卒業・交代前には、後任をGitHub Organizationと作曲部Cloudflare Accountに**本人のアカウントで招待**し、後任が公開ページ、請求情報、非公開ZIPの設定へ必要な範囲でアクセスできることを一緒に確かめます。パスワードを渡すだけの引き継ぎはしません。請求先・通知先・二段階認証の復旧方法を確認し、後任が実際に試せてから、旧担当者の権限を整理します。支払い方法を変える権限とサービス契約を変える権限は同じではないため、担当する作業に合う権限も確認してください。

引き継ぎ時に見落としやすいのは、旧CDの印刷済みURL、全カード共通の新しいQR、無料枠を超えたときの請求、年度共通コードの流出です。**料金通知は利用を自動停止する上限ではありません。** 旧URLや前年までのコードを、後任が事情を知らずに変更しないようにしてください。

手順のチェックリスト、問題点、次の部員に議論してほしい事項は[引き継ぎ・運用の記録](docs/HANDOVER.md)にまとめました。Cloudflareの具体的な初期設定は[Cloudflareバックエンド設定方針](docs/CLOUDFLARE_SETUP.md)を参照してください。

## 検索で公式サイトを見つけてもらうために

このサイトのトップは「群馬大学作曲部 公式サイト」として公開します。ただし、検索順位はGoogleなどが決めるため、設定だけで上位表示を保証することはできません。公開後に部のGoogleアカウントで次を確認してください。

1. [Google Search Console](https://search.google.com/search-console/)に、**URLプレフィックス** `https://gu-sakkyoku.github.io/` を登録します。`github.io` 全体のドメイン所有権ではなく、このサイトのURLを登録します。Googleが指定するHTML確認ファイルを使う場合は、技術担当がそのファイルを `public/` に置いて公開してから確認します。部のGoogleアカウントで所有し、個人の卒業で管理不能にならないようにします。
2. サイトマップ `https://gu-sakkyoku.github.io/sitemap.xml` を送信します。トップ、作品、歌詞ページを掲載し、カード向けで検索対象外の `/download/` は含めません。
3. Search Consoleの「URL検査」でトップ `https://gu-sakkyoku.github.io/` を確認し、必要ならインデックス登録をリクエストします。検索結果へ反映されるまで時間がかかることがあります。
4. 公式Xのプロフィールや部の紹介ページなど、部が管理できる場所のリンクを新サイトへ更新します。**旧CDに印刷された歌詞URLは削除・一括転送しません。** 旧サイトから新サイトへ案内する場合も、旧歌詞ページを使える状態で残します。
5. 月に一度程度、Search Consoleで「群馬大学作曲部」の検索表示回数・クリック数とページの登録状況を確認します。順位を約束する業者への支払いや不自然なリンク購入は不要です。

所有権確認ファイルは`public/googlee076604813061fc6.html`です。これはGoogleが発行した公開用の確認情報で、ダウンロードコードではありません。確認後も削除・名前変更をせず残してください。担当者が変わるときは、Search Console側でも次の管理者を追加します。

サイトの文章・作品情報が変わったら、トップの説明とサイトマップも確認してください。Googleの確認ファイルは公開しても、Googleアカウントのパスワードや認証コードをリポジトリへ書いてはいけません。

### 検索結果に「GitHub」と表示されたとき

検索結果のURLの上に出る呼び名（サイト名）は、GitHub Organizationの名前とは別です。このサイトは**「群馬大学作曲部」**を希望名としてGoogleへ伝えます（「GU sakkyoku」「群大作曲部」は別名）。希望名・説明は`src/data/site.ts`でまとめて管理し、ページタイトル「群馬大学作曲部 | 公式サイト」、トップの見出し、`WebSite`構造化データ、SNS用の`og:site_name`をすべて同じ名前に揃えています。

以前は希望名を英語の「GU sakkyoku」にしていましたが、タイトルや見出しの「群馬大学作曲部」と食い違っていたため採用されず、`github.io`全体の名前である「GitHub」が表示されていました（2026-11）。希望名を変えるときは、これらの場所を必ず一緒に変えてください（`tests/site-metadata.test.mjs`で確認しています）。

検索結果の小さい画像は「ファビコン」です。正式ロゴは青い透過素材の`public/site-logo-blue.png`です。白いヘッダー・SNS共有・検索用アイコンは、`src/data/site.ts`の`logo`を共通の参照先にしています。白色版の`public/site-logo-white.png`は濃い背景で使うための支給素材で、元画像は加工せず保管しています。

検索用`public/site-icon.png`、Apple用`public/apple-touch-icon.png`、ブラウザ用`src/app/favicon.ico`は正式ロゴから小さく書き出した画像です。ロゴを変更したら技術担当が`src/data/site.ts`の`logo`と正方形の画像サイズ`logoSize`を確認し、`npm ci`の後に`node scripts/generate-site-icons.mjs`を実行します。元画像は変更せず、生成した3ファイルも一緒に公開してください。`robots.txt`でアイコンをブロックしないでください。

**公開してもGoogleの表示はすぐには変わりません。** サイト名やアイコンの採用はGoogleが決めるため、設定で表示を保証することはできません。公開後、部のSearch ConsoleでトップURLの「URL検査」からインデックス登録をリクエストし、再クロールを待ちます。数日から数週間かかることがあります。同じ申請を繰り返したり、部の名前を不自然に何度も本文へ追加したりする必要はありません。[サイト名の公式案内](https://developers.google.com/search/docs/appearance/site-names?hl=ja)と[ファビコンの公式案内](https://developers.google.com/search/docs/appearance/favicon-in-search?hl=ja)を参照してください。

### 検索で旧サイトが新サイトより上に出るとき

旧サイト（`https://gu-sakkyoku-album.pages.dev/`）は2025年から公開されていて、外からのリンクも長く集まっているため、しばらくは新サイトより上に出ることがあります。旧サイトは過去のCDに印刷したURLを守るため、**削除・転送・書き換えをしない**方針です（2026-11に部として再確認）。新サイト側では次の手当てをしています。

- サイト名・ページタイトル・見出しを「群馬大学作曲部」に揃え、トップに`WebSite`と`Organization`（作曲部と公式X・YouTubeのつながり）の構造化データを載せています（`src/data/site.ts`）。
- サイトマップにトップ・作品・歌詞ページを載せています。

順位はGoogleが決めるので保証はできませんが、部の側で次を行うと新サイトが公式だと伝わりやすくなります。

1. 公式X（@GUsakkyoku）のプロフィールと、YouTubeチャンネルの説明・リンク欄を、新サイト `https://gu-sakkyoku.github.io/` にする。
2. 大学のサークル紹介など、部が頼めるページのリンクを新サイトにしてもらう。
3. Search Consoleでサイトマップを送り、トップの「URL検査」からインデックス登録をリクエストする（上の手順）。

### サイトマップの取得エラーを調べる技術担当へ

`public/sitemap-diagnostic.xml`は、Googleの取得エラーを切り分けるために用意した、トップページ1件だけの一時的な検証用ファイルです。XML内の追加要素をなくして比較するため、説明はこのREADMEに記載しています。普段使う本番サイトマップは引き続き`public/sitemap.xml`です。`robots.txt`の参照先を検証用へ切り替えたり、本番サイトマップを置き換えたりしないでください。

Search Consoleの「サイトマップ」画面に`sitemap-diagnostic.xml`を送信し、本番用と取得結果を比較します。「URL検査」のライブテストで取得できることと、サイトマップの読み取りが成功することは別の確認です。XMLファイル自体を検索に載せるためのインデックス登録リクエストは不要です。両方とも失敗する場合も、すぐにサイトのコードが原因とは断定せず、Googleのエラー詳細・HTTP応答・robots.txtを確認してください。検証が終わったら、担当者同士で結果を確認してから検証用ファイルとSearch Console上の送信記録を整理します。

## クリスマスアルバム 2026

特設ページは `/christmas/` です。全14曲をその場で聴けて、まとめて無料でダウンロードもできます。再生すると、レコードから灯りがのぼってツリーになり、アルバムが進んだ分だけ灯りがともります。

### 音源を入れる・差し替える手順

1. 音源（WAV・MP3など）を1つのフォルダに集めます。曲ごとのサブフォルダに分かれていてもかまいません。ファイル名に、曲名か [`src/data/christmas.ts`](src/data/christmas.ts) の `id`（例：`neon-christmas`）が入っていれば自動で照合します。番号は付いていてもいなくてもかまいません。
2. 次を実行します。届いた曲だけでも実行でき、後から足せます。元のファイルは変わりません。

```bash
uv run scripts/prepare-christmas-audio.py ~/Downloads/クリスマス音源
```

3. `public/audio/christmas/`（試聴用のMP3と、灯りを動かすデータ）と `src/data/christmas-audio.generated.ts` を一緒にコミットして公開します。

試聴用のMP3は、曲ごとの音量差が出ないよう、いちばん静かな曲（−12 LUFS）に合わせて下げてあります。先頭の無音も切ってあります。
音源のない曲は曲名だけを表示し、再生は次の曲へ飛ばします。

**`public/audio/christmas/` のMP3は、誰でも聴けて保存もできます。** 部内で公開の許可を得た音源だけを入れてください。カード購入者用のZIPや非公開R2の音源とは別のものです。
既存の曲を編曲した作品（「あわてんぼうのサンタクロース」など）は、サイトでの配信に著作権の手続きが必要かを確認してください。再生を止めるときは、`src/data/christmas-audio.generated.ts` のその曲の行と、`public/audio/christmas/` の同じ名前のファイルを消し、下の無料ダウンロードのZIPもその曲を抜いて作り直します。

### 無料ダウンロードのZIPを差し替える

トップとアルバム画面の「無料ダウンロード」は、GitHubの[Releases](https://github.com/gu-sakkyoku/gu-sakkyoku.github.io/releases/tag/christmas-2026)に置いたZIP（全曲の320kbps MP3とジャケット）へ直接つながります。カードのコードは要りません。ZIPはgitに入れません。

音源・曲順・ジャケットを変えたら、ZIPも作り直して置き換えます。中の曲番号は、サイトの曲順から付きます。リンクは変わりません。

```bash
uv run scripts/prepare-christmas-audio.py ~/Downloads/クリスマス音源 --zip
```

```bash
gh release upload christmas-2026 local-output/gunma-sakkyoku-christmas-album-2026.zip --clobber
```

容量が変わったら、[`src/data/christmas.ts`](src/data/christmas.ts) の `download.size` も直します。ダウンロードされた回数は、次で確認できます。

```bash
gh release view christmas-2026 --json assets --jq '.assets[].downloadCount'
```

### 曲名・曲順・メンバー・ジャケット・背景を直す

- 曲名・作者・曲順・参加メンバー：[`src/data/christmas.ts`](src/data/christmas.ts)。曲順は `entries` を並べ替えるだけで、音源はそのまま使えます。変えたら、上の無料ダウンロードのZIPも作り直します。
- ジャケット：`public/christmas-2026.jpg` を差し替え、`node scripts/generate-artwork.mjs` を実行します。
- 背景の雪・レコード・街灯・夜空：`uv run scripts/christmas-scene.py` で描き直します。3DCGの計算で描いていて、夜空はジャケットの写真を加工したものです。画像生成AIは使っていません。

### 歌詞を直す・足す

歌詞は [`src/data/christmas-lyrics.ts`](src/data/christmas-lyrics.ts) にあります。いまは「SnowFlake」「白夜」「曇りのち晴れ」の3曲です。1行は、次の形で書きます。

```text
<00:12.00>ゆ<00:12.35>き|<00:12.80>が<00:13.40>
```

- `<分:秒>` は、次の文字を歌い始める時刻です。行の最後の時刻は、声が切れる時刻です。1文字ずつでなく、文節ごとに書いてもかまいません。
- `|` は、狭い画面で折り返してよい所です。何も書かない行は、歌詞の1行あきになります。
- 曲を足すときは、[`src/data/christmas.ts`](src/data/christmas.ts) の `id` と同じ名前で書き足します。曲目に「歌詞」の印が付き、再生画面に「歌詞」ボタンが出ます。
- 行を送る時刻と、歌のない間に出る3つの点は、書いた時刻から自動で決まります。

**音源を差し替えたら、歌詞の時刻も確かめてください。** 頭の長さが変わっただけなら全部の時刻を同じだけずらし、歌い方が変わったら付け直します。文字と改行は、作者から届いた歌詞のままにします（テストで確認しています）。「曇りのち晴れ」だけは、届いた歌詞とこの音源の歌が何か所か違うため、歌っている言葉に合わせています。

### 聴き方

- 「再生」か曲名を押すと、再生画面が開きます。左上の矢印・下へなぞる操作・Escキーで曲目に戻り、画面の下のバーからまた開けます。
- 曲目に「歌詞」の印がある曲では、再生画面の「歌詞」を押すと、歌に合わせて進む歌詞が出ます。行を押すと、そこから聴けます。自分で動かしたあとは、3秒たつと歌っている行へ戻ります。スマホでは下の操作がしばらくすると隠れ、画面に触れるとまた出ます。
- 再生画面では、曲送り・再生位置・リピート（全曲→1曲→なし）・ミュートを操作できます。位置の線を選ぶと、左右キーで5秒ずつ動かせます。
- スマホのロック画面やイヤホンのボタンでも操作できます。
- 曲を替えても、前に聴いていた曲は続きから始まります（ページを閉じるまで）。

## Download Card（ダウンロードカード）

購入者はカードのQRを読み取り、`/download/`で購入した年度を選び、カードに書かれたコードを入力します。正しいコードと認証チェックを通過したときだけ、ZIPのダウンロードが始まります。2024・2025の曲紹介・歌詞ページへも同じ画面から移動できます。2026年も同じ操作です。

### 2026年「炭酸予報」と既存ZIPの更新

トップの「作品一覧」は、`src/data/albums.ts`に登録した年度を新しい順に並べ、いちばん新しい作品を横いっぱいに見せます。新年度を追加すると、作品名・ジャケット・曲数・ダウンロードの案内が同じデータから出ます。配信を停止したときは、作品ページの案内も「一時停止」に変わります。作品ページのリンクは`/download/#album-2026`のように該当年度へ移動しますが、印刷カードの共通QRは従来の`/download/`のままです。

**2026-10-09現在：2026年の修正版ZIPへ差し替え、配信を再開しました。** 公開後に収録内容の不備が見つかり、2026年だけページとWorkerの両方で一時停止していました。提供された修正版の破損チェックと、一時保存先・配信先からの全量SHA-256一致を確認してから再開しました。2024・2025年のZIPと3年度の既存コード・ハッシュは変更していません。正式な曲名・曲順の一覧は未登録なので、共同管理者が確認してから`src/data/albums.ts`へ追記してください。ZIP内のファイル名から推測してサイトに掲載しません。

停止・再開は技術担当と一緒に行ってください。停止時は対象年度の`downloadEnabled`を`false`、`unavailableReason`を`"paused"`にし、**Workerも再デプロイ**してからGitHub Pagesへ反映します。ページのボタンを隠すだけでは、古い画面からの取得を止められません。Workerは停止前に発行したリンクも拒否しますが、既に保存されたファイルや開始済みの転送は取り消せません。修正版を同じ`albums/2026.zip`へ差し替え、破損チェックに加えて曲・収録内容を部内で確認してから、`downloadEnabled`を`true`へ戻し、`unavailableReason`を削除してWorkerとページを再公開します。**コードとQRは再発行しません。**

**2024・2025年のZIPを差し替えても、カードのコードとQRは変えません。2026年も準備済みのコードを使います。** 同じ年度の修正版は同じR2キーへ差し替えます。Worker Secretの既存年度のハッシュを消したり、コードを再発行したりしないでください。今回の更新では、全量の照合後に旧ZIPの一時コピーも削除する方針です。後から旧版へ戻す必要がある場合は、部内で別途保管した元ZIPが必要です。

2026-10-09に3年度の新ZIPをR2へ登録し、その後2026年だけ修正版（629,563,741バイト、約630MB）へ差し替えました。どちらの更新でも一時保存先と配信先の両方で全量のSHA-256一致を確認しました。R2に残すのは配信用の3本だけで、旧版と一時コピーは削除済みです。QRのURLと既存コードは変更していません。ファイルの一致・破損チェックは、曲の収録内容の正しさまで保証するものではないため、頒布前に部内で内容も確認してください。

コードの実値は発行した管理者のPCの`local-output/production-codes-2026.txt`など、Workerへ登録するハッシュは同じPCの`local-output/production-code-hashes.json`に保存されています。Git管理外なので、GitHubからcloneしても付いてきません。実値を部内の安全な保管先へ引き継ぎ、印刷原稿に載せます。秘密の値をサイトのJavaScript、README、Issue、Pull Requestへ書かないでください。

カードのQRは**年度が違っても同じURL**です。年度ごとに変わるのは印刷するコードと作品名だけです。QRは[`public/download-qr.svg`](public/download-qr.svg)にあります。カードの印刷前には、実際のスマートフォンで読み取り、表示URLが部の確定した公開URLか確認してください。独自ドメインへ移るなら、印刷前にQR・公開設定・サイト内のURLをまとめて更新します。

### 2027年など、新しいアルバムを追加するとき

1. 部内で作品名、曲順、ジャケット、配布許可、完成ZIPを確認します。ZIPを一度開いて壊れていないか確認してください。
2. `src/data/albums.ts`に新しい年度を1件追加します。前年の書き方をコピーし、最初は`downloadEnabled: false`、`r2Key: "albums/2027.zip"`にします。曲名をここに並べると一覧に表示されます。
3. ジャケット画像を`public/`へ追加し、`artwork`にそのファイル名を書きます。歌詞ページがある場合は`detailPath`も設定します。
4. 技術担当がZIPを**非公開R2**の`albums/2027.zip`へアップロードし、その年のコードのハッシュをCloudflare Secretに追加します。`src/data/albums.ts`はWorkerにも取り込まれるため、`npx wrangler deploy --config worker/wrangler.jsonc`でWorkerも再デプロイします。ZIPとコードをPull Requestやチャットの公開欄に貼らないでください。
5. プレビューでスマホ・PCの見た目、曲順、歌詞リンク、コード誤入力時の表示、正しいコードでのZIP取得を確認します。ZIPが揃ってから`downloadEnabled: true`にします。
6. Pull Requestで別の管理者に見てもらい、公開後にスマホでQRを再確認します。**前年までのコードや旧歌詞URLを勝手に変更しない**でください。

分からない作業は「ZIPをGitHubに入れる」で代用せず、共同管理者に相談してください。年度ごとのコードは同じ年度の全カードで共通です。誰かにコードを転送される可能性はあるため、この機能は厳密な購入者識別やDRMではありません。

本番コードを発行する技術担当は、`r2Key`を決めた後で`npm run codes:generate -- 2027`を実行します。コードの実値はGit管理外の`local-output/production-codes-2027.txt`、Workerへ登録するハッシュは`local-output/production-code-hashes.json`に保存されます。**コマンドはコードを画面に表示せず、同じ年度の再発行も拒否します。** コードは部が承認した非公開の保管先と印刷原稿へ移し、ハッシュJSONは既存年度を残したままWorker Secret`DOWNLOAD_CODE_HASHES`へ反映してください。発行ファイルを失った場合、ハッシュから元のコードは復元できません。印刷済みカードへ影響するので、勝手に再発行せず共同管理者と相談します。

### ローカルでテストカードを作る

技術担当と一緒に行ってください。初回だけ`npm ci`の後に`npm run cards:generate`を実行します。共通QR、2024・2025のテストカード、テストコード、ローカル動作用の設定が作られます。

| 出力 | 用途 |
| --- | --- |
| `public/download-qr.svg` | 毎年同じURLを指すQR（コードは入っていません） |
| `local-output/cards/` | 「TEST CARD」と大きく書かれた確認用カード |
| `local-output/test-codes.txt` | ローカルテストだけで使うコード |
| `.env.local`、`worker/.dev.vars` | 自分のPCで動かすための設定 |

`local-output/`と設定ファイルはGitに追加されません。`cards:generate`は誤ってコードを上書きしないよう2回目には停止します。本番のカードはテストカードからそのまま印刷せず、URL確定・Cloudflare設定・本番コード発行後に作り直してください。

ZIPを含むローカル総合試験の手順と本番Cloudflare設定は[`docs/CLOUDFLARE_SETUP.md`](docs/CLOUDFLARE_SETUP.md)にあります。

## 技術構成

- Next.js 15（App Router）
- React 19
- TypeScript
- [Astryx Design System](https://github.com/meta/astryx)（Meta公式、MITライセンス。ボタン・メニュー・入力欄などの部品と、作品ごとのテーマ）
- 動きはCSS（アニメーション用のライブラリは使っていません）
- Tailwind CSS v4（Astryxのテーマと連動）
- 静的エクスポート（`output: "export"`）

サイト本体は、できる限り静的なHTML・CSS・JavaScriptとして生成します。コード認証や音源配信など、秘密情報を必要とする処理はブラウザへ実装せず、作曲部専用Cloudflare AccountのWorkerと非公開R2へ分離しています。

詳しい設計方針は[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)を参照してください。

### ページの見た目を調整する方へ

サイトの見た目は「作品ごとの世界」でできています。詳しくは[`docs/DESIGN.md`](docs/DESIGN.md)を見てください。

- **色・角の丸さ**：`src/themes/<作品>/<作品>Theme.ts`（Astryxのテーマ）。直したら`npx astryx theme build src/themes/<作品>/<作品>Theme.ts`を実行します。
- **作品の場面（空と泡、星、虹）**：層の順番は`src/component/album/AlbumScene.tsx`、位置と構図は`src/app/worlds/<作品>.css`、絵は`scripts/world-scenes.py`。
- **作品ページの順番と文言**：`src/component/album/AlbumPage.tsx`。
- **全ページ共通の並べ方**：`src/app/globals.css`と`src/app/worlds/shared.css`。
- **ボタン・メニュー・入力欄など**：Astryxの部品。使い方は`npx astryx component <部品名>`で確認できます。

新しいページも`ClientWrapper`で囲み、`world`でどの作品の世界にするかを指定してください。ヘッダーの高さに合わせた先頭余白が自動で付きます。余白を作るためだけの改行は追加しないでください。歌詞本文の改行は消さずに残してください。

## ローカル開発

### 必要なもの

- Node.js 24
- npm

Node.jsの基準バージョンは[`.nvmrc`](.nvmrc)で管理しています。

### 初回セットアップ

```bash
npm ci
npm run dev
```

ブラウザで`http://localhost:3000`を開きます。

### 変更前の確認

```bash
npm run lint
npm test
npm run build
```

まとめて確認する場合は、次を実行します。

```bash
npm run check
```

Pull Requestでも同じ検証をGitHub Actionsが自動実行します。

## 主なディレクトリ

```text
src/app/        App Routerのページと共通レイアウト
src/app/worlds/ 作品ごとの場面の位置・構図と、共通の組み方のCSS
src/themes/     作品ごとのAstryxテーマ（色・角の丸さ）
src/component/  再利用するUIコンポーネント（ui/ は全ページ共通の部品）
src/data/       年度データ・作品情報・メニューの行き先
worker/         コード検証と非公開R2配信（Cloudflare Worker）
scripts/        テストカード作成、ローカル配信確認、ジャケットの軽量版と場面の絵の作成
public/         ジャケット、ロゴ、robots.txtなどの静的ファイル
docs/           構成・運用上の判断を残す文書
.github/        CI、CODEOWNERS、Pull Requestテンプレート
```

## 開発フロー

1. `main`を最新にする
2. 作業内容ごとにブランチを作る
3. ローカルで実装・確認する
4. Pull Requestを作る
5. CIと画面表示を確認する
6. レビュー後にマージする

ブランチ名の例：

```text
feat/download-page
feat/2027-album
fix/mobile-header
docs/update-operations
chore/github-pages
```

共同開発時の詳しい約束は[`CONTRIBUTING.md`](CONTRIBUTING.md)を参照してください。

## 秘密情報と大容量ファイル

次のものは、このリポジトリへcommitしません。

- 年度ごとのダウンロードコード
- Cloudflare API Token
- Turnstile Secret Key
- R2アクセスキー
- `.env`ファイル
- ZIP、WAV、FLACなどの音源データ

ブラウザから見える`NEXT_PUBLIC_*`変数にも秘密情報を入れません。音源ZIPは非公開R2へ保存し、サーバー側で認証してから配信します。テスト用コードも本番コードの代わりに使わないでください。

## デプロイ方針

静的サイト本体はGitHub Pagesで公開します。コード認証と音源配信だけを作曲部専用Cloudflare AccountのWorkerと非公開R2へ分離します。

リポジトリはPublic、Pagesの公開元は`GitHub Actions`です。`.github/workflows/deploy-pages.yml`は`main`への反映時に静的サイトを公開します。公開設定が未入力ならデプロイをスキップし、HTTPSではないWorker URLやテスト用Turnstile sitekeyも拒否します。詳細は[`docs/CLOUDFLARE_SETUP.md`](docs/CLOUDFLARE_SETUP.md)を参照してください。

ダウンロード機能も、次の役割分担を維持します。

```text
GitHub Organization  コード、Issue、Pull Request、レビュー
GitHub Pages         HTML、CSS、JavaScript、画像、歌詞ページ
Cloudflare Worker    コード検証とダウンロード認可
Cloudflare R2        非公開の音源ZIP
```

手動設定の手順は[`docs/CLOUDFLARE_SETUP.md`](docs/CLOUDFLARE_SETUP.md)に記載しています。

## 管理上の注意

- 既存URLを変更する場合は、利用中の印刷物への影響を確認してください。
- UI変更を含むPull Requestには、PCとスマートフォンの確認結果を記載してください。
- 依存関係のメジャーバージョン更新は、通常の機能追加と分けてください。
- `main`へのforce pushや、レビュー前の大規模変更を避けてください。
- 年度ごとの情報は一箇所で管理し、複数ページへ重複させない方針です。
