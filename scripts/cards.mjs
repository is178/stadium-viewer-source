import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { stadiums } from '../web/stadiums/index.js'
import { dropped, standard } from './quality.mjs'
import { serve } from './serve.mjs'

// 公開先へ1回に送れる量には上限があり（scripts/build-site.mjs の LIMIT）、ブロックの数だけある、この2種類の絵がいちばん場所をとる。ブラウザからは劣化なしで受け取り、sharp で書き出す。同じ質なら、ブラウザの書き出しより小さい。
// 書き出し方を変えると、7枚に1枚（2種類が交互に来るので、奇数にする）を劣化なしの元絵と比べ、基準（quality.mjs の standard）より質が落ちていれば、落ちて終わる。2026-12-26 に JPEG 7通り、WebP 17通りを試し、これより小さくて質の落ちない書き出し方は無かった。
const STILL = { size: 480, write: image => image.webp({ quality: 55, effort: 6 }) }
// シェアの絵は 1200×630 で描き、この幅に縮める。WebP なら同じ質で3割以上小さいが、LINE のカードに出るかを確かめていないので、JPEG にする。
// mozjpeg の trellis は使わない。大きさは2割減るが、国立の上の階から見たトラックの白線のような、細い線が薄くなる。
const SHARE = { width: 720, write: image => image.jpeg({ quality: 55, progressive: true, optimiseScans: true }) }
// トップページの一覧の絵。最初に開く席の見本を、上下を切って縮める。スマホでは 104×60、PCでは横 200〜270 の大きさで出る。git に入れる。
const GATE = { size: [400, 230], write: image => image.webp({ quality: 62, effort: 6 }) }
const root = fileURLToPath(new URL('../', import.meta.url)), args = process.argv.slice(2), jobs = []
const blocksOnly = args.includes('--blocks-only'), names = args.filter(arg => arg !== '--blocks-only')
for (const [id, load] of Object.entries(stadiums)) {
  const { default: s } = await load(), { block, row } = s.cover ?? s.first
  if (!blocksOnly) jobs.push({ id, name: 'top', block, row })
  // still は、そのブロックを開いたときの席から、最初の画角（横 69 度）で描いた真四角の絵。画面では、眺めの枠に合わせて上下を切って使うので、3Dと同じ所に同じ物が写る。
  for (const b of s.blocks) {
    const still = !blocksOnly && { id, seat: { block: b.code, row: b.code === s.first.block ? s.first.row : s.openRow(b.code), t: 0.5 }, fov: 69, pitch: 0, size: [STILL.size, STILL.size] }
    jobs.push({ id, name: b.slug, block: b.code, still, gate: b.code === s.first.block })
  }
}
const chosen = jobs.filter(({ id, name }) => !names.length || names.includes(id) || names.includes(id + '/' + name))
const top = !blocksOnly && (!names.length || names.includes('top'))
if (!chosen.length && !top) throw Error('そのスタジアムかブロックは無い: ' + names.join(' '))
const page = `<!doctype html><html lang="ja"><meta charset="utf-8"><link rel="stylesheet" href="/web/style.css"><body><script type="module">
import { stadiums } from '/web/stadiums/index.js'
import { createScene } from '/web/src/scene.js'
import { blockView, card } from '/web/src/share.js'
const scenes = {}
const open = async id => scenes[id] ??= await (async () => { const { default: stadium } = await stadiums[id](), draw = createScene(stadium, (await stadium.light()).createLight); await draw.ready?.({}); return { stadium, draw } })()
window.view = async ({ id, seat, fov, pitch, size: [width, height] }) => {
  const { stadium, draw } = await open(id), big = document.createElement('canvas'), out = Object.assign(document.createElement('canvas'), { width, height }), pen = out.getContext('2d', { alpha: false })
  draw(big, stadium.eye(seat), fov, { yaw: 0, pitch }, { size: [width * 2, height * 2] })
  // 3Dの絵は、遠い客席などがわずかに透けている。画面と同じ色（#opening の背景）の上に重ねる。透けを残すと、見た目は同じで、絵が3割重くなる。
  pen.fillStyle = '#b9cfe0'; pen.fillRect(0, 0, width, height)
  pen.imageSmoothingQuality = 'high'; pen.drawImage(big, 0, 0, width, height)
  return out.toDataURL()
}
window.make = async ({ id, name, block, row }) => {
  const { stadium, draw } = await open(id)
  const view = name === 'top' ? { eye: stadium.eye({ block, row, t: 0.5 }), fov: 69, aim: { yaw: 0, pitch: 0 } } : blockView(stadium, block)
  const big = card({ stadium, draw, ...view }), out = Object.assign(document.createElement('canvas'), { width: ${SHARE.width}, height: ${SHARE.width * 0.525} }), pen = out.getContext('2d', { alpha: false })
  pen.imageSmoothingQuality = 'high'; pen.drawImage(big, 0, 0, out.width, out.height)
  return out.toDataURL()
}
</script>`
const server = await serve(root, { '/': page })
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] })
try {
  const tab = await browser.newPage()
  tab.on('pageerror', error => { console.error(error); process.exitCode = 1 })
  tab.on('console', m => { if (m.type() === 'error') { console.error(m.text().slice(0, 1500)); process.exitCode = 1 } })
  await tab.goto(server.origin + '/')
  await tab.waitForFunction(() => window.make, null, { timeout: 60000 })
  let bytes = 0, stills = 0, packed = 0; const poor = []
  const save = async (name, image) => { const file = join(root, 'web', name); bytes += image.length; await mkdir(dirname(file), { recursive: true }); await writeFile(file, image) }
  const pack = async (url, { write }, name, usual) => {
    const png = Buffer.from(url.split(',')[1], 'base64'), made = await write(sharp(png).removeAlpha()).toBuffer()
    if (packed++ % 7 === 0) { const found = await dropped(png, made, usual); if (found.length) poor.push(`${name}（${found.join('、')}）`) }
    return made
  }
  for (const job of chosen) {
    await save(`og/${job.id}/${job.name}.jpg`, await pack(await tab.evaluate(job => window.make(job), job), SHARE, `og/${job.id}/${job.name}`, standard.share))
    if (job.still) {
      const url = await tab.evaluate(view => window.view(view), job.still); stills++
      await save(`still/${job.id}/${job.name}.webp`, await pack(url, STILL, `still/${job.id}/${job.name}`, standard.still))
      if (job.gate) await save(`top/${job.id}.webp`, await GATE.write(sharp(Buffer.from(url.split(',')[1], 'base64')).removeAlpha().resize(...GATE.size)).toBuffer())
    }
  }
  if (top) {
    // トップページのシェアの絵は、トップページそのものを 1200×630 で撮る。背景の動画は、いつまでも読み続けて待ちが終わらないことがあるので、動きを減らす設定で、最初の絵のまま撮る。一覧の絵（web/top/<id>.webp）ができてから撮る。
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
    await page.goto(server.origin + '/web/index.html'); await page.waitForLoadState('networkidle')
    await page.addStyleTag({ content: `:root{--hero:224px!important}nav{grid-template-columns:repeat(${Math.ceil(Object.keys(stadiums).length / 2)},1fr)!important}` })   // 絵の高さを詰め、一覧を2段にして、名前が下で切れないようにする
    // 会場が増えて段が増えると、下の段の名前が、途中で切れるか、絵の外に出る。そのときは、--hero を詰めるか、列の数を見直す。
    const cut = await page.evaluate(() => [...document.querySelectorAll('nav b')].filter(b => b.getBoundingClientRect().bottom > innerHeight).map(b => b.textContent)); if (cut.length) throw Error('トップページのシェアの絵で、名前が下に入りきらない: ' + cut)
    await save('og/top.jpg', await page.screenshot({ type: 'jpeg', quality: 82 })); await page.close()
  }
  if (!blocksOnly) {
    const icon = await browser.newPage({ viewport: { width: 180, height: 180 } })
    await icon.setContent(`<body style="margin:0">${(await readFile(join(root, 'web/icon.svg'), 'utf8')).replace('rx="9"', 'rx="0"').replace('<svg ', '<svg width="180" height="180" style="display:block" ')}`)
    await icon.screenshot({ path: join(root, 'web/icon.png') })
  }
  if (poor.length) { console.error(`元絵と比べて、基準より質が落ちた絵が ${poor.length} 枚ある。書き出し方を戻す: ${poor.slice(0, 5).join(' ')}`); process.exitCode = 1 }
  console.log(chosen.length + stills + (top && 1) + '枚', Math.round(bytes / 1024) + ' KB')
} finally { await browser.close(); server.close() }
