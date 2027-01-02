import { bands, blocks, isEnd, point, step } from './geometry.js'
import { entrances, levels, light, stairways } from './stands.js'
import { EXTRA } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { grille, posts, rail } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

export const looks = Object.fromEntries(Object.entries(light).map(([name, value]) => [
  name, [albedo(value, name === 'riser' ? .85 : 1.4), name === 'stair' ? EXTRA.aisle : ['tread', 'riser'].includes(name) ? KIND.step : KIND.concrete]
]))

const steel = 0x929a9d
function fence(mesh, bars, line, height, base) {
  rail(mesh, line, height, .048, steel)
  posts(mesh, line, 1.75, [base, height], .055, steel, .025)
  grille(bars, line, [base, height - .04], { bar: .016, gap: .13 }, steel)
}
function guard({ mesh, bars }) {
  for (const b of blocks) {
    const { first, front, last, rear } = levels(b), [lo, hi] = b.span
    const count = Math.ceil((hi - lo) / (isEnd(b) ? 1 : 2))
    const line = (depth, z) => Array.from({ length: count + 1 }, (_, i) => point(b.stand, lo + (hi - lo) * i / count, depth, z))
    fence(mesh, bars, line(front, first.floor), .93, .31)
    if (isEnd(b)) fence(mesh, bars, line(rear, last.floor), 2.12, 1.32)
  }
}
function aisleRail({ mesh }) {
  for (const b of blocks.filter(b => b.tier === 3)) {
    const { depth, floor } = step(b, 11)
    const stairs = stairways(b, bands(b).find(r => r.row === 11)).sort(([a], [c]) => a - c)
    for (let i = 1; i < stairs.length; i++) {
      const line = [stairs[i - 1][1], stairs[i][0]].map(u => point(b.stand, u, depth + .36, floor))
      for (const h of [.42, .83]) rail(mesh, line, h, .04, steel)
      posts(mesh, line, 1.8, [0, .83], .045, steel)
    }
  }
}

function passageRail({ mesh }) {
  for (const { stand, u, width, start, depth, floor, height } of entrances) {
    const at = (side, s, z) => point(stand, u + side * width / 2, s, floor + z)
    for (const side of [-1, 1]) {
      const first = start + .04, end = depth + .45, high = height + .85
      for (const rise of [.62, 1.08]) {
        const path = [at(side, first, rise + .26), at(side, depth - .08, high + rise), at(side, end, high + rise)]
        for (let i = 0; i < 2; i++) mesh.tube(path[i], path[i + 1], .038, steel, KIND.steel)
      }
      for (const [s, base] of [[first, .26], [depth - .08, high], [end, high]]) {
        mesh.tube(at(side, s, base), at(side, s, base + 1.08), .034, steel, KIND.steel)
      }
    }
    for (const rise of [.62, 1.08]) {
      const z = height + .85 + rise
      mesh.tube(at(-1, depth + .45, z), at(1, depth + .45, z), .038, steel, KIND.steel)
    }
  }
}

function stairRail({ mesh }) {
  for (const b of blocks.filter(b => b.tier === 3)) {
    const rows = bands(b).filter(r => r.row >= 12)
    const last = rows.at(-1)
    if (b.code === 'ZA' || b.code === 'ZG') {
      const sign = b.code === 'ZA' ? 1 : -1
      const front = step(b, 12), rear = step(b, 15)
      for (const u of [b.code === 'ZA' ? 39.1 : 39.8, 61.45]) {
        const at = (depth, z) => point('back', sign * u, depth, z)
        const p = at(front.depth - .45, front.floor + 1), q = at(rear.depth, rear.floor + 1)
        mesh.tube(p, q, .045, steel, KIND.steel)
        mesh.tube(p, at(front.depth - .45, front.floor), .043, steel, KIND.steel)
        mesh.tube(q, at(rear.depth, rear.floor), .043, steel, KIND.steel)
      }
    }
    for (let i = 1; i < last.seats.length; i++) {
      const a = last.seats[i - 1], c = last.seats[i]
      if (a.bay === c.bay || c.u - a.u < 1) continue
      const u = (a.u + c.u) / 2
      const along = rows.filter(r => {
        const { depth } = step(b, r.row)
        return !entrances.some(g => g.stand === b.stand && Math.abs(g.u - u) < g.width / 2 + .15 && depth < g.depth + .7)
      })
      if (!along.length) continue
      const foot = step(b, along[0].row), top = step(b, last.row)
      const line = (d, z) => point(b.stand, u, d, z)
      const upper = line(top.depth + .13, top.floor + .95)
      const lower = line(foot.depth - .29, foot.floor + .95)
      mesh.tube(upper, lower, .037, steel, KIND.steel)
      for (const [depth, floor] of [[top.depth + .13, top.floor], [foot.depth - .29, foot.floor]]) {
        mesh.tube(line(depth, floor), line(depth, floor + .95), .037, steel, KIND.steel)
      }
    }
  }
}
export const pieces = { guard, aisleRail, passageRail, stairRail }
