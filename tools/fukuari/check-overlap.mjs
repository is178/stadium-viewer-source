// 3Dで、同じ平面（1 cm 以内）に同じ向きの面が2枚重なっている所を数える。重なると、描くたびにどちらが手前か決まらず、白黒のまだらにちらつく。
//   node tools/fukuari/check-overlap.mjs [会場の id] [--all] [--show "名前 × 名前"]
//   id を書かなければ、tools/<id>/solid.mjs のある会場を全部調べる。落ちるのはフクアリ（ONLY）だけで、ほかの会場は面積の一覧だけ出す。
//   --all で名前の組を全部出す。--show で、その組の重なった三角を4つまで出す。
// 調べるのは、大まかな面（tools/<id>/solid.mjs が出す面）と、細かい部品の面（web/stadiums/<id>/pieces.js の mesh・bars・glass）。丸い棒（pipes）は調べない。
// 同じ平面に置く必要がある物（床に敷いたマットなど）は、2 cm 以上離す。残してよい重なりは無い。
import { existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const PLANE = 0.01, TURN = Math.cos(2 * Math.PI / 180), AREA = 0.002, ONLY = ['fukuari']
const root = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2), showAll = args.includes('--all'), show = args.includes('--show') ? args[args.indexOf('--show') + 1] : null
const asked = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--show')
const { stadiums } = await import(pathToFileURL(`${root}web/stadiums/index.js`))
// フクアリは、まだ web/stadiums/index.js に載っていなくても調べる
const ids = (asked.length ? asked : [...new Set([...ONLY, ...Object.keys(stadiums)])]).filter(id => existsSync(`${root}tools/${id}/solid.mjs`))
if (asked.length && !ids.length) throw Error(`${asked.join(' ')} の tools/<id>/solid.mjs が無い`)

async function trianglesOf(id) {
  const tris = [], names = []
  const push = (name, a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (!(l > 2e-6)) return; let k = names.indexOf(name); if (k < 0) k = names.push(name) - 1; tris.push({ a, b, c, n: n.map(x => x / l), name: k }) }
  const { default: build } = await import(pathToFileURL(`${root}tools/${id}/solid.mjs`))
  await build((name, pts) => { const p = pts.map(q => [q.x, q.y, q.z]); for (let i = 1; i + 1 < p.length; i++) push(name, p[0], p[i], p[i + 1]) })
  const coarse = tris.length
  if (existsSync(`${root}web/stadiums/${id}/pieces.js`)) {
    const own = await import(pathToFileURL(`${root}web/stadiums/${id}/pieces.js`)), { buildPieces } = own.pieces ?? own, seen = {}
    // each は小物を1つ描くたびに呼ばれ、貯めている物は続けて増えるので、増えた分だけ読む
    buildPieces.call(own.pieces, (name, meshes) => {
      for (const key of ['mesh', 'bars', 'glass']) {
        const m = meshes[key], idx = m.idx, pos = m.pos, at = j => [pos[3 * j], pos[3 * j + 1], pos[3 * j + 2]]
        for (let i = seen[key] ?? 0; i + 2 < idx.length; i += 3) push(`${name}（細かい部品）`, at(idx[i]), at(idx[i + 1]), at(idx[i + 2]))
        seen[key] = idx.length
      }
    })
  }
  return { tris, names, coarse }
}

// 平面ごとの棚：向きを 0.02 ごと、原点からの距離を 1 cm ごとに区切り、となりの棚も見る
function overlaps({ tris, names }) {
  const shelf = new Map(), key = (i, j, k, m) => ((i + 64) * 128 + (j + 64)) * 128 * 2 ** 22 + (k + 64) * 2 ** 22 + (m + 2 ** 21), found = new Map()
  let shown = 0
  for (let t = 0; t < tris.length; t++) {
    const T = tris[t], { a, b, c, n } = T
    T.d = n[0] * a[0] + n[1] * a[1] + n[2] * a[2]
    T.lo = [0, 1, 2].map(k => Math.min(a[k], b[k], c[k])); T.hi = [0, 1, 2].map(k => Math.max(a[k], b[k], c[k]))
    const q = n.map(x => Math.round(x * 50)), dq = Math.round(T.d / PLANE)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (let m = -1; m <= 1; m++) {
      const list = shelf.get(key(q[0] + i, q[1] + j, q[2] + k, dq + m))
      if (list) for (const s of list) {
        const area = overlap(T, tris[s])
        if (area <= AREA) continue
        const pair = [names[T.name], names[tris[s].name]].sort().join(' × '), f = found.get(pair) ?? { n: 0, area: 0, at: null, big: 0 }
        f.n++; f.area += area; if (area > f.big) { f.big = area; f.at = T.a.map(v => v.toFixed(1)) }
        found.set(pair, f)
        if (pair === show && shown++ < 4) console.log(`  ${area.toFixed(3)} m²`, ...[T, tris[s]].map(R => `${names[R.name]} ${JSON.stringify([R.a, R.b, R.c].map(p => p.map(v => +v.toFixed(2))))}`))
      }
    }
    const own = key(q[0], q[1], q[2], dq); if (!shelf.has(own)) shelf.set(own, []); shelf.get(own).push(t)
  }
  return [...found].sort((p, q) => q[1].area - p[1].area)
}
// 2枚の三角が同じ平面で同じ向きなら、重なった所の面積（m²）
function overlap(A, B) {
  if (A.n[0] * B.n[0] + A.n[1] * B.n[1] + A.n[2] * B.n[2] < TURN) return 0
  for (let k = 0; k < 3; k++) if (A.lo[k] > B.hi[k] + PLANE || B.lo[k] > A.hi[k] + PLANE) return 0
  for (const p of [B.a, B.b, B.c]) if (Math.abs(A.n[0] * p[0] + A.n[1] * p[1] + A.n[2] * p[2] - A.d) > PLANE) return 0
  // いちばん大きい成分の軸を落として平らに写し、B を A の3つの辺で切る
  const big = [0, 1, 2].reduce((m, k) => Math.abs(A.n[k]) > Math.abs(A.n[m]) ? k : m, 0), [i, j] = [0, 1, 2].filter(k => k !== big), flat = p => [p[i], p[j]]
  const clip = [A.a, A.b, A.c].map(flat), turn = Math.sign(cross(clip[0], clip[1], clip[2]))
  let poly = [B.a, B.b, B.c].map(flat)
  for (let e = 0; e < 3 && poly.length; e++) {
    const p = clip[e], q = clip[(e + 1) % 3], side = r => turn * cross(p, q, r), out = []
    for (let k = 0; k < poly.length; k++) {
      const r = poly[k], s = poly[(k + 1) % poly.length], sr = side(r), ss = side(s)
      if (sr >= 0) out.push(r)
      if (sr * ss < 0) { const t = sr / (sr - ss); out.push([r[0] + (s[0] - r[0]) * t, r[1] + (s[1] - r[1]) * t]) }
    }
    poly = out
  }
  let area = 0
  for (let k = 0; k < poly.length; k++) { const p = poly[k], q = poly[(k + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1] }
  return Math.abs(area) / 2 / Math.abs(A.n[big])
}
function cross(p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) }

const faults = [], others = []
for (const id of ids) {
  const started = Date.now(), all = await trianglesOf(id), list = overlaps(all), total = list.reduce((n, [, f]) => n + f.area, 0), time = ((Date.now() - started) / 1000).toFixed(1)
  if (!ONLY.includes(id)) { others.push(`${id} ${total.toFixed(1)} m²（${list.length} 組の名前）`); continue }
  const lines = list.slice(0, showAll ? Infinity : 30).map(([pair, f]) => `    ${pair}：${f.n} 組、${f.area.toFixed(2)} m²、いちばん大きい所 (${f.at.join(', ')})`)
  if (list.length) faults.push(`${id}：${total.toFixed(2)} m²、${list.reduce((n, [, f]) => n + f.n, 0)} 組（大まかな面 ${all.coarse}、細かい部品 ${all.tris.length - all.coarse} の三角、${time} 秒）\n${lines.join('\n')}${list.length > lines.length ? `\n    ほか ${list.length - lines.length} 種類（--all で全部）` : ''}`)
  else console.log(`  ${id}：重なり無し（大まかな面 ${all.coarse}、細かい部品 ${all.tris.length - all.coarse} の三角、${time} 秒）`)
}
console.log(faults.length ? `FAIL 同じ平面で同じ向きに重なった面（${AREA * 1e4} cm² より広い所）がある\n  ${faults.join('\n  ')}` : `PASS ${ONLY.filter(id => ids.includes(id)).join('、') || '（落とす会場なし）'}に、同じ平面で同じ向きに重なった面が無い`)
if (others.length) console.log(`  ほかの会場（落とさない。面積だけ）：${others.join('、')}`)
process.exit(faults.length ? 1 : 0)
