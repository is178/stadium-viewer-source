// 座席から見た作り込み版を、公開時と同じカメラで撮る。node scripts/detail-views.mjs --help
import { createHash } from 'node:crypto'
import { lstat, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isDeepStrictEqual, parseArgs } from 'node:util'
import { stadiums } from '../web/stadiums/index.js'
import { seatIn } from '../web/src/steps.js'
import { serve } from './serve.mjs'
import { stage } from './stage.mjs'

const root = fileURLToPath(new URL('../', import.meta.url)), local = join(root, '.work')
const help = `node scripts/detail-views.mjs shoot .work/場所/変更前 [会場id …] [--shots=day,roof] [--from=元のプロジェクト]
node scripts/detail-views.mjs compare .work/場所/変更前 .work/場所/変更後 .work/場所/比較 [--finish=対象id,対象id]
会場を省くと全会場。撮影の種類は day,high,goal,roof,near,scope,upper,net,vision,night。出力は新しいフォルダを指定。
--finish は、対象と見比べる会場の全条件、対象の画像に変更があることも確かめる。`
export const labels = { day: '最初の席', high: '上の列', goal: 'ゴール裏', roof: '向かいの建物', near: '手前の席', scope: '双眼鏡 6倍', upper: '向かいの上段', net: 'ゴールの網', vision: '夜のビジョン', night: '夜の最初の席' }
const keys = Object.keys(labels)
const rad = Math.PI / 180
const venueId = id => typeof id === 'string' && /^[a-z][a-z0-9-]*$/.test(id)

// 各会場の大型画面の中心付近（ピッチ中心からの m）。角にある画面も正面に捉える。
const screens = {
  nagasaki: [67, -51, 18.6],
  okayama: [99.4, -.8, 9.75],
  shimizu: [97.6, 3.01, 25.8],
  machida: [105, 0, 14],
  nissan: [130, 0, 30], mitsuzawa: [-88, 30, 15], kokuritsu: [134, 3, 33],
  saitama: [116, 0, 25], todoroki: [113, 0, 15], ajinomoto: [126, 4, 23],
  kashiwa: [69, 0, 10], fukuari: [-83, 0, 16], kashima: [99, 0, 33],
  toyota: [92, 0, 26], sanga: [65, 52, 17], suita: [81, 61, 27],
  sakura: [-80, -3, 13], kobe: [-74, -53, 11], hiroshima: [65, 0, 20], fukuoka: [97, 0, 11.4]
}

// 描いた版の印。3Dを作るファイルの、道と中身の番号（git の blob と同じ）を並べたもの。コミットの側は、同じ道の git ls-tree と比べられる。
export const SOURCES = ['web/src', 'web/stadiums', 'web/vendor', 'data']
export const mark = blobs => createHash('sha256').update(blobs.map(([path, blob]) => path + ' ' + blob).sort().join('\n')).digest('hex')
export async function sourceOf(folder) {
  const blobs = []
  for (const part of SOURCES) for (const entry of await readdir(join(folder, part), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || entry.name === '.DS_Store') continue
    const path = join(entry.parentPath, entry.name), body = await readFile(path)
    blobs.push([relative(folder, path).split(sep).join('/'), createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex')])
  }
  return mark(blobs)
}

export function views(stadium, shots = keys) {
  const { id } = stadium, first = seatIn(stadium, { ...stadium.first, t: 0.5 }), start = stadium.eye(first)
  const choices = stadium.blocks.flatMap(({ code: block }) => {
    const t = 0.5, rows = stadium.rows(block, t)
    return [rows.at(-1), stadium.openRow(block)].filter(row => rows.includes(row)).map(row => {
      const seat = { block, row, t }
      return { seat, ...stadium.eye(seat) }
    })
  })
  const pick = score => choices.reduce((a, b) => score(b) > score(a) ? b : a).seat
  const high = pick(p => p.z - Math.abs(p.x - 33) * 0.26 - Math.max(0, Math.sign(start.y) * p.y))
  const goal = pick(p => p.x - Math.abs(p.y) - Math.abs(p.z - 9) * 1.5)
  const shot = (seat, fov = 69, yaw = 0, pitch = 0, time = 'day', crowd = 0.6) => {
    const { x, y, z } = stadium.eye(seat)
    return { seat, number: stadium.seatNumber?.(seat) ?? null, eye: [x, y, z], fov, aim: { yaw: yaw * rad, pitch: pitch * rad }, look: { time, crowd }, size: [1280, 800] }
  }
  const target = (seat, [a, b, h], width, time) => {
    const { x, y, z } = stadium.eye(seat), distance = Math.hypot(x - a, b - y)
    const yaw = Math.atan2(b - y, x - a) - Math.atan2(-y, x)
    const pitch = Math.atan2(h - z, distance) - Math.atan2(0.9 - z, Math.hypot(x, y))
    return shot(seat, 2 * Math.atan(width / (2 * distance)) / rad, yaw / rad, pitch / rad, time)
  }
  if (shots.includes('vision') && !screens[id]) throw Error(id + ' の大型画面の位置が、scripts/detail-views.mjs の screens に無い')
  const all = {
    day: shot(first), high: shot(high), goal: shot(goal, 69, -18, 6),
    roof: shot(first, 40, 14, 10, 'day', 0), near: shot(first, 69, -48, -16, 'cloudy'),
    scope: shot(first, 2 * Math.atan(Math.tan(20 * rad) / 6) / rad),
    upper: target(first, [0, -Math.sign(start.y) * 75, stadium.eye(high).z * 0.8], 54),
    net: target(goal, [52.5, 0, 1.22], 13), vision: screens[id] && target(first, screens[id], 40, 'night'),
    night: shot(first, 69, 0, 0, 'night')
  }
  return shots.map(key => ({ id, key, ...all[key] }))
}

const file = ({ id, key }) => id + '-' + key + '.png'
function validate(rows) {
  if (!rows.length || new Set(rows.map(file)).size !== rows.length) throw Error('撮影が空または重複')
  for (const shot of rows) {
    const { id, key, eye, seat, fov, size, aim, look } = shot
    const numbered = Number.isInteger(shot.number) || (typeof shot.number === 'string' && shot.number.trim())
    if (!venueId(id) || !keys.includes(key) || (shot.number !== null && !numbered) || eye.length !== 3 || size.length !== 2 ||
        !['day', 'night', 'cloudy'].includes(look.time) || !seat.block || fov <= 0 || fov >= 180 ||
        ![...eye, ...size, fov, seat.t, seat.row, aim.yaw, aim.pitch, look.crowd].every(Number.isFinite)) throw Error('撮影条件が不正 ' + file(shot))
  }
}

export function pairs(before, after) {
  validate(before); validate(after)
  const next = new Map(after.map(s => [file(s), s]))
  for (const shot of before) if (!isDeepStrictEqual(shot, next.get(file(shot)))) throw Error('撮影条件が異なるか画像が不足 ' + file(shot))
  if (before.length !== after.length) throw Error('画像の枚数が異なる')
  return before.map(file)
}

export function finish(data, ids) {
  if (!ids.length || !ids.every(venueId)) throw Error(help)
  for (const id of new Set([...ids, 'toyota', 'kokuritsu'])) {
    const shots = data.filter(s => s.id === id)
    const missing = keys.filter(key => !shots.some(s => s.key === key))
    if (missing.length) throw Error(id + ' の撮影が不足 ' + missing.join(', '))
    if (ids.includes(id) && shots.every(s => s.same)) throw Error(id + ' は全て変更前と同じ画像。描画する版と変更箇所を確認')
  }
}

// 同じ版をもう一度描いても、重なった物の前後が入れ替わり、数十画素だけ変わることがある（2026-12-31、柏の最初の席で24画素）。それより小さい差は「ゆらぎ」と書き、変更とは数えない。
export const WOBBLE = 64
async function differing(a, b) {
  const { default: sharp } = await import('sharp')
  const [left, right] = await Promise.all([a, b].map(file => sharp(file).removeAlpha().raw().toBuffer()))
  let n = 0
  for (let i = 0; i < left.length; i += 3) n += left[i] !== right[i] || left[i + 1] !== right[i + 1] || left[i + 2] !== right[i + 2]
  return n
}

async function inspect(path, [width, height]) {
  const { default: sharp } = await import('sharp')
  const png = sharp(path), info = await png.metadata()
  if (info.format !== 'png' || info.width !== width || info.height !== height) throw Error('画像の寸法が異なる ' + path)
  const { channels } = await png.stats()
  if (channels.slice(0, 3).every(c => c.min === c.max) || channels[3]?.min === 0) throw Error('単色または透明な画像 ' + path)
}

const html = id => `<!doctype html><meta charset="utf-8"><canvas></canvas><script type="module">
${stage('web', id)}
const canvas = document.querySelector('canvas'), draw = make()
window.shoot = async ({ seat, eye, fov, aim, size, look }) => {
  const e = stadium.eye(seat)
  if ([e.x, e.y, e.z].some((v, i) => Math.abs(v - eye[i]) > 1e-6)) throw Error('目の位置が違う')   // Node とブラウザで、丸めが 1e-13 m ほど違う席がある
  await draw.ready(look, e)
  draw(canvas, e, fov, aim, { size })
  return canvas.toDataURL('image/png')
}
</script>`

async function shoot(dir, ids, shots, source) {
  if (shots.some(k => !keys.includes(k)) || ids.some(id => !venueId(id))) throw Error(help)
  const { chromium } = await import('playwright')
  const rows = []
  for (const id of ids) {
    const { default: stadium } = await import(pathToFileURL(join(source, 'web/stadiums', id, 'index.js')))
    if (stadium.id !== id) throw Error('会場の id がフォルダ名と異なる ' + id)
    rows.push(...views(stadium, shots))
  }
  validate(rows)
  await create(dir)
  const drawn = await sourceOf(source)
  const site = await serve(source, Object.fromEntries(ids.map(id => ['/' + id, html(id)])))
  let browser
  try {
    browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
    await writeFile(join(dir, 'environment.json'), JSON.stringify({ started: new Date(), browser: browser.version(), platform: process.platform, arch: process.arch, network: 'localhost', cache: 'new context per venue', source: drawn }))
    for (const id of ids) {
      const page = await browser.newPage(), errors = []
      page.on('pageerror', e => errors.push(String(e)))
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
      await page.route('**/*', route => new URL(route.request().url()).origin === site.origin ? route.continue() : route.abort())
      await page.goto(site.origin + '/' + id)
      await page.waitForFunction(() => window.shoot, null, { timeout: 60000 }).catch(e => { throw Error(errors.join('\n') || e.message) })
      for (const shot of rows.filter(s => s.id === id)) {
        const url = await page.evaluate(s => window.shoot(s), shot), path = join(dir, file(shot))
        if (errors.length) throw Error(errors.join('\n'))
        await writeFile(path, Buffer.from(url.split(',')[1], 'base64'))
        await inspect(path, shot.size)
      }
      await page.close()
      console.log(id, shots.length + '枚')
    }
    if (await sourceOf(source) !== drawn) throw Error('撮影している間に、web か data が変わった')
    await writeFile(join(dir, 'views.json'), JSON.stringify(rows, null, 2) + '\n')
  } finally { await browser?.close(); site.close() }
}

async function create(dir) {
  if (!dir.startsWith(local + sep)) throw Error('出力先は .work/ の中に指定')
  let at = root
  for (const name of relative(root, dirname(dir)).split(sep)) {
    at = join(at, name)
    try { await mkdir(at) } catch (error) {
      if (error.code !== 'EEXIST') throw error
      if (!(await lstat(at)).isDirectory()) throw Error('出力先は実体のあるフォルダに指定 ' + at)
    }
  }
  await mkdir(dir)
}

async function compare(a, b, out, targets) {
  const read = async dir => JSON.parse(await readFile(join(dir, 'views.json'), 'utf8'))
  const rows = await read(a), names = pairs(rows, await read(b)), data = [], stadiumNames = {}
  for (const id of new Set(rows.map(s => s.id))) {
    const s = Object.hasOwn(stadiums, id) ? (await stadiums[id]()).default : {}
    stadiumNames[id] = s.tag ?? s.name ?? id
  }
  for (const [i, name] of names.entries()) {
    const { id, key, seat, size, look, number, fov } = rows[i], paths = [a, b].map(dir => join(dir, name))
    for (const path of paths) await inspect(path, size)
    const [left, right] = await Promise.all(paths.map(path => readFile(path)))
    const pixels = left.equals(right) ? 0 : await differing(left, right)
    data.push({ id, key, seat, number, fov, look, pixels, same: pixels <= WOBBLE, images: paths.map(path => relative(out, path).split(sep).map(encodeURIComponent).join('/')) })
  }
  if (targets) finish(data, targets)
  const template = await readFile(new URL('detail-compare.html', import.meta.url), 'utf8')
  await create(out)
  await writeFile(join(out, 'pairs.json'), JSON.stringify(data, null, 2))
  await writeFile(join(out, 'index.html'), template.replace('/*DATA*/', () => JSON.stringify({ labels, names: stadiumNames, data }).replaceAll('<', '\\u003c')))
  const list = rows => rows.map(s => `${s.id}-${s.key}（${s.pixels}画素）`).join('、') || 'なし'
  console.log(rows.length + '組の撮影条件と画像を確認', join(out, 'index.html'))
  console.log('変化あり: ' + list(data.filter(s => !s.same)) + '\nゆらぎ: ' + list(data.filter(s => s.same && s.pixels)))
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const { positionals: [task, dir, ...args], values } = parseArgs({ allowPositionals: true, options: { from: { type: 'string' }, shots: { type: 'string' }, finish: { type: 'string' }, help: { type: 'boolean' } } })
  if (values.help) console.log(help)
  else if (task === 'shoot' && dir && values.finish === undefined) await shoot(resolve(dir), args.length ? args : Object.keys(stadiums), values.shots?.split(',') ?? keys, resolve(values.from ?? root))
  else if (task === 'compare' && args.length === 2 && !values.shots && !values.from) await compare(resolve(dir), resolve(args[0]), resolve(args[1]), values.finish?.split(','))
  else throw Error(help)
}
