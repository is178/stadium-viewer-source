import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))

export async function outline(id, only) {
  const want = only?.length ? new Set(only) : null, out = new Map(), take = name => !want || want.has(name) ? out.get(name) ?? out.set(name, []).get(name) : null
  if (existsSync(`${root}tools/${id}/solid.mjs`)) {
    const { default: build } = await import(`../${id}/solid.mjs`)
    await build((name, points) => {
      const list = take(name)
      if (!list || points.some(p => ![p.x, p.y, p.z].every(Number.isFinite))) return
      for (let i = 2; i < points.length; i++) for (const p of [points[0], points[i - 1], points[i]]) list.push(p.x, p.y, p.z)
    })
  }
  if (existsSync(`${root}web/stadiums/${id}/pieces.js`)) {
    const { pieces } = await import(`../../web/stadiums/${id}/pieces.js`), done = { mesh: 0, bars: 0, glass: 0, pipes: 0 }
    pieces.buildPieces((name, kept) => {
      const list = take(name)
      for (const key of ['mesh', 'bars', 'glass']) {
        const { idx, pos } = kept[key]
        if (list) for (let i = done[key]; i < idx.length; i++) list.push(pos[idx[i] * 3], pos[idx[i] * 3 + 1], pos[idx[i] * 3 + 2])
        done[key] = idx.length
      }
      const { idx, at, axis } = kept.pipes
      if (list) for (let i = done.pipes; i < idx.length; i += 6) { const k = idx[i] * 3, p = at.slice(k, k + 3), q = p.map((v, j) => v + axis[k + j]); list.push(...p, ...q, ...q) }
      done.pipes = idx.length
    })
  }
  return out
}

// 縁（三角形1つだけの辺）と、向きが 20 度より曲がる辺をつないで、折れ線にする。向きの無い三角形（丸い棒）の辺は、いつも残す。
export function edges(three) {
  const key = (x, y, z) => [x, y, z].map(v => Math.round(v * 50)).join(), all = new Map()
  for (let t = 0; t < three.length; t += 9) {
    const p = [0, 3, 6].map(j => [three[t + j], three[t + j + 1], three[t + j + 2]]), u = p[1].map((v, j) => v - p[0][j]), w = p[2].map((v, j) => v - p[0][j])
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n), unit = l > 1e-9 ? n.map(v => v / l) : null
    for (let i = 0; i < 3; i++) {
      const a = p[i], b = p[(i + 1) % 3], ka = key(...a), kb = key(...b)
      if (ka === kb) continue
      const k = ka < kb ? ka + '|' + kb : kb + '|' + ka, old = all.get(k)
      if (!old) all.set(k, { a, b, ka, kb, n: unit, sharp: true })
      else if (old.n && unit && Math.abs(old.n[0] * unit[0] + old.n[1] * unit[1] + old.n[2] * unit[2]) > 0.94) old.sharp = false
    }
  }
  const sharp = [...all.values()].filter(e => e.sharp), at = new Map(), used = new Set(), runs = []
  for (const e of sharp) for (const k of [e.ka, e.kb]) (at.get(k) ?? at.set(k, []).get(k)).push(e)
  const walk = (e, from) => {
    const line = [from === e.ka ? e.a : e.b]
    for (let k = from; e && !used.has(e);) { used.add(e); const next = k === e.ka ? e.kb : e.ka; line.push(next === e.kb ? e.b : e.a); k = next; e = at.get(k).length === 2 ? at.get(k).find(o => !used.has(o)) : null }
    return line
  }
  for (const [k, list] of at) if (list.length !== 2) for (const e of list) if (!used.has(e)) runs.push(walk(e, k))
  for (const e of sharp) if (!used.has(e)) runs.push(walk(e, e.ka))
  return runs.map(line => simplify(line, 0.03)).filter(line => line.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, j) => v - line[i][j])), 0) >= 0.3)
}

function simplify(line, tolerance) {
  if (line.length < 3) return line
  const [a, b] = [line[0], line.at(-1)], d = b.map((v, j) => v - a[j]), l = Math.hypot(...d) || 1
  let worst = 0, at = 0
  for (let i = 1; i < line.length - 1; i++) {
    const v = line[i].map((x, j) => x - a[j]), t = Math.max(0, Math.min(1, (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / l / l)), off = Math.hypot(...v.map((x, j) => x - d[j] * t))
    if (off > worst) { worst = off; at = i }
  }
  return worst <= tolerance ? [a, b] : [...simplify(line.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(line.slice(at), tolerance)]
}

const side = line => { const [x, y] = [0, 1].map(j => line.reduce((sum, p) => sum + p[j], 0) / line.length); return Math.abs(x) / 52.5 > Math.abs(y) / 34 ? (x > 0 ? 'left' : 'right') : y > 0 ? 'back' : 'main' }

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [id, ...rest] = process.argv.slice(2)
  if (rest[0] === '--hidden') {
    const { solids } = await import('./rays.mjs'), { cast } = await solids(id)
    // 線は面の縁の上にあるので、点のすぐ手前（12 cm か、距離の 0.4%）で止めて、線を持つ面そのものには当てない。
    for (const { from: [x, y, z], to } of JSON.parse(readFileSync(rest[1], 'utf8'))) console.log(to.map(([px, py, pz]) => { const d = [px - x, py - y, pz - z], l = Math.hypot(...d); return cast({ x, y, z }, d[0] / l, d[1] / l, d[2] / l, l - Math.max(0.12, l * 0.004), 1) ? 1 : 0 }).join(''))
  } else if (rest[0] === '--lines') {
    const shapes = await outline(id, rest.slice(1)), file = `${root}data/${id}.json`, parts = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).parts ?? {} : {}, table = {}
    for (const [name, three] of shapes) {
      const runs = {}
      for (const line of edges(three)) (runs[side(line)] ??= []).push(line.map(p => p.map(v => Math.round(v * 1000) / 1000)))
      if (Object.keys(runs).length) table[name] = { what: parts[name]?.what ?? name, runs }
    }
    console.log(JSON.stringify(table))
  } else console.log(JSON.stringify(Object.fromEntries([...await outline(id, rest)].map(([name, three]) => [name, three.map(v => Math.round(v * 1000) / 1000)]))))
}
