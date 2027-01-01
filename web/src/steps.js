const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
// a に座ってピッチの中央を向いたとき、b がどれだけ右にあるか（m）。座標は左手系。
export const toRight = (a, b) => ((b.x - a.x) * a.y - (b.y - a.y) * a.x) / Math.hypot(a.x, a.y)
export const tierOf = (stadium, { block }) => stadium.blocks.find(b => b.code === block).tier
const nearest = (rows, row) => rows.reduce((best, r) => Math.abs(r - row) <= Math.abs(best - row) ? r : best)
// その位置で選べる列のうち、row にいちばん近い列。
export const nearestRow = (stadium, { block, row, t }) => nearest(stadium.rows(block, t), row)
export function rowInArea(area, row, block) {
  const rows = Array.isArray(area?.rows) ? area.rows : area?.rows?.[block]
  return rows ? Math.max(rows[0], Math.min(row, rows[1])) : row
}
export const inArea = (area, { block, row }) => area?.blocks.includes(block) && rowInArea(area, row, block) === row
// ブロックの全部の列。ブロックの一部にしか席の無い列も入る。
const spots = Array.from({ length: 41 }, (_, i) => i / 40), known = new Map()
export const findRows = (stadium, block) => [...new Set(spots.flatMap(t => stadium.rows(block, t)))].sort((a, b) => a - b)
export function rowsOf(stadium, block) {
  if (stadium.rowsByBlock) return stadium.rowsByBlock[block]   // 配布版は同じ計算を build-site.mjs で済ませてある
  const key = stadium.id + block
  if (!known.has(key)) known.set(key, findRows(stadium, block))
  return known.get(key)
}
// 列を選んだときの席。その位置に席の無い列なら、席のある、いちばん近い位置へ寄せる。
export function seatIn(stadium, { block, row, t }) {
  const there = nearest(rowsOf(stadium, block), row), has = t => stadium.rows(block, t).includes(there)
  return { block, row: there, t: has(t) ? t : spots.filter(has).reduce((best, spot) => Math.abs(spot - t) < Math.abs(best - t) ? spot : best) }
}

// どこを押したかで移動先が変わらないよう、椅子の中心から測る。移動先も中心に寄せ、URLで丸めたときに隣へずれるのを防ぐ。
const centered = (stadium, seat) => stadium.seatT ? { ...seat, t: stadium.seatT(seat) } : seat
export function chooseRow(stadium, seat, row, block = seat.block) {
  const t = block === seat.block ? centered(stadium, seat).t : 0.5
  return centered(stadium, seatIn(stadium, { block, row, t }))
}

// となりの階の、いちばん近い列の席。way は 1 が上の階の最前列、-1 が下の階の最後の列。すぐとなりの階に席の無い所では、その次の階を見る。無ければ null。
function across(stadium, seat, way) {
  const { stand } = stadium.blocks.find(b => b.code === seat.block), top = Math.max(...stadium.blocks.map(b => b.tier))
  for (let tier = tierOf(stadium, seat) + way; tier >= 1 && tier <= top; tier += way) {
    const to = stadium.blocks.some(b => b.stand === stand && b.tier === tier) && nearestIn(stadium, seat, way, tier)
    if (to) return to
  }
  return null
}
// その階の、横にいちばんずれない席。
function nearestIn(stadium, seat, way, tier) {
  const here = stadium.eye(seat), at = stadium.map.place(seat), [w] = stadium.map.size
  // 下へは、上にも席のあるスタンドだけを見る。ピッチぎわに張り出した席は、2階の下の席より真下に近くても選ばない。
  const above = new Set(stadium.blocks.filter(b => b.tier === tierOf(stadium, seat)).map(b => b.stand)), under = new Set(stadium.blocks.filter(b => way > 0 || above.has(b.stand)).map(b => b.code))
  const near = stadium.map.shapes.filter(s => s.tier === tier && under.has(s.code) && s.line.some(p => Math.hypot(p[0] - at[0], p[1] - at[1]) < w / 2))
  // 席の並びに沿った向き。ブロックが曲がっていても合うように、両どなりの 2 m ほど先から出す。近い席は同じ椅子に寄ることがあるので、離れるまで広げる。
  let side
  for (let d = 2 / stadium.width(seat.block, seat.row); !side; d *= 2) {
    const [a, b] = [-d, d].map(d => stadium.eye({ ...seat, t: Math.min(1, Math.max(0, seat.t + d)) })), long = Math.hypot(b.x - a.x, b.y - a.y)
    if (long > 1) side = [(b.x - a.x) / long, (b.y - a.y) / long]; else if (d > 1) side = [here.y, -here.x].map(v => v / Math.hypot(here.x, here.y))
  }
  // 上へは横のずれが 8 m まで、下へは 7 m まで。同じにすると、境目の席で、行きと帰りの階が食い違う。
  let best = null, least = way > 0 ? 8 : 7
  for (const { code } of near) for (let i = 0; i <= 20; i++) {
    const t = i / 20, rows = stadium.rows(code, t), to = { block: code, row: rows.at(way > 0 ? 0 : -1), t }, eye = stadium.eye(to), x = eye.x - here.x, y = eye.y - here.y
    const off = Math.abs(x * side[0] + y * side[1]) + Math.abs(x * side[1] - y * side[0]) * 0.02
    if (Math.hypot(x, y) < 45 && off < least) { best = to; least = off }
  }
  return best
}

// 次の席。前後は1列、左右は約 2 m ずつ。階の端の列まで来たら、となりの階へ続く。ブロックの端まで来たら、となりのブロックへ続く。通路や出入口は飛び越える。動けなければ null。
export function next(stadium, seat, go) {
  const { block, row, t } = seat, here = stadium.eye(seat)
  if (go === 'front' || go === 'back') {
    const at = centered(stadium, seat).t
    const way = go === 'front' ? -1 : 1, list = stadium.rows(block, at), to = list[list.indexOf(row) + way]
    if (to === undefined) return across(stadium, seat, way)
    return centered(stadium, stadium.changeRow?.(seat, to) ?? { block, row: to, t: at })
  }
  const side = go === 'left' ? 1 : -1
  if (stadium.along) return stadium.along(seat, side)
  const width = b => stadium.width(b, row), sit = (block, t) => ({ block, row: nearestRow(stadium, { block, row, t }), t })
  // 列の数や席の切れ目がちがうブロックへ移ると、いちばん近い椅子が、押した側と逆にあることがある。
  const beyond = (seat, far) => { const there = stadium.eye(seat); return distance(there, here) > far && toRight(here, there) * side < 0 }
  // 押した側に、同じ列か、そのすぐ前後の列が無いときは、となりのブロックの同じ列へ。それも無ければ、離れた列へ移る。
  const instead = far => { const other = far && stadium.beside(block, side), over = other && seatIn(stadium, { block: other, row, t: +(side < 0) }); return over && Math.abs(over.row - row) <= 1 && beyond(over, 1) ? over : far }
  let to = block, at = t, spare = null
  for (let n = 0; n < 12; n++) {
    at += side * 2 / width(to)
    if (at < 0 || at > 1) {
      if (spare) return instead(spare)
      const over = (at < 0 ? -at : at - 1) * width(to), other = stadium.beside(to, side)
      // スタンドの端。残りが 2 m より短ければ、いちばん端の席まで。
      if (!other) { const end = sit(to, +(side > 0)); return beyond(end, 0.3) ? end : null }
      to = other; at = Math.min(1, over / width(to)); if (side < 0) at = 1 - at
    }
    const found = sit(to, at)
    if (!beyond(found, 1)) continue
    if (Math.abs(found.row - nearest(rowsOf(stadium, to), row)) <= 1) return found
    spare ??= found
  }
  return instead(spare)
}
