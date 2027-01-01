// 席ごとの日なた・日かげと屋根の表（web/sky/<id>.json）を作る。席に座った人の目から、3Dの面（tools/<id>/solid.mjs）へ光線を当てて調べる。読む側は web/src/sun.js、合っているかは scripts/check-sky.mjs が見る。
//   node scripts/sky.mjs [id …]（書かなければ全部。同時に動かして、2分ほど）
// スタジアムの形、席、向き（web/stadiums/index.js の facing）を変えたら、作り直す。
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { facing, places, stadiums } from '../web/stadiums/index.js'
import { grid, pack } from '../web/src/sun.js'
import { seatIn } from '../web/src/steps.js'
import { solids } from '../tools/shared/rays.mjs'

const [id, ...others] = process.argv.slice(2)
if (!id || others.length) {
  const run = id => new Promise(done => spawn(process.execPath, [fileURLToPath(import.meta.url), id], { stdio: 'inherit' }).on('close', done))
  process.exit((await Promise.all((id ? [id, ...others] : Object.keys(stadiums)).map(run))).some(Boolean) ? 1 : 0)
}

const edges = []
function separate(name, points) {
  const [a, b, c, d] = points
  if (points.length !== 4 || ['x', 'y', 'z'].some(k => Math.abs(a[k] + c[k] - b[k] - d[k]) > 1e-5)) throw Error(name + ' の面が平行四辺形ではない')
  const [origin, u, v] = [a, b, d].map(p => [p.x, p.y, p.z].map(x => Math.round(x * 1000)))
  const offset = point => point.map((x, i) => x - origin[i])
  edges.push([...origin, ...offset(u), ...offset(v)])
}
const { default: stadium } = await stadiums[id](), { cast, three, count, every, gap, step } = await solids(id, { separate }), started = performance.now()
const rad = Math.PI / 180, size = { every, gap }, from = 60, turns = Array.from({ length: 240 / step + 1 }, (_, i) => from + i * step)

// 細い手すりや柱で答えが変わらないように、頭のまわりの3か所から当てて、多い方をとる。高さも横も、3つともずらす。clear は、透ける面も数えるか（雨は、ガラスの屋根でも入らない）。
const head = [[-0.2, 0], [0, 0.15], [0.2, -0.15]]
// いちばん高い面より上は、調べなくてよい。地面や遠くの景色は、数が少ないので別に数える。
let top = 0; for (let i = 0; i < count; i++) for (const j of [0, 5, 8]) top = Math.max(top, three[i * 9 + 2] + (j && three[i * 9 + j]))
function open(eye, turn, high, clear = false) {
  const [c, s, flat, up] = [Math.cos(turn * rad), Math.sin(turn * rad), Math.cos(high * rad), Math.sin(high * rad)], near = Math.min(1e4, (top + 1) / Math.max(up, 1e-4)); let seen = 0
  for (const [k, [aside, over]] of head.entries()) {
    seen += !cast({ x: eye.x - s * aside - up * c * over, y: eye.y + c * aside - up * s * over, z: eye.z + flat * over }, c * flat, s * flat, up, near, clear ? 4 : 3)
    if (seen > 1 || seen < k) return seen > 1
  }
}

// その方位で、太陽が通る高さの範囲（度）。1年のうちの、いちばん北と南の道（赤緯 ±23.44 度）の間。となりの方位と混ぜて使うので、両どなりとの真ん中までの分も入れて、2度を足す。
const [lat] = places[id], passes = (turn, high) => Math.abs(Math.sin(lat * rad) * Math.sin(high * rad) + Math.cos(lat * rad) * Math.cos(high * rad) * Math.cos(turn * rad)) <= Math.sin(23.44 * rad)
const bands = turns.map(turn => { const passed = Array.from({ length: 91 }, (_, high) => high).filter(high => [-1, 0, 1].some(side => passes(turn + side * step / 2, high))); return [Math.max(0, passed[0] - 2), Math.min(90, passed.at(-1) + 2)] })
// 空が開いている高さの範囲。1.5度ずつ見て、変わり目を 0.2 度まで詰める。1.5度より細いすき間と、細い影は数えない。
const thin = 1.5
function ranges(eye, turn, [low, high]) {
  const edges = []; let was = open(eye, turn, low)
  if (was) edges.push(low)
  for (let a = low, b; a < high; a = b) {
    b = Math.min(high, a + thin)
    const now = open(eye, turn, b); if (now === was) continue
    let [x, y] = [a, b]; while (y - x > 0.2) { const m = (x + y) / 2; if (open(eye, turn, m) === was) x = m; else y = m }
    edges.push((x + y) / 2); was = now
  }
  if (was) edges.push(high)
  const list = []; for (let i = 0; i < edges.length; i += 2) if (list.length && edges[i] - list.at(-1)[1] < thin) list.at(-1)[1] = edges[i + 1]; else list.push([edges[i], edges[i + 1]])
  return list.filter(([a, b]) => b - a >= thin).map(range => range.map(Math.round))
}
// 0 は屋根なし、1 は屋根の端（真上から30度かたむけた雨が、どこかの向きから入る）、2 は屋根の下。
const roofOver = eye => open(eye, 0, 90, true) ? 0 : Array.from({ length: 16 }, (_, i) => i * 22.5).some(turn => open(eye, turn, 60, true)) ? 1 : 2

const blocks = Object.fromEntries(stadium.blocks.map(({ code }) => {
  const { rows, at, spots, under } = grid(stadium, code, size), eye = (row, t) => stadium.eye(seatIn(stadium, { block: code, row, t }))
  return [code, {
    sky: turns.flatMap((turn, i) => spots.map(t => pack(at.map(r => ranges(eye(rows[r], t), turn - facing[id], bands[i])), bands[i]))).join(' '),
    roof: under.flatMap(t => rows.map(row => roofOver(eye(row, t)))).join('')
  }]
}))
const frame = edges.length ? { angle: facing[id], edges } : undefined
const text = JSON.stringify({ ...size, from, step, bands, blocks, frame }) + '\n', folder = new URL('../web/sky/', import.meta.url)
mkdirSync(folder, { recursive: true }); writeFileSync(new URL(id + '.json', folder), text)
console.log(`${stadium.name}：web/sky/${id}.json ${(text.length / 1024).toFixed(0)} KB（圧縮して ${(gzipSync(text).length / 1024).toFixed(1)} KB）、${((performance.now() - started) / 1000).toFixed(0)} 秒`)
