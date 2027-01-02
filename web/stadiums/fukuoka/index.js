import { stadium, d, blocks, blockOf, across, placeOf, widthOf, nearestChair, offsetIn, spot, step, toDeck, toPitch } from './geometry.js'

const mapPoint = (deck, u, s) => { const p = toPitch(deck, u, s); return [-p.x, -p.y] }
function outline(b, rows = b.rows) {
  const lines = rows.map(row => {
    const { at, runs } = b.lines.get(row), half = step(b.group, row) / 2
    return { front: at - half, back: at + half, right: runs[0].right - runs[0].pitch / 2, left: runs.at(-1).left + runs.at(-1).pitch / 2 }
  })
  const edge = key => lines.flatMap(({ front, back, [key]: u }) => [mapPoint(b.deck, u, front), mapPoint(b.deck, u, back)])
  const line = [...edge('left'), ...edge('right').reverse()].filter((p, i, all) => { const q = all.at(i - 1); return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01 })
  const mid = lines[Math.floor(lines.length / 2)]
  return { code: b.code, tier: b.tier, middle: mapPoint(b.deck, (mid.right + mid.left) / 2, (mid.front + mid.back) / 2), line }
}

// 同じブロックを横断通路の前後で売り分ける。外れた列だけ図の上で薄くする。
function outside(area, inArea) {
  if (!area?.rows) return []
  return area.blocks.flatMap(block => {
    const b = blockOf(block), rows = b.rows.filter(row => !inArea(area, { block, row }))
    return rows.length ? [outline(b, rows).line] : []
  })
}

function locate({ block, row, t }) {
  const b = blockOf(block), line = b.lines.get(row)
  return { b, line, chair: nearestChair(b, row, across(b, t)) }
}
function place(seat) {
  const { b, line, chair } = locate(seat)
  return mapPoint(b.deck, chair.u, line.at)
}
function at([x, y], loose) {
  let best, distance = loose ? Infinity : 2.25
  for (const b of blocks) {
    const { u, s } = toDeck(b.deck, { x: -x, y: -y })
    if (u < b.right - distance || u > b.left + distance) continue
    for (const [row, line] of b.lines) {
      if (Math.abs(s - line.at) >= distance) continue
      const chair = nearestChair(b, row, u), gap = Math.hypot(chair.off, line.at - s)
      if (gap < distance) {
        best = { block: b.code, row, t: placeOf(b, chair.u) }
        distance = gap
      }
    }
  }
  return best ?? null
}
const reach = 1.55
function rows(code, t) {
  const b = blockOf(code), u = across(b, t)
  function close(list) {
    const near = list.map(row => nearestChair(b, row, u).off), limit = Math.min(...near) + reach
    return list.filter((row, i) => near[i] <= limit)
  }
  if (!b.front) return close(b.rows)
  // 横通路を境に幅が変わるブロックは、前方と後方でそれぞれ席のある端まで寄せる。
  const { cross } = stadium.plan.back
  return [...close(b.rows.filter(r => r <= cross)), ...close(b.rows.filter(r => r > cross))]
}
function openRow(code) {
  const b = blockOf(code)
  const want = code === 'M2' || code === 'M5' ? 21 : { main: 13, centre: 9, back: 12, end: 12 }[b.group]
  return rows(code, 0.5).reduce((best, row) => Math.abs(row - want) < Math.abs(best - want) ? row : best)
}
// バックは横通路の前後でブロックの境がずれ、V席は両隣と段の高さも列番号も違う。
// 座って左右2mの点に近い席を探す。列を替えるのは1.5m分遠いとみなし、目標から1区画以内で探す。
function along(seat, way) {
  const { b: host, line: row, chair } = locate(seat), target = chair.u + way * 2
  let best = null, end = null, distance = d.side_bay, across = null, gap = 2 * d.side_bay
  for (const b of blocks) {
    if (b.stand !== host.stand) continue
    for (const [number, line] of b.lines) {
      const ds = line.at - row.at, dz = line.floor - row.floor
      if (Math.abs(ds) > distance) continue
      for (const run of line.runs) {
        const u = run.right + offsetIn(run, target) * run.pitch, du = u - chair.u
        if (du * way < 0.3 || (du * row.at - ds * chair.u) * way <= 0) continue
        if (du * way < 1) {
          if (!ds) end = { block: b.code, row: number, t: placeOf(b, u) }
          continue
        }
        const error = Math.hypot(u - target, ds, dz) + (ds ? 1.5 : 0)
        if (error < distance) {
          best = { block: b.code, row: number, t: placeOf(b, u) }
          distance = error
        } else if (b.group !== host.group && !best && !end) {
          // Vと両脇の間には幅の広い通路がある。横に並ぶ席を優先し、前後のずれは倍に数える。
          const span = Math.hypot(du, 2 * ds, dz)
          if (span < gap) {
            across = { block: b.code, row: number, t: placeOf(b, u) }
            gap = span
          }
        }
      }
    }
  }
  return best ?? end ?? across
}
// 16列と17列の間は、正面の席が別ブロックになる。出入口なら席のある列まで進む。
function changeRow(seat, to) {
  const { cross, portal } = stadium.plan.back
  if (!blockOf(seat.block).front || (seat.row <= cross) === (to <= cross)) return
  const { chair } = locate(seat), way = to > cross ? 1 : -1
  for (let row = way > 0 ? cross + 1 : cross; row >= cross - 1 && row <= cross + portal + 2; row += way) {
    let best
    for (const b of blocks) {
      if (!b.front || !b.lines.has(row)) continue
      const { u, off } = nearestChair(b, row, chair.u)
      if (off <= reach && (!best || off < best.off)) best = { off, seat: { block: b.code, row, t: placeOf(b, u) } }
    }
    if (best) return best.seat
  }
}
function beside(code, way) {
  const b = blockOf(code), list = blocks.filter(other => other.stand === b.stand)
  return list[list.indexOf(b) + way]?.code ?? null
}

export default {
  id: 'fukuoka', name: stadium.names.shown, tag: 'ベスト電器スタジアム', also: stadium.names.also,
  stands: stadium.stands, tiers: { 1: '' },
  blocks: blocks.map(({ code, name, stand, tier }) => ({ code, slug: code.toLowerCase(), name, stand, tier, restarts: true })),
  areas: stadium.ticket_areas.items,
  first: { block: 'V', row: 9 },
  rows, openRow, beside, along, changeRow,
  seatNumber: seat => locate(seat).chair.number,
  seatT: seat => { const { b, chair } = locate(seat); return placeOf(b, chair.u) },
  eye: seat => {
    const { b, line, chair } = locate(seat)
    return spot(b.deck, chair.u, line.at, line.floor + d.eye_height_seated)
  },
  width: code => widthOf(blockOf(code)),
  map: {
    size: [99, 86], shapes: blocks.map(b => outline(b)), outside, text: 7.5, place, at,
    labels: [{ text: 'メイン', at: [0, 27] }, { text: 'バック', at: [0, -27] }, { text: '北', at: [-44, 0] }, { text: '南', at: [44, 0] }]
  },
  kit: { home: 0x14294b, away: 0xf3f3ed, shorts: 0x14294b, socks: 0x14294b },
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
