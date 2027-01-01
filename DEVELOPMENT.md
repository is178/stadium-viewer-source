# 「この席、どう見える？」を直す手順と、公開用のファイルを作る手順

プログラムや寸法を直したい方と、直したサイトを自分で公開したい方のための手順です。

先に、[README.md](README.md) の「自分のパソコンで動かす」で、Node.js の用意と `npm install` を済ませてください。どこに何があるかは、README.md の「中身の場所」にあります。

## サイトを手元で開く

`npm start` を実行し、ブラウザで `http://127.0.0.1:8000/web/` を開くと、直している途中のサイトを見られます。止めるには Ctrl+C を押します。

8000 番がほかのプログラムで使用中なら、`npm start -- --port=8001` のように番号（ポート）を変えられます。アドレスの 8000 も、同じ番号に変えてください。

## 形や寸法を変えたあとに、表と絵を作り直して検査する

見本の絵の作成とブラウザでの検査には、検査用のブラウザ（Chromium）が要ります。まだ入れていなければ、先に次を実行してください。

```sh
npx playwright install chromium
```

豊田（`toyota`）を変えたときは、次の順に実行します。ほかの会場では、`toyota` を、その会場の英字の名前（`data/` にあるファイルの、`.json` を除いた名前）に替えてください。

```sh
node scripts/sky.mjs toyota
node scripts/cards.mjs toyota
npm run check
npm run check-site
```

| 命令 | すること |
|---|---|
| `node scripts/sky.mjs toyota` | 日なたと屋根の表を作り直す |
| `node scripts/cards.mjs toyota` | 見本の絵を作り直す |
| `npm run check` | 席、座席図、形、表を検査する |
| `npm run check-site` | ブラウザで開いて検査する |

## 公開用のファイルを作る

`npm run build` で、公開用のファイルが `dist/` にできます。

できたサイトは、`npm start -- --dist` を実行し、ブラウザで `http://127.0.0.1:8000/` を開くと見られます。番号（ポート）を変えるときは、`npm start -- --dist --port=8001` のように書きます。

### 自分で公開するとき

リンクを共有したときに出る絵（シェア用の絵、`web/og/`）は、重いので入れていません。次の順に、絵を作ってから公開用のファイルを作ります。`https://example.com` は自分の公開先に置き換えてください。

```sh
npx playwright install chromium
npm run cards
SITE_URL=https://example.com npm run build
```

`npm run cards` は、シェア用の絵と、3Dが出るまでの見本の絵を作ります。このリポジトリに入っている次の絵も作り直して、上書きします。環境によっては、形を変えていなくても絵のファイルが少し変わり、Git で「変更あり」と出ます。

- 見本の絵（`web/still/`）
- 一覧の絵（`web/top/`）
- アイコン（`web/icon.png`）

#### 公開する前、配る前に、許諾の表示をそろえる

`dist/` には、ほかの人が作った three.js と Google GNM の許諾（使ってよいという許しと、その条件）の全文と、地図の出典が入ります。このサイトの制作者が作った部分の許諾の表示（`LICENSE`、`NOTICE`、`LICENSES/`）は入りません。

`dist/` をサイトとして公開するときも、ファイルのまま人に配るときも、許諾の表示が受け取る人に届くように、次のどちらかをしてください。

データ、画像、動画、文章を変えたときは、どちらの方法でも、変えたことをページや同封する説明に書いてください。以前の変更を知らせる表示があれば、それも残してください。例えば「アイコンの背景色を変更しました」と書きます。

**ファイルを一緒に置く方法**　`npm run build` のあとに、次を実行します。

```sh
cp -R LICENSE NOTICE LICENSES dist/
```

`npm run build` は `dist/` を作り直すので、置いたファイルは消えます。作り直すたびに、もう一度置いてください。サイトとして公開するときは、見る人が気づけるように、ページにリンクも載せ、公開したあとに開けることを確かめてください。

**ページや説明に書く方法**　受け取る人が読む所に、次の2つを書きます。

- プログラムについて、PolyForm Noncommercial License 1.0.0 の全文かそのアドレスと、[NOTICE](NOTICE) にある「Required Notice:」で始まる行
- データ、画像、動画、文章について、制作者（「この席、どう見える？」制作者）と、許諾の名前（CC BY-NC 4.0）と、その全文かアドレス

2つの許諾のアドレスは [LICENSE](LICENSE) にあります。

Google GNM から変換した部分が入った `web/src/detail/portrait.js` を変えて公開したり配ったりするときは、変えたことを、そのファイルに書く必要があります。`/*!` で始めて `*/` で終わる形で書くと、`dist/` のファイルにも残ります。`//` で始まる説明は、`dist/` を作るときに消えます。

## トップページの背景の動画を作り直す

`node scripts/hero.mjs` は、このリポジトリに入っている `web/top/` の動画2本、最初の絵、`hero.json` を上書きします。

Chromium と、動画を作る道具の ffmpeg が要ります。ffmpeg がない場合は、uv（Python の道具を用意するソフト）を使って次のように用意できます。

```sh
export FFMPEG="$(uv run --with imageio-ffmpeg python -c 'import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())')"
node scripts/hero.mjs
```

## 入れていない物

人物の元の形と、上空の絵を作る道具は入れていません。この2つは、ここにあるファイルだけでは作り直せません。
