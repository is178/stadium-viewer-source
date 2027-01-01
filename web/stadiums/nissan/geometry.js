import stadium from '../../../data/stadium.json' with { type: 'json' }

export { stadium }

const degrees = 180 / Math.PI

// 最前列の平面形は、4つの円弧。辺（main、back）はゆるく、端（north、south）はきつく曲がる。
// 客席の列も屋根の縁も、同じ中心のまま半径だけを変えた弧の上に並ぶ。offset は、最前列から外への距離。
// wide は、両端だけを外へ広げる長さ（屋根の平面形に使う）。
function planOfArcs(d, main, back, wide = 0) {
  const half = d.pitch_length / 2, R = d.bowl_side_arc_radius
  const ends = { north: { a: half + d.goal_line_to_front_row_north + wide, R: d.bowl_end_arc_radius_north + wide },
    south: { a: half + d.goal_line_to_front_row_south + wide, R: d.bowl_end_arc_radius_south + wide } }
  const { north, south } = ends, cx = (north.a - south.a) / 2
  const arcs = { north: { cx: north.a - north.R, cy: 0, R: north.R }, south: { cx: south.R - south.a, cy: 0, R: south.R },
    back: { cx, cy: back - R, R }, main: { cx, cy: R - main, R } }
  return { ends, arcs, main, back, a: Math.max(north.a, south.a) }
}

// 四隅で、端と辺の弧が交わる点。
function meet({ arcs }, end, side, offset) {
  const a = arcs[end], b = arcs[side], r = a.R + offset, q = b.R + offset, way = end === 'north' ? 1 : -1
  const dx = b.cx - a.cx, dy = b.cy - a.cy, l = Math.hypot(dx, dy), k = (l * l + r * r - q * q) / (2 * l), h = Math.sqrt(r * r - k * k) * way * Math.sign(-dy)
  return { x: a.cx + (k * dx - h * dy) / l, y: a.cy + (k * dy + h * dx) / l }
}

// 4つのスタンドの範囲。原点から四隅への向き（offset の輪で）で分ける。
function rangesOf(plan, offset = 0) {
  const angle = (end, side) => { const p = meet(plan, end, side, offset); return Math.atan2(p.y, p.x) }, turn = 2 * Math.PI
  const nm = angle('north', 'main'), nb = angle('north', 'back'), sb = angle('south', 'back'), sm = angle('south', 'main') + turn
  return { north: [nm, nb], back: [nb, sb], south: [sb, sm], main: [sm, nm + turn] }
}

export function buildModel(stadiumJson) {
  const d = Object.fromEntries(Object.entries(stadiumJson.dims).map(([key, dim]) => [key, dim.value]))
  const halfLength = d.pitch_length / 2, halfWidth = d.pitch_width / 2
  const main = halfWidth + d.touchline_to_front_row_main, back = halfWidth + d.touchline_to_front_row_back
  const plan = planOfArcs(d, main, back)
  const tiers = {
    1: { rows: d.tier1_rows, depth: d.tier1_row_depth, riser: d.tier1_riser, rearRiser: d.tier1_riser_rear, climb: d.tier1_cross_aisle_rise,
      changeRow: d.tier1_slope_change_row, aisle: d.tier1_cross_aisle_width, step: d.tier1_cross_aisle_step, height: d.tier1_front_row_height, setback: d.tier1_front_row_setback },
    2: { rows: d.tier2_rows, depth: d.tier2_row_depth, riser: d.tier2_riser, rearRiser: d.tier2_riser, climb: d.tier2_riser,
      changeRow: d.tier2_slope_change_row, aisle: d.tier2_cross_aisle_width, step: d.tier2_cross_aisle_step, height: d.tier2_front_row_height, setback: d.tier2_front_row_setback }
  }
  const model = { d, ...plan, ranges: rangesOf(plan), halfLength, halfWidth, tiers, layout: stadiumJson.layout }
  // 屋根の平面形。両端の縁は、メインとバックの縁より外にある。スタンドの範囲も、屋根の縁の四隅で分ける。
  const roof = planOfArcs(d, main, back, d.roof_inner_edge_setback_end - d.roof_inner_edge_setback)
  model.roof = { ...model, ...roof, ranges: rangesOf(roof, d.roof_inner_edge_setback) }
  return model
}

export const model = buildModel(stadium)

// 客席の横の位置 value。辺（main、back）は最前列での x（m、北が正）、端（north、south）は弧の中心からの角度（度、バック側が正）。
// どちらも弧の中心から放射状に伸びる線を表す。place は、その線が最前列から offset だけ外の弧と交わる点。across はその逆。
export function place(model, side, value, offset) {
  const { cx, cy, R } = model.arcs[side], r = R + offset
  if (side in model.ends) return { x: cx + (side === 'north' ? r : -r) * Math.cos(value / degrees), y: cy + r * Math.sin(value / degrees) }
  const s = (value - cx) / R
  return { x: cx + r * s, y: cy + (side === 'back' ? r : -r) * Math.sqrt(1 - s * s) }
}
export function across(model, side, p) {
  const { cx, cy, R } = model.arcs[side], x = p.x - cx, y = p.y - cy
  return side in model.ends ? Math.atan2(y, Math.abs(x)) * degrees : cx + R * x / Math.hypot(x, y)
}

// 四隅で隣の面とぶつかる所の、横の位置。
export function reach(model, side, sign, offset) {
  const arc = side in model.ends
  return across(model, side, meet(model, arc ? side : sign < 0 ? 'south' : 'north', arc ? sign < 0 ? 'main' : 'back' : side, offset))
}

// 客席を縦に切る線。at(offset) は、最前列から offset だけ外の輪と交わる点で、四隅では隣の面とぶつかる線で止まる。
export function station(model, side, value) {
  const sign = Math.sign(value) || 1
  return { side, value, at(offset) {
    const edge = reach(model, side, sign, offset)
    return place(model, side, sign > 0 ? Math.min(value, edge) : Math.max(value, edge), offset)
  } }
}

// 屋根を縦に切る線。前の縁は屋根の平面形に、後ろの端は2階の最後列の後ろに沿わせ、その間をまっすぐ結ぶ。
export function roofStation(model, side, value) {
  const { d, tiers: { 2: up } } = model, front = station(model.roof, side, value), rear = station(model, side, value)
  const start = d.roof_frame_setback, end = rowOffset(up, up.rows - 1) + up.depth / 2, b = rear.at(end)
  return { side, value, end, at(offset) {
    if (offset <= start) return front.at(offset)
    const a = front.at(start), k = (offset - start) / (end - start)
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }
  } }
}

// 照明の群れの横の位置と、段ごとの高さ（屋根の縁から何 m 下か）。辺は等間隔、端は四隅の近くに2つずつ。四隅の近くの群れは3段。
export function lampGroups(model) {
  const { setback, centre, pitch, rows, corner_rows, end_gaps } = model.layout.lamps, out = []
  for (const side of ['main', 'back']) for (let k = -8; k <= 8; k++) out.push([side, centre + pitch * k, Math.abs(k) > 6 ? corner_rows : rows])
  for (const side of ['north', 'south']) for (const s of [-1, 1]) for (const gap of end_gaps)
    out.push([side, reach(model.roof, side, s, setback) - s * gap / (model.roof.ends[side].R + setback) * degrees, corner_rows])
  return out
}

// 縦の通路（階段）の位置。1階だけ違う側があり、両ゴール裏の1階は、横通路の前と後ろでも違う。row は列（0 始まり）。
export function stairs(model, tier, side, row = 0) {
  const { aisles } = model.layout
  return tier === 1 && (row >= model.tiers[1].changeRow && aisles[side + '_tier1_rear'] || aisles[side + '_tier1']) || aisles[side]
}

// 1周を、通路の両端と間の点で切った線の並び。北の西の角から、バック、南、メインと回る。aisle は、次の線までが通路かどうか。
export function stations(model, tier, between = 2, line = station) {
  const width = model.layout.aisle_width, all = []
  for (const side of ['north', 'back', 'south', 'main']) {
    const arc = side === 'north' || side === 'south', way = side === 'north' || side === 'main' ? 1 : -1
    const half = width / 2 / (arc ? (model.ends[side].R + model.tiers[tier].setback + 13) / degrees : 1)
    const edge = arc ? 60 : 120, cuts = [[-edge, false]]
    for (const v of stairs(model, tier, side)) cuts.push([v - half, true], [v + half, false])
    cuts.push([edge, false])
    if (way < 0) cuts.reverse().forEach((c, i, a) => { c[1] = i + 1 < a.length && a[i + 1][1] })
    cuts.forEach(([v, aisle], i) => {
      const next = cuts[i + 1]?.[0], n = aisle || next === undefined ? 1 : between
      for (let k = 0; k < n; k++) all.push(Object.assign(line(model, side, next === undefined ? v : v + (next - v) * k / n), { aisle }))
    })
  }
  return all
}

// 横の位置の 1（辺は 1 m、端は 1 度）が、最前列から offset の所で何 m になるか。
export const metres = (model, side, offset) => { const { R } = model.arcs[side]; return side in model.ends ? (R + offset) / degrees : (R + offset) / R }

// 四隅の、グラウンドへの出入口。メイン側は屋根の付いた幅 11 m の口、バック側は屋根の無い幅 4.6 m の通路。
export const gates = (model, side) => (model.layout.gates[side] ?? []).map(v => v < 0 ? { v, kind: 'gate', wide: 11, r1: 13 } : { v, kind: 'passage', wide: 4.6, r1: 8 })

// 2階の横通路の後ろの柵。通路と通路の間ごとに、高さと、柵のすぐ後ろの列 first（0 始まり）が違う。
// L は低く、H は1列ぶん高い（その列の席は無い）。P は両ゴール裏の中央の台で、柵の面は H と同じ。offset は柵の面、z は柵のすぐ後ろの床。
export function fences(model, side) {
  const list = stairs(model, 2, side), t = model.tiers[2]
  const one = (v0, v1, kind) => { const first = t.changeRow + (kind === 'L' ? 0 : 1); return { v0, v1, kind, first, offset: rowOffset(t, first) - 0.6, z: rowZ(t, first) } }
  return [...model.layout.fences[side]].flatMap((kind, i) => {
    const [a, b] = [list[i], list[i + 1]], mid = (a + b) / 2
    return kind !== 'M' ? one(a, b, kind) : mid < 0 ? [one(a, mid, 'H'), one(mid, b, 'L')] : [one(a, mid, 'L'), one(mid, b, 'H')]
  })
}

// 柱の間隔（後ろの端で約 10.4 m）を 1 と数えた、横の位置。柱は k + 0.5 の所に立つ。
export const bays = (model, side, k) => side in model.ends ? 10.4 * k / metres(model, side, 43) : 1.35 + 10.4 * k
// 四隅で隣の面とぶつかる所を、gap m 手前で越えているか。
export const beyond = (model, side, v, offset, gap) => Math.abs(v) > Math.abs(reach(model, side, Math.sign(v) || 1, offset)) - gap / metres(model, side, offset)

export const PILLAR = { row: 24, radius: 0.43, lean: 0.243, clear: 2.4 }
export const pillars = (model, side) => Array.from({ length: 24 }, (_, i) => ({ k: i - 1, v: bays(model, side, i - 11.5) }))
  .filter(({ v }) => !beyond(model, side, v, rowOffset(model.tiers[2], PILLAR.row), side in model.ends ? -1 : 0.8) && !(side in model.ends && Math.abs(v) < 5.6))
export const pillarTone = (side, k) => (side === 'north' && k > 10 ? 38 - k : side === 'south' && k < 11 ? 11 - k : k + 2) % 3
export const loft = ({ d, tiers: { 2: t } }) => ({ edge: d.tier2_ceiling_edge_setback, low: d.tier2_ceiling_edge_height, bend: d.tier2_ceiling_bend_setback, top: d.tier2_window_top_height, wall: d.tier2_window_setback, sill: d.tier2_window_top_height - d.tier2_window_height,
  end: rowOffset(t, t.rows - 1) + t.depth / 2, floor: rowZ(t, t.rows - 1) - 0.15 })

// 席を置けない所。{ v0, v1, r0, r1 } は横の範囲と列（0 始まり、r1 を含む）。横は place と同じ単位。
export function holes(model, tier, side) {
  const { layout, layout: { main_rear: rear } } = model, out = [], t = model.tiers[tier], width = tier === 1 ? 3.1 : 3.4
  const half = (w, row) => w / 2 / metres(model, side, rowOffset(t, row))
  for (const v of layout.entrances['tier' + tier][side]) {
    const h = half(width, tier === 1 ? 22 : 14)
    out.push({ kind: 'door', v0: v - h, v1: v + h, r0: t.changeRow, r1: tier === 1 ? 26 : 16 })
    // 2階の出入口の正面の、手すりの下の淡い板。席はふさがない。
    if (tier === 2) { const w = half(5, 13); out.push({ kind: 'apron', v0: v - w, v1: v + w, r0: 99, r1: -1 }); continue }
    const list = stairs(model, 1, side), w = half(layout.aisle_width, 16), wide = half(9, 16)
    out.push({ kind: 'landing', v0: Math.max(v - wide, ...list.filter(a => a < v).map(a => a + w)), v1: Math.min(v + wide, ...list.filter(a => a > v).map(a => a - w)), r0: 16, r1: 17 })
  }
  if (tier === 1) for (const { v, kind, wide, r1 } of gates(model, side)) out.push({ kind, v0: v - half(wide, 0), v1: v + half(wide, 0), r0: 0, r1 })
  if (tier === 1 && side === 'main') out.push({ kind: 'tunnel', v0: -6.5, v1: 10.5, r0: 0, r1: 2 },
    // 中央の後ろは27列目まで。濃い紺の席は、前の壁のすぐ後ろと、机が並ぶ所にも席が無い。
    { kind: 'walk', v0: rear.range[0], v1: rear.range[1], r0: rear.last_row, r1: t.rows - 1 }, { kind: 'desk', v0: rear.wall[0], v1: rear.wall[1], r0: t.changeRow, r1: t.changeRow }, { kind: 'desk', v0: rear.desks[0], v1: rear.desks[1], r0: 24, r1: 26 })
  if (tier === 2) {
    // 柵が高い所には、14列目が無い。低い所でも、階段の足もとの踊り場から下りる段の所には席が無い。
    const h = half(layout.aisle_width, 17)
    for (const { v0, v1, kind } of fences(model, side)) if (kind !== 'L') out.push(kind === 'P' ? { kind: 'stage', v0: v0 + h, v1: v1 - h, r0: 13, r1: 28 } : { kind: 'high', v0, v1, r0: 13, r1: 13 })
    for (const v of stairs(model, 2, side)) out.push({ kind: 'steps', v0: v - half(2.3, 13), v1: v + half(2.3, 13), r0: 13, r1: 13 })
  }
  if (tier === 2) { const w = half(PILLAR.clear, PILLAR.row), put = v => out.push({ kind: 'pillar', v0: v - w, v1: v + w, r0: PILLAR.row, r1: t.rows - 1 })
    for (const { v } of pillars(model, side)) put(v)
    // 四隅の境目の柱は、隣のメインとバックの端の席もふさぐ。
    if (!(side in model.ends)) for (const end of ['north', 'south']) for (const { k, v } of pillars(model, end)) if (k < 0 && side === 'main' || k > 21 && side === 'back') put(across(model, side, place(model, end, v, rowOffset(t, PILLAR.row)))) }
  if (tier === 2 && side === 'main') {
    // ガラス張りの部屋の階。両脇は、前の列ほど外へ広がる斜めの壁が立つ。
    const [x0, x1] = layout.boxes
    out.push({ kind: 'box', v0: x0, v1: x1, r0: 0, r1: 8 })
    // いちばん前の列は、壁が目の前に来る2席ぶんも空ける。
    for (const [r, w] of [[0, 5.5], [1, 4.4], [3, 2.8], [6, 1.2]]) out.push({ kind: 'box', v0: x0 - w, v1: x0, r0: r, r1: r ? r - r % 3 + 2 : 0 }, { kind: 'box', v0: x1, v1: x1 + w, r0: r, r1: r ? r - r % 3 + 2 : 0 })
  }
  if (tier === 2 && side in model.ends) {
    // 両ゴール裏のブロックは28列まで。29段目は床だけで、席は無い。
    const last = model.d.tier2_rows_side, v = stadium.blocks.items.filter(b => b.tier === 2 && b.stand === side).flatMap(b => [b.from, b.to]).map(a => across(model, side, ringPoint(model, a / degrees, rowOffset(t, last))))
    out.push({ kind: 'short', v0: Math.min(...v), v1: Math.max(...v), r0: last, r1: t.rows - 1 })
  }
  if (tier === 2 && side in model.ends) out.push({ kind: 'screen', v0: -layout.screen_half_angle[side], v1: layout.screen_half_angle[side], r0: layout.screen_rows, r1: 28 })
  return out
}

// メイン1階の中央の、2席ずつに分かれた白い席の横の範囲。
export const pairs = ({ layout: { main_rear: { pairs: { from, pitch, width, count } } } }) => Array.from({ length: count }, (_, k) => ({ v0: from + k * pitch, v1: from + k * pitch + width }))
// 白い席のある所か。
export const paired = (model, tier, side, row) => tier === 1 && side === 'main' && row >= model.tiers[1].changeRow

// その列で、四隅の線の手前に通路が収まるか。収まらない列では、隅まで席が続く。ends は席を並べる端、half は通路の幅の半分（どちらも横の位置の単位）。
function benchEnds(model, tier, side, row) {
  const offset = rowOffset(model.tiers[tier], row), m = metres(model, side, offset), end = (tier === 1 ? CORNER : 0.35) / m
  return { half: model.layout.aisle_width / 2 / m, low: reach(model, side, -1, offset - 0.5) + end, high: reach(model, side, 1, offset - 0.5) - end }
}
export function fits(model, tier, side, row, v) {
  const { half, low, high } = benchEnds(model, tier, side, row)
  return v - half > low && v + half < high
}

// 1つの列の、通路と通路の間ごとの席のかたまり。count 席が v0 から v1 まで等間隔に並び、gaps の所は抜ける。
export function bench(model, tier, side, row, cut = holes(model, tier, side)) {
  const m = metres(model, side, rowOffset(model.tiers[tier], row)), { half: h, low, high } = benchEnds(model, tier, side, row), out = []
  const pitch = tier === 1 && side in model.ends ? SEAT.close : SEAT.pitch
  const edges = [low - h, ...stairs(model, tier, side, row).filter(v => fits(model, tier, side, row, v)), high + h], twos = paired(model, tier, side, row) && row < model.layout.main_rear.last_row ? pairs(model) : []
  if (twos.length) cut = [...cut, { v0: twos[0].v0 - 1, v1: twos.at(-1).v1 + 0.1, r0: row, r1: row }]
  for (let i = 0; i + 1 < edges.length; i++) {
    const v0 = edges[i] + h, v1 = edges[i + 1] - h, count = Math.floor((v1 - v0) * m / pitch)
    if (count > 0) out.push({ bay: i, v0, v1, count, gaps: cut.filter(c => row >= c.r0 && row <= c.r1 && c.v1 > v0 && c.v0 < v1) })
  }
  twos.forEach((p, i) => out.push({ bay: 40 + i, ...p, count: 2, gaps: [] }))
  return out
}
// 1階の四隅で、隣の面とぶつかる線に沿った階段の、片側の幅。
export const CORNER = 0.55
// 椅子の間隔。両ゴール裏の1階は狭い（p05s の5列とも 0.46 m）。
export const SEAT = { pitch: 0.485, close: 0.465, back: 0.17, origin: -0.28 }

// 列の床の高さと、列の中央までの距離。row は 0 始まり。横通路より後ろの列は、通路の段差のぶん高く、通路の幅だけ後ろにある。
export function rowZ(t, row) {
  return row < t.changeRow ? t.height + row * t.riser : t.height + (t.changeRow - 1) * t.riser + t.climb + t.step + (row - t.changeRow) * t.rearRiser
}
export const rowOffset = (t, row) => t.setback + row * t.depth + (row >= t.changeRow ? t.aisle : 0)
// 横通路の床。前の端、後ろの端、高さ。前の列より1段高い。
export const crossAisle = t => ({ front: rowOffset(t, t.changeRow - 1) + t.depth / 2, back: rowOffset(t, t.changeRow) - t.depth / 2, z: rowZ(t, t.changeRow - 1) + t.climb })

// 原点からの向き angle の線が、最前列から offset だけ外の輪と交わる点。
export function ringPoint(model, angle, offset = 0, z = 0) {
  const u = Math.cos(angle), v = Math.sin(angle)
  const hit = side => { const { cx, cy, R } = model.arcs[side], t = cx * u + cy * v; return t + Math.sqrt(t * t + (R + offset) ** 2 - cx * cx - cy * cy) }
  const r = Math.min(hit(u < 0 ? 'south' : 'north'), hit(v < 0 ? 'main' : 'back'))
  return { x: r * u, y: r * v, z }
}

// 点 (x, y) が、最前列から外へ何 m 離れているか。内側は負。
export function offsetOf(model, x, y) {
  const away = side => { const { cx, cy, R } = model.arcs[side]; return Math.hypot(x - cx, y - cy) - R }
  return Math.max(away(x < 0 ? 'south' : 'north'), away(y < 0 ? 'main' : 'back'))
}

// 向き angle がどのスタンドに入るかと、そのスタンドの中での位置 u（中央が 0、両端が -1 と 1）。
export function standAt(model, angle) {
  const full = 2 * Math.PI
  for (const [stand, [start, end]] of Object.entries(model.ranges)) {
    const offset = ((angle - start) % full + full) % full
    if (offset <= end - start) return { stand, u: 2 * offset / (end - start) - 1 }
  }
}

// 大型ビジョンの四隅（左上、右上、左下、右下の順ではなく、y の小さい側から）。end は 'north' か 'south'。
export function screenCorners(model, end) {
  const d = model.d, sign = end === 'north' ? 1 : -1
  const x = sign * (model.ends[end].a + d.screen_setback), y = d.screen_width / 2
  return [[x, -y, d.screen_top_height], [x, y, d.screen_top_height], [x, -y, d.screen_bottom_height], [x, y, d.screen_bottom_height]]
}

// 屋根の内側の縁が空を切る高さ。各スタンドの中央が高く、四隅が低い。angle は原点からの向き。
export function roofEdgeZ(model, angle) {
  const { stand, u } = standAt(model.roof, angle), d = model.d
  const group = stand === 'main' || stand === 'back' ? 'side' : 'end', a = Math.abs(u)
  const mid = d[`roof_edge_height_${group}_mid`], half = d[`roof_edge_height_${group}_half`]
  // 中央・中間・四隅の3点を通る、中央で水平ななめらかな線。
  const p = half - mid, q = d.roof_edge_height_corner - mid, b = (16 * p - q) / 3
  return mid + a * a * (b + (q - b) * a * a)
}

// 自分の席の頭上にかぶさる屋根の、骨組みの下の前の縁の高さ。
export const roofFrameZ = (model, angle) => roofEdgeZ(model, angle) - model.d.roof_frame_drop

// メイン2階の中央には、前の 9 列の代わりに、ガラス張りの部屋の階がある。その範囲だけ、断面が違う。
export const BOX_ROWS = 9
export const boxed = (model, side, x) => side === 'main' && x > model.layout.boxes[0] && x < model.layout.boxes[1]

// 断面の面。[名前, 距離0, 高さ0, 距離1, 高さ1]。距離は最前列から外へ、高さは数か、向きから高さを返す関数。
// lowShell は1階の前と後ろ、shell は2階の裏と後ろ、roofShell は屋根（roofStation の線に沿わせる）。box は、部屋の階の範囲。
export function lowShell(model) {
  const { d, tiers: { 1: low } } = model, wall = low.setback - low.depth / 2, lowEnd = rowOffset(low, low.rows - 1) + low.depth / 2, lowZ = rowZ(low, low.rows - 1)
  // 1階の前の壁は、グラウンドより低い通路から立ち上がる。通路の深さは写真に写らないので仮の値。
  const moat = wall - d.tier1_moat_width, deep = -2, curb = d.tier1_wall_top_height
  return [['moat', moat, 0, moat, deep], ['moat', moat, deep, wall, deep], ['wall', wall, deep, wall, curb], ['wall', wall, curb, wall + 0.2, curb], ['wall', wall + 0.2, curb, wall + 0.2, low.height],
    ['floor', lowEnd, lowZ, lowEnd + 7, lowZ]]
}
export function roofShell(model) {
  const { d } = model, end = roofStation(model, 'back', 0).end
  const top = a => roofEdgeZ(model, a), truss = a => top(a) - d.roof_front_truss_height, frame = a => roofFrameZ(model, a)
  return [['under', end, a => frame(a) - 1.1, d.roof_frame_setback, frame],
    ['open', d.roof_frame_setback, frame, d.roof_inner_edge_setback, truss], ['truss', d.roof_inner_edge_setback, truss, d.roof_inner_edge_setback, top]]
}
// 2階の床の裏の高さ。段の内側の角より 0.22 m 低い線。bend は、前の縁と同じ高さの平らな所の終わり。
export function deckBottom(model, offset) {
  const up = model.tiers[2], slope = up.riser / up.depth, base = model.d.tier2_band_bottom_height, at = up.setback + up.depth / 2, z = up.height - 0.22
  return { z: Math.max(base, z + (offset - at) * slope), bend: at - (z - base) / slope }
}
export function shell(model, box = false) {
  const { d, tiers } = model, [low, up] = [tiers[1], tiers[2]]
  const lowEnd = rowOffset(low, low.rows - 1) + low.depth / 2, lowZ = rowZ(low, low.rows - 1)
  const lip = d.tier2_front_edge_setback, base = d.tier2_band_bottom_height, back = lowEnd + 4.5
  const upFront = up.setback - up.depth / 2, l = loft(model)
  // 天井は、前の縁から少し平らに続き、2階の段のすぐ下を通って後ろへ上がる。
  const bend = deckBottom(model, 0).bend, slab = deckBottom(model, back).z
  const o = d.tier2_box_edge_setback, h = d.tier2_box_bottom_height, high = h + 0.9, rear = rowOffset(up, BOX_ROWS) - up.depth / 2, sill = rowZ(up, BOX_ROWS) + 0.1
  const middle = box ? [['rear', back, lowZ, back, high], ['ceiling', back, high, o + 2.2, high], ['ceiling', o + 2.2, high, o + 2.2, h], ['soffit', o + 2.2, h, o, h],
    ['front', o, h, o, h + 0.4], ['ledge', o, h + 0.4, o + 1.5, h + 0.65], ['awning', o + 1.5, h + 0.65, o + 2.4, h + 1.8], ['ledge', o + 2.4, h + 1.8, o + 2.6, h + 2.1],
    ['lounge', o + 2.6, h + 2.1, o + 2.6, h + 3.45], ['eave', o + 2.6, h + 3.45, o + 2.8, h + 3.95], ['hood', o + 2.8, h + 3.95, rear - 0.4, sill], ['ledge', rear - 0.4, sill, rear, sill]]
    : [['rear', back, lowZ, back, slab], ['ceiling', back, slab, bend, base], ['ceiling', bend, base, lip, base], ['band', lip, base, lip, d.tier2_band_top_height], ['ledge', lip, d.tier2_band_top_height, lip + 0.35, d.tier2_band_top_height], ['ledge', lip + 0.35, d.tier2_band_top_height, lip + 0.35, up.height], ['deck', lip + 0.35, up.height, upFront, up.height]]
  return [...middle,
    // 最後列の後ろは、1段低い通路と、窓のある壁。頭上は、窓の上から水平に続く低い天井が、途中から前へ下がり、白い壁の下の縁に付く。
    ['floor', l.end, l.floor, l.wall, l.floor], ['rear', l.wall, l.floor, l.wall, l.sill], ['window', l.wall, l.sill, l.wall, l.top],
    ['loft', l.wall, l.top, l.bend, l.top], ['loft', l.bend, l.top, l.edge, l.low], ['fascia', l.edge, l.low, l.edge, a => roofFrameZ(model, a) - 0.6]]
}

export function addressFor(model, seat, along = seat.along) {
  const last = model.tiers[seat.tier].rows - 1, [start, end] = model.ranges[seat.stand]
  return { stand: seat.stand, tier: seat.tier,
    row: {front: skipped(model, seat.stand, seat.tier, start + along * (end - start)), mid: Math.round(last / 2), back: last}[seat.row], along }
}

// 原点からの向き angle の席で、前に無い列の数。メイン2階の中央は、部屋の階のぶんだけ無い。
const skipped = (model, stand, tier, angle) =>
  tier === 2 && boxed(model, stand, across(model, stand, ringPoint(model, angle, rowOffset(model.tiers[2], BOX_ROWS)))) ? BOX_ROWS : 0

export function seatEye(model, { stand, tier, row, along }) {
  const t = model.tiers[tier]
  const [start, end] = model.ranges[stand]
  return ringPoint(model, start + along * (end - start), rowOffset(t, row),
    rowZ(t, row) + model.d.eye_height_seated)
}

export function targetsFor(model, eye) {
  const { halfLength, halfWidth } = model
  return {
    near: { x: Math.min(halfLength, Math.max(-halfLength, eye.x)),
      y: eye.y < -1e-9 ? -halfWidth : halfWidth, z: 0 },
    centre: { x: 0, y: 0, z: 0 },
    far: { x: eye.x > 1e-9 ? -halfLength : halfLength, y: 0, z: 0 }
  }
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
}

export function visualAngleDeg(size, distance) {
  return 2 * Math.atan(size / (2 * distance)) * degrees
}

// ブロックのページを開いたときと、シェアの絵で使う列。通路の手すりや、出入口の壁が、すぐ前に来ない列を選んである。
export const openRow = block => block.tier === 2 || ['N16', 'S11'].includes(block.code) ? 22 : 16

// ブロックの中の席。t はブロックの幅の中での位置で、0 が from 側、1 が to 側。
// 番号の替わる所は、四隅の折れ目よりゴール裏に寄っているので、along は 0〜1 の外に出ることがある。
export function blockAddress(model, block, row, t = 0.5) {
  const [start, end] = model.ranges[block.stand]
  const turn = 2 * Math.PI, middle = (start + end) / 2
  // N13 と N23 は 0 度をまたぐ。
  const angle = (block.from + t * (((block.to - block.from) % 360 + 360) % 360)) / degrees
  const offset = ((angle - middle) % turn + turn + Math.PI) % turn - Math.PI
  return { stand: block.stand, tier: block.tier, row, along: 0.5 + offset / (end - start) }
}

const turn = degreesValue => ((degreesValue % 360) + 360) % 360

// ブロックの中の位置 t で、席がある最初の列（1始まり）。
export const firstRow = (model, block, t = 0.5) =>
  skipped(model, block.stand, block.tier, (block.from + t * turn(block.to - block.from)) / degrees) + 1

// ブロックの中の位置 t の、横の位置（place と同じ単位）。row は列（0 始まり）。
const valueAt = (model, block, t, row) => across(model, block.stand,
  ringPoint(model, (block.from + t * turn(block.to - block.from)) / degrees, rowOffset(model.tiers[block.tier], row)))

// ブロックの中の位置 t で、席がある最後の列。両ゴール裏の2階の中央は、大型ビジョンがあるので後ろの列が無く、まん中は台があるので13列まで。
export function rowsIn(model, block, t = 0.5) {
  if (block.tier === 1 || !(block.stand in model.ends)) return model.tiers[block.tier].rows
  const { screen_rows: short, screen_half_angle: half } = model.layout, v = valueAt(model, block, t, short)
  if (fences(model, block.stand).some(f => f.kind === 'P' && v > f.v0 && v < f.v1)) return model.tiers[2].changeRow
  return Math.abs(v) < half[block.stand] ? short : model.d.tier2_rows_side
}

// メイン1階の中央の、27列目より後ろの、暗い通路と淡い灰色の壁を分ける仕切りの、横の位置。
export const PARTITION = -24
// 1つの列で座れる、横の位置の並び。メイン1階の中央の28〜31列は、3Dでは床と壁だが、座席図にはあるので、仕切りのすぐ横を除いて、席があるものとして数える。
const seatRows = new WeakMap()
function seatsIn(model, tier, side, row) {
  if (!seatRows.has(model)) seatRows.set(model, new Map())
  const kept = seatRows.get(model), key = [tier, side, row].join()
  if (!kept.has(key)) kept.set(key, bench(model, tier, side, row, holes(model, tier, side).map(c => c.kind === 'walk' ? { v0: PARTITION - 0.6, v1: PARTITION + 0.6, r0: 29, r1: c.r1 } : c)).flatMap(({ v0, v1, count, gaps }) =>
    Array.from({ length: count }, (_, i) => v0 + (i + 0.5) / count * (v1 - v0)).filter(u => !gaps.some(g => u > g.v0 && u < g.v1))))
  return kept.get(key)
}

// 同じ列の、いちばん近い席。3 m より遠ければ null。
function closest(model, { stand, tier, row, along }) {
  const [start, end] = model.ranges[stand], offset = rowOffset(model.tiers[tier], row)
  const p = ringPoint(model, start + along * (end - start), offset), away = side => { const { cx, cy, R } = model.arcs[side]; return Math.hypot(p.x - cx, p.y - cy) - R }
  const side = [p.x < 0 ? 'south' : 'north', p.y < 0 ? 'main' : 'back'].reduce((a, b) => away(a) > away(b) ? a : b), v = across(model, side, p)
  const seats = seatsIn(model, tier, side, row)
  const u = seats.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a, Infinity)
  return Math.abs(u - v) * metres(model, side, offset) > 3 ? null : { side, u, offset }
}

// 通路や出入口の真ん中ではなく、いちばん近い椅子の真ん中に寄せた席。hasRow が無いと答える所では、寄せない。
export function nearestSeat(model, address) {
  const [start, end] = model.ranges[address.stand], near = closest(model, address)
  if (!near) return address
  const q = place(model, near.side, near.u, near.offset), turn = 2 * Math.PI, middle = (start + end) / 2
  return { ...address, along: 0.5 + (((Math.atan2(q.y, q.x) - middle) % turn + turn + Math.PI) % turn - Math.PI) / (end - start) }
}

// ブロックの中の位置 t に、その列（1始まり）があるか。近くに椅子の無い所には無い。2階の14列目は、横通路の後ろの柵が高い所には無い。
export function hasRow(model, block, row, t = 0.5) {
  if (!closest(model, blockAddress(model, block, row - 1, t))) return false
  if (block.tier === 1 || row !== model.tiers[2].changeRow + 1) return true
  const v = valueAt(model, block, t, row - 1)
  return !fences(model, block.stand).some(f => f.kind === 'H' && v > f.v0 && v < f.v1)
}

// スタンドと横位置で表した席を、同じ階のブロックとその中の位置に直す。
export function blockSeatFor(model, blocks, address) {
  const [start, end] = model.ranges[address.stand]
  const angle = turn((start + address.along * (end - start)) * degrees)
  const block = blocks.find(b => b.tier === address.tier && turn(angle - b.from) <= turn(b.to - b.from))
  return { block, row: address.row + 1, t: turn(angle - block.from) / turn(block.to - block.from) }
}
