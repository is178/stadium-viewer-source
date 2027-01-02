// トップページの背景で流す、席から席へ飛ぶ動画（web/top/hero-*.mp4）と、その最初の絵（.webp）、座席図と印の動き（web/top/hero.json）を、サイトと同じ3Dから作る。3Dの見た目を変えたら作り直す。
//   FFMPEG=ffmpegの場所 node scripts/hero.mjs [--still]   --still は動画を作らない。ffmpeg は uv run --with imageio-ffmpeg python -c "import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())" で手に入る
// 動画2本と最初の絵、hero.json は web/top/ に収録。
import { execFile, spawn } from 'node:child_process'
import { mkdtemp, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { score, standard, worse } from './quality.mjs'
import { serve } from './serve.mjs'

// スタジアムごとに、座る席と、そこから飛んでいく席。row を書かなければ、そのブロックを開いたときの列。
const seats = { nissan: ['W13', 'S25'], mitsuzawa: ['メイン前102-122', '東サイド後109-120'], kokuritsu: ['108', '349'], saitama: ['204', '505'], todoroki: ['108', '2階J'], ajinomoto: ['下層B221', '上層N121'], machida: ['ZD', '西F'], kashiwa: ['SF89-114', 'SR77-96'], fukuari: ['ML49-104', 'NU82-157'], kashima: ['下層E', '上層K'], shimizu: ['SSS', 'P2'], toyota: ['E12', 'S24'], sanga: ['W9', 'E30'], suita: ['A10', 'C32'], sakura: ['下層98-109', '上層188-204'], kobe: ['E1-181', 'W3-171'], okayama: ['M9', 'B14'], hiroshima: ['104', '505'], fukuoka: ['M2', 'N2'], nagasaki: ['109', '333'] }
// 1つのスタジアムの時間（ミリ秒）。座って hold、go で飛び、また座り、最後の fade で次のスタジアムへ溶ける。
const TIME = { each: 4200, hold: 900, go: 2100, fade: 450 }, FPS = 30, SHAPES = { wide: { size: [1120, 700], fov: 74, pitch: 0.02 }, tall: { size: [540, 1168], fov: 46, pitch: -0.06 } }

// 動画の容量を抑えながら、飛ぶ場面でも白線が薄くならない設定にする。古い端末でも再生できるように、refs と bf はレベル 3.1 の範囲に収める。
// 会場を増やしたら、座っている場面と飛ぶ場面を quality.mjs の standard.film と比べる。どれかが基準を下回ったら、crf を 0.4 ずつ下げ、通るまで書き出し直す。
const FILM = crf => ['-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', crf.toFixed(1), '-preset', 'veryslow', '-refs', '5', '-bf', '8', '-g', '600', '-psy-rd', '0.5:0', '-aq-strength', '0.9']

const root = fileURLToPath(new URL('../', import.meta.url)), out = root + 'web/top/', still = process.argv.includes('--still'), ffmpeg = process.env.FFMPEG ?? 'ffmpeg'
const page = `<!doctype html><meta charset="utf-8"><body><script type="module">
import { stadiums } from '/web/stadiums/index.js'
import { createScene } from '/web/src/scene.js'
import { seatText } from '/web/src/words.js'
const all = ${JSON.stringify(seats)}, T = ${JSON.stringify(TIME)}, ids = Object.keys(all), clamp = k => Math.min(1, Math.max(0, k)), mix = (a, b, k) => a + (b - a) * k, ease = k => k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2
// 中心のまわりを、近い方へ回って移る。[向き, 距離]
const turn = ([ax, ay], [bx, by], k) => { const a = Math.atan2(ay, ax), b = Math.atan2(by, bx), near = b + Math.round((a - b) / 2 / Math.PI) * 2 * Math.PI; return [mix(a, near, k), mix(Math.hypot(ax, ay), Math.hypot(bx, by), k)] }
const list = await Promise.all(ids.map(async id => { const { default: s } = await stadiums[id](), row = block => block === s.first.block ? s.first.row : s.openRow(block); return { id, s, pair: all[id].map(block => ({ block, row: row(block), t: .5 })) } }))
// 整数に丸めた線の、同じ点と、まっすぐな所の途中の点を抜く。線の形は変わらない。
const thin = points => {
  const kept = []
  for (const c of points.map(p => p.map(Math.round))) {
    for (let a, b; (b = kept.at(-1)); kept.pop()) { if (b[0] === c[0] && b[1] === c[1]) continue; a = kept.at(-2); if (!a) break; const [x, y] = [b[0] - a[0], b[1] - a[1]], [u, v] = [c[0] - b[0], c[1] - b[1]]; if (x * v !== y * u || x * u + y * v < 0) break }
    kept.push(c)
  }
  return kept.join(' ')
}
window.data = { ...T, stadiums: list.map(({ id, s, pair }) => {
  const n = Math.round, [a, b] = pair.map(p => s.map.place(p)), line = code => thin(s.map.shapes.find(v => v.code === code).line)
  // 札は小さいスマホで幅 104 画素。席種の名前だけで分かる「サンライズ」は、前の「ホーム側」を省く。
  return { id, size: s.map.size.map(n), blocks: s.map.shapes.map(v => [v.tier, thin(v.line)]), seats: pair.map(p => ({ name: seatText(s, p).replace(/^ホーム側(?=サンライズ)/, ''), line: line(p.block) })), path: Array.from({ length: 25 }, (_, i) => { const [angle, far] = turn(a, b, ease(i / 24)); return [n(far * Math.cos(angle)), n(far * Math.sin(angle))] }) }
}) }
// 一度に全会場を用意すると、ブラウザが古い WebGL の描画先を破棄し、冒頭の会場が映らない。
window.start = async ({ index, still }) => {
  const first = list[index], next = list[(index + 1) % list.length]
  for (const v of still || first === next ? [first] : [first, next]) {
    v.draw = createScene(v.s, (await v.s.light()).createLight)
    await v.draw.ready?.({})
  }
}
const spare = document.createElement('canvas'), stage = document.createElement('canvas'), pen = stage.getContext('2d')
window.shot = (t, { size: [w, h], fov, pitch }, type, quality) => {
  stage.width = w; stage.height = h; pen.imageSmoothingQuality = 'high'
  // 飛んでいる間は、1コマの中の動きを4枚重ねてぶれさせる。速い動きがなめらかに見え、動画も軽くなる。
  const paint = (i, u, alpha) => { const flying = u > T.hold && u < T.hold + T.go; for (let n = 0; n < (flying ? 4 : 1); n++) one(i, u + n * 6, flying ? 1 / (n + 1) : alpha) }
  const one = (i, u, alpha) => {
    const { s, pair, draw } = list[i % list.length], [a, b] = pair.map(p => s.eye(p)), e = ease(clamp((u - T.hold) / T.go)), arc = Math.sin(Math.PI * e) ** .8, [angle, far] = turn([a.x, a.y], [b.x, b.y], e), r = far * (1 - .42 * arc)
    // 描画できなかったときに直前の絵を使い回さない。draw が描く寸法に戻す。
    spare.width = 0
    draw(spare, { x: r * Math.cos(angle), y: r * Math.sin(angle), z: mix(a.z, b.z, e) + 7 * arc }, fov, { yaw: 0, pitch }, { size: [w * 2, h * 2] })
    if (!spare.width) throw Error(s.id + ' の3Dを描けなかった')
    pen.globalAlpha = alpha; pen.drawImage(spare, 0, 0, w, h)
  }
  const i = Math.floor(t / T.each), u = t - i * T.each, next = clamp((u - T.each + T.fade) / T.fade); paint(i, u, 1); if (next) paint(i + 1, 0, next)
  return stage.toDataURL('image/' + type, quality).split(',')[1]
}
window.ready = true
</script>`
const work = await mkdtemp(join(tmpdir(), 'hero-')), server = await serve(root, { '/': page }), browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  await Promise.all(Object.entries(SHAPES).map(async ([name, shape]) => {
    const tab = await browser.newPage(); tab.on('pageerror', e => { console.error(e); process.exitCode = 1 })
    // 会場が変わるたびに撮影ページを開き直し、前の会場の WebGL とメモリを解放する。
    let current = -1
    const shot = async (t, ...args) => {
      const index = Math.floor(t / TIME.each)
      if (index !== current) {
        await tab.goto(server.origin + '/')
        await tab.waitForFunction(() => window.ready)
        await tab.evaluate(opts => window.start(opts), { index, still })
        current = index
      }
      return Buffer.from(await tab.evaluate(a => window.shot(...a), [t, ...args]), 'base64')
    }
    const first = await shot(0, shape, 'webp', 0.7)
    if (name === 'wide') await writeFile(out + 'hero.json', JSON.stringify(await tab.evaluate(() => window.data)) + '\n')
    await writeFile(`${out}hero-${name}.webp`, first); if (still) return
    const frames = join(work, name + '.mkv'), made = `${out}hero-${name}.mp4`, usual = join(work, name + '.mp4'), film = (settings, to) => promisify(execFile)(ffmpeg, ['-y', '-loglevel', 'error', '-i', frames, ...settings, '-movflags', '+faststart', to])
    const run = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', `${FPS}`, '-c:v', 'mjpeg', '-i', '-', '-c', 'copy', frames], { stdio: ['pipe', 'inherit', 'inherit'] }), closed = new Promise(done => run.on('close', done))
    const count = Math.round(TIME.each * Object.keys(seats).length / 1000 * FPS)
    try {
      for (let i = 0; i < count; i++) if (!run.stdin.write(await shot(i * 1000 / FPS, shape, 'jpeg', 0.95))) await new Promise(done => run.stdin.once('drain', done))
    } finally {
      run.stdin.end()
      await tab.close()
    }
    if (await closed) throw Error('ffmpeg が失敗した')
    let crf = Number(process.env.CRF ?? 33.7); await Promise.all([film(FILM(crf), made), film(standard.film, usual)])
    // 19コマに1コマを、書き出す前のコマと比べる。
    const [width, height] = shape.size, size = width * height * 3, some = async file => (await promisify(execFile)(ffmpeg, ['-loglevel', 'error', '-i', file, '-vf', "select='not(mod(n,19))',scale=out_range=full,format=rgb24", '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'], { encoding: 'buffer', maxBuffer: 4e9 })).stdout
    let [source, now, base] = await Promise.all([frames, made, usual].map(some)), n = source.length / size
    if (now.length !== source.length || base.length !== source.length || n !== Math.ceil(count / 19)) throw Error(`${name} のコマの数が合わない`)
    // 座っている場面と飛んでいる場面を分ける。まとめて平均すると、飛ぶ間の白線が薄くなっても、座っている場面の良さに隠れる。
    const flying = i => { const u = i * 19 * 1000 / FPS % TIME.each; return u > TIME.hold && u < TIME.hold + TIME.go }
    const average = (film, fly) => { const all = Array.from({ length: n }, (_, i) => i).filter(i => flying(i) === fly).map(i => score(source.subarray(i * size, (i + 1) * size), film.subarray(i * size, (i + 1) * size), width, height)); return Object.fromEntries(Object.keys(all[0]).map(key => [key, all.reduce((sum, one) => sum + one[key], 0) / all.length])) }
    const check = () => [false, true].flatMap(fly => worse(average(now, fly), average(base, fly)).map(text => (fly ? '飛ぶ場面の' : '座る場面の') + text))
    let found = check()
    while (found.length && crf > 32) { console.log(`${name} crf ${crf.toFixed(1)}: ${found.join('、')}`); crf -= 0.4; await film(FILM(crf), made); now = await some(made); found = check() }
    const mega = async file => ((await stat(file)).size / 1e6).toFixed(2) + ' MB'
    if (found.length) { console.error(`hero-${name}.mp4 の質が、基準より落ちた: ${found.join('、')}`); process.exitCode = 1 }
    console.log(name, 'crf', crf.toFixed(1), n, 'コマを比べた。基準', await mega(usual), '→', await mega(made))
    console.log(name, count, 'コマ')
  }))
} finally { await browser.close(); server.close(); await rm(work, { recursive: true, force: true }) }
