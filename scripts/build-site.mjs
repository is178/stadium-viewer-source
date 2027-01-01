import { rmSync } from 'node:fs'
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { basename, join, relative } from 'node:path'
import { build, transform } from 'esbuild'
import { bare, checkPublicText } from './bare.mjs'
import { bakeDimensions, stadiumFields, packStadium } from './pack-stadium.mjs'
import { packRendering, viewerOrigin, viewerRoutes, bindViewer, checkModelData, checkResources } from './pack-rendering.mjs'
import { weigh } from './weigh.mjs'
import { counter as analytics, optOutKey } from './analytics.mjs'
import { stadiums } from '../web/stadiums/index.js'
import { findRows, rowsOf } from '../web/src/steps.js'
import { areaWord, description, groups, heading, long, nameTag, shared, site, title, topDescription, topTitle } from '../web/src/words.js'

const root = fileURLToPath(new URL('../', import.meta.url))
await mkdir(join(root, '.work'), { recursive: true })
const work = await mkdtemp(join(root, '.work', 'build-')), out = join(work, 'dist')
process.on('exit', () => rmSync(work, { recursive: true, force: true }))
const origin = process.env.SITE_URL
if (!origin) console.warn('公開先のアドレスが分からないので、シェアの絵と正式なアドレスを / から書き、sitemap.xml を作らない。公開するときは、先に node scripts/cards.mjs で絵を作り、SITE_URL を指定してビルドする。')
// 公開先ごとの運用の設定（別名、シェアの絵の置き場所、アクセス解析）。無ければ、解析を入れず、シェアの絵も同じ所から配る。
const host = JSON.parse(await readFile(join(root, 'scripts/operate.json'), 'utf8').catch(() => '{}'))[origin] ?? {}
// シェアの絵だけは、別のプロジェクトから配る。公開先へ1回に送れる量（LIMIT）に、全部は入らないため。SITE_URL があるときだけ分け、dist-og/ に置く。
const cards = join(work, 'dist-og'), shares = origin && (process.env.SHARE_URL ?? host.shares)
const absolute = path => origin ? new URL(path, origin).href : path
const allowed = /^(index\.html|icon\.(svg|png)|files\/([A-Z0-9]{8}\.(js|css)|people-[0-9a-f]{8}\.bin|(three|GNM)-LICENSE\.txt)|[a-z]+\/([a-z0-9-]+\/)?index\.html|og\/([a-z]+\/)?[a-z0-9-]+\.jpg|still\/[a-z]+\/[a-z0-9-]+\.webp|sky\/[a-z]+\.json|top\/([a-z]+\.webp|hero-(wide|tall)\.(webp|mp4)|hero\.json)|fly\/([a-z]+(-pitch)?\.webp|credits\.txt)|robots\.txt|google[0-9a-f]+\.html|sitemap\.xml|vercel\.json)$/
const read = file => readFile(join(out, file), 'utf8')
const LIMIT = 100e6
// JPEG の絵の、幅と高さ。無い絵は、最後にまとめて知らせる（missing）。
async function sizeOf(file) { const data = await readFile(join(out, file)).catch(() => null); if (!data) return [1200, 630]; for (let at = 2; ; at += 2 + data.readUInt16BE(at + 2)) if (data[at + 1] >= 0xc0 && data[at + 1] <= 0xc2) return [data.readUInt16BE(at + 7), data.readUInt16BE(at + 5)] }
// 1つだけあるはずの字を置き換える。
const swapper = (file, text) => Object.assign((from, to) => { if (text.split(from).length !== 2) throw Error(`${file} に「${from}」が1つだけある前提が崩れた`); text = text.replace(from, () => to) }, { done: () => text })

await mkdir(out)
await cp(join(root, 'web'), out, { recursive: true, filter: from => !/^(preview\.\w+|[A-Z]+\.md|\..+|stadium\.html)$/.test(basename(from)) })

// 寸法のデータは、画面が使う値だけにする（出典・注記・確かめ用の席は、公開しない）。
// 席・座席図・席種の、全部の答え。データを減らした後も、同じになるはず。
const answers = s => JSON.stringify([s.name, s.blocks, s.areas, s.first, s.cover, s.map.size, s.map.shapes, s.map.labels, s.blocks.map(({ code }) => [s.openRow(code), s.beside(code, 1), s.rows(code, 0.5).map(row => [s.width(code, row), ...[0, 0.5, 1].map(t => s.eye({ block: code, row, t }))])])])
const list = [], renderData = new Map()
for (const [id, load] of Object.entries(stadiums)) {
  const dir = join('stadiums', id), stadium = (await load()).default; let count = 0
  for (const name of await readdir(join(out, dir))) {
    const file = join(dir, name), text = await read(file), found = text.match(/'(?:\.\.\/)+(data\/[\w-]+\.json)' with \{ type: 'json' \}/)
    if (!found) continue
    await writeFile(join(out, file), text.replace(found[0], () => "'./data.js'"))
    const fileData = join(out, dir, 'data.js'), data = bare(JSON.parse(await readFile(join(root, found[1]), 'utf8')))
    renderData.set(fileData, data)
    await writeFile(fileData, 'export default ' + JSON.stringify(data) + '\n'); count++
  }
  if (count !== 1) throw Error(`${id} は、寸法のデータを1か所だけで読むはずなのに、${count} か所ある`)
  // 日ざしの表を開くたびに全ブロックの41か所で席を探すと、スマホで降下が止まる。列の一覧は配布時に求めておく。
  const index = join(dir, 'index.js'), swap = swapper(index, await read(index))
  const rows = Object.fromEntries(stadium.blocks.map(({ code }) => [code, rowsOf(stadium, code)]))
  swap('export default {', `export default {\n  rowsByBlock: ${JSON.stringify(rows)},`)
  await writeFile(join(out, index), swap.done())
  const built = (await import(join(out, index))).default
  if (answers(built) !== answers(stadium)) throw Error(id + ' は、寸法のデータを減らしたら、席か座席図が変わった')
  if (built.blocks.some(({ code }) => String(rowsOf(built, code)) !== String(findRows(built, code)))) throw Error(id + ' は、配布用にまとめた列が元と違う')
  list.push(stadium)
}

// プログラムは、作るときの書き込みを消し、短くして、少ないファイル（files/）にまとめる。読み解いて持って行くのに手間がかかり、通信の回数も減る。
// 名前は中身から決まるので、見る人の端末に長く残しておける（中身が変われば、名前も変わる）。
const people = await readFile(join(out, 'assets/figures.bin')), crowd = `people-${createHash('sha256').update(people).digest('hex').slice(0, 8)}.bin`
checkModelData(people)
const fields = stadiumFields(out, renderData)
const guard = origin ? 'if (!(' + viewerOrigin(origin, host.aliases) + ')) throw Error("配信元が違います")' : ''
const prepared = packRendering(out)
for (const [path, data] of renderData) prepared.set(path, packStadium(bakeDimensions(prepared, path, data, fields.shared), fields.aliases, guard))
const quiet = { name: 'quiet', setup: it => it.onLoad({ filter: /\/(src|stadiums)\/.*\.js$/ }, async ({ path }) => {
  // 1回目で JavaScript の書き込みが消え、残った // は、描く式（GLSL）の中の書き込みか、https:// だけになる。書き込みのすぐ後に ${…} で式を差し込む行があるので、そこで止める。
  const source = prepared.get(path) ?? await readFile(path, 'utf8')
  const properties = !renderData.has(path) && path.startsWith(join(out, 'stadiums') + '/') ? fields.options : {}
  const { code } = await transform(path.endsWith('/src/app.js') ? bindViewer(source, origin, host.aliases) : source, { minify: true, charset: 'utf8', ...properties }), text = code.replace(/(?<![:\\])\/\/(?:[^\n`$]|\$(?!\{))*/g, '')
  if (!path.endsWith('/detail/figures.js')) return { contents: text }
  const swap = swapper(path, text); swap('"../../assets/figures.bin"', `"./${crowd}"`); return { contents: swap.done() }
}) }
const { outputs } = (await build({
  absWorkingDir: out, entryPoints: ['src/app.js', 'style.css'], outdir: 'files', entryNames: '[hash]', chunkNames: '[hash]', plugins: [quiet], metafile: true,
  bundle: true, splitting: true, format: 'esm', sourcemap: false, minify: true, charset: 'utf8', legalComments: 'inline', target: ['chrome93', 'edge93', 'firefox92', 'safari15.4'],
  banner: { js: `/*! ${site} 第三者の著作物は各ライセンスに従います。three-LICENSE.txt / GNM-LICENSE.txt */` }
})).metafile
const made = file => Object.keys(outputs).find(name => outputs[name].entryPoint === file) ?? (() => { throw Error(file + ' から作ったファイルが無い') })()
// 最後の名前短縮・寸法の埋め込みを経た配布用モジュールを、そのまま読み直す。
// 全ブロックの各列を両端と途中の5点で比べ、連続位置と座席図の両方を確かめる。
const previousLocation = globalThis.location
try {
  globalThis.location = new URL(origin || 'http://localhost')
  let positions = 0
  for (const [id, load] of Object.entries(stadiums)) {
    const ref = (await load()).default, next = (await import(join(out, made('stadiums/' + id + '/index.js')))).default
    if (answers(ref) !== answers(next)) throw Error(id + ' は、配布用の変換で、席か座席図が変わった')
    const readSeat = (s, seat) => JSON.stringify([s.eye(seat), s.map.place(seat), s.seatNumber?.(seat)])
    for (const { code: block } of ref.blocks) {
      const rows = rowsOf(ref, block)
      if (String(rows) !== String(rowsOf(next, block)) || ref.beside(block, -1) !== next.beside(block, -1)) throw Error(id + ' ' + block + ' は、列か隣のブロックが変わった')
      for (const row of rows) for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const seat = { block, row, t }
        if (readSeat(ref, seat) !== readSeat(next, seat)) throw Error(id + ' ' + block + ' ' + row + ' ' + t + ' は、視点・地図上の位置・席番号が変わった')
        positions++
      }
    }
  }
  console.log('配布版の視点・地図上の位置・席番号が元と一致', positions, '地点')
} finally {
  if (previousLocation === undefined) delete globalThis.location
  else globalThis.location = previousLocation
}


await writeFile(join(out, 'files', crowd), people)
await rename(join(out, 'vendor/LICENSE'), join(out, 'files/three-LICENSE.txt'))
await rename(join(out, 'vendor/GNM-LICENSE.txt'), join(out, 'files/GNM-LICENSE.txt'))
for (const name of ['src', 'stadiums', 'vendor', 'assets', 'style.css']) await rm(join(out, name), { recursive: true })

// 最初の表示で使うプログラムを、先にまとめて読ませる。順に読み込むと、遅い回線では、その分だけ待ちが増える。
function needed(files) {
  const seen = new Set(), visit = name => { if (seen.has(name)) return; seen.add(name); for (const { path, kind } of outputs[name].imports) if (kind === 'import-statement') visit(path) }
  files.map(made).forEach(visit)
  return [...seen]
}

// ページ。直接書いてあるプログラムは、書き込みを消して短くする。そのプログラムだけを動かしてよいと、下の守りの設定に、中身から決まる印（sha256）で書く。
const permits = [], inlineScript = async source => {
  const { code } = await transform(source, { minify: true, charset: 'utf8', target: 'es2020' }), script = code.trim()
  permits.push(`'sha256-${createHash('sha256').update(script).digest('base64')}'`)
  return script
}
// 公開先のアクセス解析。入れるのは、上の運用の設定で決めた公開先だけ。
// 全ページで同じ1つのファイルにして、ページを軽くする。
let counter = ''
if (host.analytics) {
  const { code } = await transform(analytics, { minify: true, charset: 'utf8', target: 'es2020' })
  counter = `files/${createHash('sha256').update(code).digest('hex').slice(0, 8).toUpperCase()}.js`
  await writeFile(join(out, counter), code)
}
const counterTag = up => counter && `  <script async fetchpriority="low" src="${up}${counter}"></script>\n`
async function tidy(file) {
  const text = await readFile(join(root, 'web', file), 'utf8'), [, inline] = text.match(/<script>([^]*?)<\/script>/), script = await inlineScript(inline)
  return text.replace(inline, () => script)
}
const html = await tidy('stadium.html'), entrance = await tidy('index.html'), safe = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const pathOf = (stadium, block) => `/${stadium.id}/${block ? block.slug + '/' : ''}`
const metas = ({ name, about, path, image, size: [wide, high], alt }) => `<title>${name}</title>
  <meta name="description" content="${about}">
  <link rel="canonical" href="${absolute(path)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${safe(site)}">
  <meta property="og:title" content="${name}">
  <meta property="og:description" content="${about}">
  <meta property="og:url" content="${absolute(path)}">
  <meta property="og:image" content="${shares ? new URL(image, shares).href : absolute(image)}">
  <meta property="og:image:width" content="${wide}">
  <meta property="og:image:height" content="${high}">
  <meta property="og:image:alt" content="${alt}">
  <meta name="twitter:card" content="summary_large_image">`
// 座席図の場所に書いておく、説明と一覧。プログラムを動かさない相手（AI の収集など）が読む。画面では、座席図に置き換わる。
function plain(stadium, block, up) {
  // 1ページに全ブロックのリンクを置く。英数字とハイフンだけの短縮名なら、引用符を省ける。
  const here = block ? '../' : '', items = (list, text) => `<ul>${list.map(([name, of]) => `<li>${safe(name)} ${of.map(text).join('、')}</li>`).join('')}</ul>`
  return `<p>${safe(description(stadium, block))}</p>`
    + `<p>サイト名は「${safe(site)}」です。<br><a href="${up}">スタジアム一覧</a>${block ? ` <a href="../">${safe(stadium.name)}</a>` : ''}</p>`
    + `<h2>ブロック</h2>${items(groups(stadium), b => `<a href=${here}${b.slug}/>${safe(b.label ?? b.code)}</a>`)}`
    + (block ? '' : `<h2>${areaWord(stadium)}の目安</h2>${items(stadium.areas.map(a => [a.name, a.blocks]), code => safe(stadium.blocks.find(b => b.code === code).name))}`)
}
async function page(stadium, block, up) {
  const swap = swapper('stadium.html', html), image = `/og/${stadium.id}/${block ? block.slug : 'top'}.jpg`, lines = heading(stadium, block).map(safe), opened = block ?? stadium.blocks.find(b => b.code === stadium.first.block)
  swap('<html lang="ja">', `<html lang="ja" data-home="${up}" data-stadium="${stadium.id}"${block ? ` data-block="${safe(block.code)}"` : ''}>`)
  swap(html.match(/<title>.*<\/title>/)[0], metas({ name: safe(title(stadium, block)), about: safe(description(stadium, block)), path: pathOf(stadium, block), image, size: await sizeOf(image), alt: lines.join(' ') }))
  if (long(stadium)) swap('<h1>', '<h1 class="long">')
  swap('<span></span><select', `<span>${nameTag(stadium)}</span><select`); swap('<span></span></h1>', `<span>${lines[1]}</span></h1>`)
  for (const file of ['icon.svg', 'icon.png']) swap(`="./${file}"`, `="/${file}"`)
  for (const file of ['style.css', 'src/app.js']) swap(`="./${file}"`, `="${up}${made(file)}"`)
  swap('<img alt="" decoding="sync">', `<img src="${up}still/${stadium.id}/${opened.slug}.webp" alt="${safe(shared(stadium, opened.name))}" decoding="sync" fetchpriority="high">`)
  swap('<div class="map"></div>', `<div class="map">${plain(stadium, block, up)}</div>`)
  // 席を選ぶ所までを先に、3Dはそのあとに読ませる。
  const now = needed(['src/app.js', `stadiums/${stadium.id}/index.js`]), later = needed(['src/scene.js', 'src/detail/figures.js', `stadiums/${stadium.id}/detail.js`]).filter(file => !now.includes(file))
  swap('</head>', [...now.map(file => `  <link rel="modulepreload" href="${up}${file}">\n`), ...later.map(file => `  <link rel="modulepreload" href="${up}${file}" fetchpriority="low">\n`), counterTag(up)].join('') + '</head>')
  return swap.done().replace(/^ +(?=<)/gm, '')
}
// トップページ。手元の web/index.html に、題と説明文、公開版のアドレスを入れる。
async function top() {
  const text = entrance, swap = swapper('index.html', text), css = text.match(/<style>([^]*)<\/style>/)[1]
  swap(css, (await transform(css, { loader: 'css', minify: true, charset: 'utf8' })).code.trim())
  swap(text.match(/<title>.*<\/title>/)[0], metas({ name: safe(topTitle), about: safe(topDescription(list)), path: '/', image: '/og/top.jpg', size: await sizeOf('/og/top.jpg'), alt: safe(list[0].name + 'の客席からの眺めと、スタジアムの一覧。' + list.map(s => s.name).join('、')) }))
  if (!text.replaceAll('<wbr>', '').includes(`<h1>${safe(site)}<small>`)) throw Error('index.html の見出しが、サイトの名前（web/src/words.js の site）と違う')
  // 検索結果で題の上に出る、サイトの名前。Google は、トップページのこの書き方を一番に見る。
  if (origin) swap('</head>', `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: site, alternateName: site.replace(/[、？]/g, ''), url: absolute('/') })}</script>\n</head>`)
  // 名前の中の、字を小さくする印と折る所の印は、読み飛ばして比べる。
  for (const { id, name } of list) {
    const link = `href="./stadium.html?stadium=${id}"><img src="./top/${id}.webp" alt="" width="400" height="230" loading="lazy" fetchpriority="low"><b>`, label = text.split(link)[1]?.split('</b>')[0].replace(/<[^>]*>/g, '')
    if (label !== safe(name)) throw Error(`index.html の札の名前が、${name} と違う: ${label}`)
    swap(link, link.replace(`stadium.html?stadium=${id}`, id + '/'))
  }
  if (counter) swap('</head>', counterTag('./') + '</head>')
  swap('<html lang="ja">', `<html lang="ja" data-next="${needed(['src/app.js', 'src/scene.js', 'src/flight.js']).join(' ')}">`)
  if (swap.done().includes('stadium.html')) throw Error('index.html に、一覧に無いスタジアムがある')
  return swap.done().replace(/^ +(?=<)/gm, '')
}
const pages = ['/']
await writeFile(join(out, 'index.html'), await top())
for (const stadium of list) for (const block of [null, ...stadium.blocks]) {
  const path = pathOf(stadium, block); pages.push(path)
  await mkdir(join(out, path), { recursive: true }); await writeFile(join(out, path, 'index.html'), await page(stadium, block, block ? '../../' : '../'))
}
// 設定用のページは計測せず、サイトマップにも載せない。
if (counter) {
  const settings = await inlineScript(`
    const key = '${optOutKey}', off = document.body.dataset.analytics === 'off'
    try { localStorage.getItem(key) } catch { document.querySelector('p').textContent = 'このブラウザは設定を読み書きできないので、アクセス解析をしません。' }
    try {
      if (off) localStorage.setItem(key, '1')
      else localStorage.removeItem(key)
      if (localStorage.getItem(key) === (off ? '1' : null)) {
        document.querySelector('p').textContent = off
          ? 'このブラウザからのアクセスを解析対象から除外しました。'
          : 'このブラウザのアクセス解析の除外設定を解除しました。'
      }
    } catch {}
  `)
  for (const mode of ['off', 'on']) {
    const dir = join(out, 'analytics', mode)
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'index.html'), `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex">
  <title>アクセス解析の設定 | ${safe(site)}</title>
  <style>body{margin:10vh auto;padding:0 24px;max-width:32em;color:#071a42;font:16px/1.7 system-ui,sans-serif}h1{font-size:1.4em}</style>
</head>
<body data-analytics="${mode}">
  <main>
    <h1>アクセス解析の設定</h1>
    <p role="status">設定を保存できませんでした。ブラウザで JavaScript とサイトデータの保存を許可して、もう一度開いてください。</p>
    <a href="/">トップへ戻る</a>
  </main>
  <script>${settings}</script>
</body>
</html>
`)
  }
}
// 本体は検索・共有を通し、学習用の取得を断る。カードの配信先は従来のまま。
// Google-Extended は一部の回答への参照も兼ねる。通常の Googlebot の設定とは別。
const training = ['GPTBot', 'ClaudeBot', 'CCBot', 'Google-Extended', 'Applebot-Extended', 'meta-externalagent', 'Bytespider']
const rules = `User-agent: *\nAllow: /\n\n${training.map(name => `User-agent: ${name}\n`).join('')}Disallow: /\n`
await writeFile(join(out, 'robots.txt'), rules + (origin ? `\nSitemap: ${absolute('/sitemap.xml')}\n` : ''))
if (origin) await writeFile(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(p => `<url><loc>${absolute(p)}</loc></url>`).join('\n')}\n</urlset>\n`)

// 公開先の設定。自分のサイトのプログラムだけを動かし、よそへは通信しない。ほかのサイトの枠に入れたり、プログラムや眺めを直接読み込んだりするのも断る。シェアの絵（og/）は、ブログのカードなどが直接読むので、断らない。
const every = '/(.*)', header = (source, headers) => ({ source, headers: Object.entries(headers).map(([key, value]) => ({ key, value })) }), own = { 'Cross-Origin-Resource-Policy': 'same-origin' }
const routes = origin ? viewerRoutes(outputs) : { redirects: [], headers: [] }
await writeFile(join(out, 'vercel.json'), JSON.stringify({
  $schema: 'https://openapi.vercel.sh/vercel.json', framework: null, installCommand: '', buildCommand: '', outputDirectory: '.', trailingSlash: true,
  // カードを同じサイトで配るときも、3D 用の配信条件を維持する。
  redirects: shares ? [...routes.redirects, { source: '/og/:path*', destination: shares + '/og/:path*', permanent: false }] : routes.redirects,
  headers: [
    header(every, {
      'Content-Security-Policy': `default-src 'none'; script-src 'self' ${permits.join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; media-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()', ...origin && { 'Access-Control-Allow-Origin': new URL(origin).origin }
    }),
    header('/files/(.*)', { ...own, 'Cache-Control': 'public, max-age=31536000, immutable' }),
    ...routes.headers,
    ...['top', 'fly', 'still'].map(dir => header(`/${dir}/(.*)`, { ...own, 'Cache-Control': 'public, max-age=86400' })),
    header('/sky/(.*)', own),   // 日ざしの表は、席の形と組で使う。古い表が端末に残らないように、毎回、変わっていないかを聞かせる
    header('/og/(.*)', { 'Cache-Control': 'public, max-age=86400' })
  ]
}, null, 2) + '\n')

const entries = await readdir(out, { recursive: true, withFileTypes: true })
if (entries.some(entry => entry.isSymbolicLink())) throw Error('公開ファイルにシンボリックリンクが含まれている')
const files = entries.filter(entry => entry.isFile()).map(entry => relative(out, join(entry.parentPath, entry.name))).sort()
const unexpected = files.filter(file => !allowed.test(file))
checkResources(files)
if (unexpected.length) throw Error('公開しないはずのファイルが入っている: ' + unexpected.join(', '))
for (const file of files.filter(file => /\.(html|css|js|txt|xml|json|svg)$/.test(file))) {
  const text = await read(file)
  checkPublicText(file, text)
  if (file.endsWith('.js')) checkResources([file], text)
  if (/\.\.\/\.\.\/\.\.\/|with \{ ?type: ?['"]json/.test(text)) throw Error(file + ' が、公開しない場所を指している')
  // 作るときの書き込みは、かなが入っている。画面の字は、書き込みの印（// と /*）の後には来ない。
  const note = text.replace(/\/\*![^]*?\*\//g, '').match(/(?:(?<![:\\])\/\/|\/\*|<!--)[^\n`"]*[ぁ-んァ-ヶ][^\n]{0,40}/); if (note) throw Error(`${file} に、作るときの書き込みが残っている: ${note[0].slice(0, 80)}`)
}
const missing = ['og/top.jpg', 'top/hero.json', ...['wide', 'tall'].flatMap(name => [`top/hero-${name}.webp`, `top/hero-${name}.mp4`]), 'fly/credits.txt', 'fly/cloud.webp', ...[...(await readFile(join(root, 'web/src/flight.js'), 'utf8')).matchAll(/^  (\w+): \[\d+, [\d.]+, [\d.]+\]/gm)].map(([, name]) => `fly/${name}.webp`), ...list.flatMap(s => [`sky/${s.id}.json`, `fly/${s.id}.webp`, `fly/${s.id}-pitch.webp`, `top/${s.id}.webp`, `og/${s.id}/top.jpg`, ...s.blocks.flatMap(b => [`og/${s.id}/${b.slug}.jpg`, `still/${s.id}/${b.slug}.webp`])])].filter(file => !files.includes(file))
// シェアの絵は重いので、公開先を決めないビルド（手元の確かめ）では、無くても作れる。
const cardless = origin ? [] : missing.filter(file => file.startsWith('og/'))
if (cardless.length) console.warn(`シェアの絵が ${cardless.length} 枚無い。公開するときは、先に node scripts/cards.mjs で作る`)
if (missing.length > cardless.length) throw Error(`絵か表が ${missing.length} 個無い: ${missing.slice(0, 5).join(', ')}。sky は scripts/sky.mjs で、top・og・still は node scripts/cards.mjs で、top/hero は scripts/hero.mjs で、fly は tools/earth/ で作る`)
if (shares) {
  await mkdir(cards); await rename(join(out, 'og'), join(cards, 'og'))
  await writeFile(join(cards, 'vercel.json'), JSON.stringify({
    $schema: 'https://openapi.vercel.sh/vercel.json', framework: null, installCommand: '', buildCommand: '', outputDirectory: '.',
    headers: [header(every, { 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'", 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=86400' })]
  }, null, 2) + '\n')
}
const heavy = await weigh(out, origin ? LIMIT : Infinity, shares ? cards : out, cardless.length > 0)
if (heavy.length) throw Error('重すぎる物がある: ' + heavy.join('、'))
for (const dir of [cards, out]) {
  const target = join(root, basename(dir))
  await rm(target, { recursive: true, force: true })
  if (dir === out || shares) await rename(dir, target)
}
console.log('Built', files.length, 'files,', pages.length, 'pages in', join(root, 'dist'), origin ?? '', shares ? '。シェアの絵は dist-og に分けた（' + shares + '）' : '')
