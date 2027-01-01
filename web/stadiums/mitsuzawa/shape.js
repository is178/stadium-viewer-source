import { blocks, corners, d, data, faceOf, faces, front, mainEnd, pitchOf, place, rowS, rowZ, slots, spread, tierOf, tiers, uOf, rearPosts } from './geometry.js'
import { buildPitchside } from './pitchside.js'

const { rear, ends, towers, screen, booth, poles } = data.layout
// 列の床の前の縁までの距離。前段と後段の間の横の通路は、F 列の床の奥から、G 列の床の前まで。
const treadS = (t, row) => rowS(t, row) - d.tread_front
const aisle = [treadS(tiers.bowl1, tiers.bowl1.last) + d.row_depth, treadS(tiers.bowl2, tiers.bowl2.first)]
const pipe = 0.043, bar = 0.048

// 名前の付いた四角形をためる道具。1つは { name, p: [4点] }。light.js が色を付けて描き、写真と合わせる道具も同じ形を読む。
// 列の床と段差だけは、作り込んだ3D（rows.js）が細かく作り直すので、どの面のどの列かを step に持つ。
// 壁は、下の左・下の右・上の右・上の左の順。床は、手前の左・手前の右・奥の右・奥の左の順（座って見た左右の逆）。
export function kit() {
  const out = [], quad = (name, ...p) => { const one = { name, p }; out.push(one); return one }, at = (v, s) => typeof v === 'function' ? v(s) : v, point = ([x, y, h = 0], z) => ({ x, y, z: h + z })
  // 面 f の上で、横が a から b まで（数か、距離 s から出す関数）の、壁・床・横に切った断面。
  const wall = (name, f, a, b, s, z0, z1) => quad(name, place(f, at(a, s), s, z0), place(f, at(b, s), s, z0), place(f, at(b, s), s, z1), place(f, at(a, s), s, z1))
  const floor = (name, f, a, b, s0, s1, z0, z1 = z0) => quad(name, place(f, at(a, s0), s0, z0), place(f, at(b, s0), s0, z0), place(f, at(b, s1), s1, z1), place(f, at(a, s1), s1, z1))
  const side = (name, f, u, s0, s1, low0, low1, top0, top1) => quad(name, place(f, at(u, s0), s0, low0), place(f, at(u, s1), s1, low1), place(f, at(u, s1), s1, top1), place(f, at(u, s0), s0, top0))
  const block = (name, f, a, b, s0, s1, z0, z1, top = name) => { wall(name, f, a, b, s0, z0, z1); wall(name, f, a, b, s1, z0, z1); side(name, f, a, s0, s1, z0, z0, z1, z1); side(name, f, b, s0, s1, z0, z0, z1, z1); floor(top, f, a, b, s0, s1, z1) }
  // 横の u から v までの厚みの壁。面 f に直角に立ち、上の縁が (s0, top0) から (s1, top1) へ傾く。rail があれば、その高さに手すりが付く。
  const fin = (name, f, u, v, s0, s1, low, top0, top1, rail = 0) => {
    for (const w of [u, v]) side(name, f, w, s0, s1, low, low, top0, top1)
    floor(name + 'Cap', f, u, v, s0, s1, top0, top1)
    for (const [s, z] of [[s0, top0], [s1, top1]]) wall(name, f, u, v, s, low, z)
    if (rail) side('steel', f, (u + v) / 2, s0, s1, top0 + rail - 0.05, top1 + rail - 0.05, top0 + rail, top1 + rail)
  }
  // 上から見た折れ線 [[x, y], …] に沿って立つ壁と、2本の折れ線の間の床。
  const strip = (name, line, z0, z1) => { for (let i = 1; i < line.length; i++) quad(name, point(line[i - 1], z0), point(line[i], z0), point(line[i], z1), point(line[i - 1], z1)) }
  const ribbon = (name, a, b, z = 0) => { for (let i = 1; i < a.length; i++) quad(name, point(a[i - 1], z), point(a[i], z), point(b[i], z), point(b[i - 1], z)) }
  return { out, quad, wall, floor, side, block, fin, strip, ribbon, at }
}

// スタンドと、その中にある物。
export function buildShape() {
  const tools = kit(), { out, quad, wall, floor, side, block, fin, strip, ribbon, at } = tools

  // 1つの段の、床と段差。holes は、出入口で抜ける横の範囲と列。
  const clear = (list, holes) => holes.reduce((left, h) => left.flatMap(([l, r]) => [[l, Math.min(r, h.a)], [Math.max(l, h.b), r]]).filter(([l, r]) => r - l > 0.01), list)
  function steps(kind, f, t, [a, b], from, to, below, holes = []) {
    for (let row = from; row <= to; row++) {
      const s = treadS(t, row), z = rowZ(t, row) + f.lift, low = row === t.first ? below : z - t.riser, here = holes.filter(h => row >= h.rows[0] && row <= h.rows[1])
      for (const [l, r] of here.length ? clear([[at(a, s), at(b, s)]], here) : [[a, b]]) { wall(kind + 'Riser', f, l, r, s, low, z).step = { f, t, row, low }; floor(kind + 'Tread', f, l, r, s, s + d.row_depth, z).step = { f, t, row } }
    }
  }
  const endOf = (t, row) => treadS(t, row) + d.row_depth
  // いちばん後ろの列のうしろの段。上は通路や壁の足もとで、椅子の影は、ほかの段と同じに落ちる。
  const behind = (kind, f, t, a, b, top) => { const low = rowZ(t, t.last); wall(kind + 'Riser', f, a, b, endOf(t, t.last), low, top).step = { f, t, row: t.last + 1, low } }
  // 椅子。続いた席のかたまりごとに、座面と、その前の面（座面の縁と、下の支えと影を1枚にまとめた物）。U 列だけは、後ろの白い壁の前にあって、下が暗く見えない。
  function chairs(block, name) {
    const f = faceOf(block), t = tierOf(block), thick = 0.3
    for (let row = block.rows[0]; row <= block.rows[1]; row++) {
      const s = rowS(t, row), z = rowZ(t, row) + f.lift + d.seat_height, w = pitchOf(block, row) / 2, short = row === tiers.bowl2.first && (block.stand === 'east' || block.stand === 'west') && !block.wedge, skirt = name + (t === tiers.bowl2 && row === t.last ? 'Last' : 'Front'), runs = []
      for (const { u, cut } of slots(block, row)) if (!cut) { const run = runs.at(-1); if (run && run[0] - u < w * 2.2) run[0] = u; else runs.push([u, u]) }
      for (const [a, b] of runs) { floor(name, f, a - w, b + w, s - (short ? 0.06 : 0.2), s + 0.2, z); wall(skirt, f, a - w, b + w, s - (short ? 0.06 : 0.2), z - thick, z) }
    }
  }
  // 出入口の横の範囲。席の抜ける所と同じ。
  const doorway = block => [...(block.cuts ?? []).filter(c => c.gate), ...(block.doors ?? [])].map(({ seats: [from, to], rows, gate }) => { const w = pitchOf(block) / 2; return { a: uOf(block, to) - w, b: uOf(block, from) + w, rows, gate } })
  const thick = d.fin_width

  ground(); main(); bowl(); corner(); between(); hut(); outside()
  for (const b of blocks) chairs(b, b.stand === 'main' ? 'navy' : 'blue')
  return out

  // 芝のまわりの赤茶色の帯。芝は 130 m × 74 m で、角が斜めに切れている。
  function ground() {
    const [x, y, cut] = [d.grass_length / 2, d.grass_width / 2, 3], p = (x, y, z) => ({ x, y, z })
    quad('track', p(front.west, front.main, -0.03), p(front.east, front.main, -0.03), p(front.east, front.back, -0.03), p(front.west, front.back, -0.03))
    for (const [a, b, half] of [[-y, y, x - cut], [-y + cut, y - cut, x]]) quad('grass', p(-half, a, -0.015), p(half, a, -0.015), p(half, b, -0.015), p(-half, b, -0.015))
    for (const i of [-1, 1]) for (const j of [-1, 1]) quad('grass', p(i * (x - cut), j * y, -0.015), p(i * x, j * (y - cut), -0.015), p(i * (x - cut), j * (y - cut), -0.015), p(i * (x - cut), j * (y - cut), -0.015))
  }

  function main() {
    const f = faces.main, { main1, main2 } = tiers, lo = s => mainEnd(-1, s), hi = s => mainEnd(1, s), last = d.main_rear_setback, half = d.main_end_wall_from
    // いちばん前の青い帯。中央では、その下がくぼんでいて（pitchside.js）、両端では、青い壁が地面まで続く。
    wall('band', f, lo, hi, 0, d.main1_wall_bottom, d.main1_wall_top)
    for (const [a, b] of [[lo, -half], [half, hi]]) wall('band', f, a, b, 0, 0, d.main1_wall_bottom)
    floor('bandCap', f, lo, hi, 0, 0.2, d.main1_wall_top); wall('mainInner', f, lo, hi, 0.2, main1.height, d.main1_wall_top - 0.08); wall('band', f, lo, hi, 0.2, d.main1_wall_top - 0.08, d.main1_wall_top)
    steps('main', f, main1, [lo, hi], 1, main1.last, main1.height)
    // 前段と後段の間の通路と、後段の前の白い壁。通路は、前段のいちばん後ろの列より1段高い。壁は、縦の通路と出入口の所で切れる。
    const walk = d.main_walk_height, wallS = d.main2_wall_setback, seatsS = treadS(main2, 1), [x0, x1] = [-d.booth_half_width, d.booth_half_width]
    const rear2 = blocks.filter(b => b.stand === 'main' && b.tier === 2), doors = rear2.flatMap(doorway)
    floor('mainTread', f, lo, hi, endOf(main1, main1.last), wallS, walk); behind('main', f, main1, lo, hi, walk)
    wall('mainRiser', f, lo, hi, wallS + 0.02, walk, main2.height)
    for (const [a, b] of clear([[lo(seatsS), hi(seatsS)]], doors)) floor('mainTread', f, a, b, wallS, seatsS, main2.height)
    steps('main', f, main2, [lo, hi], 1, 6, walk, doors)
    steps('main', f, main2, [lo, x0], 7, main2.last, 0); steps('main', f, main2, [x1, hi], 7, main2.last, 0)
    for (const [a, b] of [[lo, x0], [x1, hi]]) { const z = rowZ(main2, main2.last) + main2.riser; floor('mainTread', f, a, b, endOf(main2, main2.last), last, z); behind('main', f, main2, a, b, z) }
    for (const b of rear2) {
      const list = slots(b, 1), w = pitchOf(b) / 2, royal = b.from === 91, top = royal ? d.royal_wall_top : d.main2_wall_top
      const span = [b.to === 201 ? lo(wallS) : list.at(-1).u - w, b.from === 1 ? hi(wallS) : list[0].u + w]
      for (const [l, r] of clear([span], doorway(b))) { wall('mainWhite', f, l, r, wallS, walk, top); const rear = wallS + d.main2_wall_thick; floor('mainWhiteCap', f, l, r, wallS, rear, top); wall('mainWhite', f, l, r, rear, top - 0.13, top); floor('mainWhite', f, l, r, rear - 0.1, rear, top - 0.13); wall('mainInner', f, l, r, rear - 0.1, walk, top - 0.13); for (const u of [l, r]) side('mainWhite', f, u, wallS, rear - 0.1, walk, walk, top, top) }
      if (royal) floor('royal', f, ...span, wallS + d.main2_wall_thick, treadS(main2, 5), top - 0.9)
    }
    for (const { a, b, rows: [, row], gate } of doors) {
      const s = endOf(main2, row), top = rowZ(main2, row + 1) + 0.45, front = d.main2_wall_top
      for (const u of [a, b - thick]) fin('mainWhite', f, u, u + thick, wallS, s, walk, front, top)
      wall('mainDoor', f, a + thick, b - thick, s, walk, walk + d.gate_door_height); wall('mainWhite', f, a + thick, b - thick, s, walk + d.gate_door_height, top)
      wall('plate', f, (a + b) / 2 - 0.45, (a + b) / 2 + 0.45, s - 0.03, top - 1.15, top - 0.15).text = `メイン ${gate}`
    }
    // いちばん後ろの白い壁と手すり。放送の建物の所には無い。
    for (const [a, b] of [[lo, x0], [x1, hi]]) {
      wall('mainWhite', f, a, b, last, rowZ(main2, main2.last), d.main_rear_top); floor('mainWhiteCap', f, a, b, last, last + 0.2, d.main_rear_top)
      wall('rail', f, a, b, last - 0.03, d.main_rail_top - 0.086, d.main_rail_top); wall('rail', f, a, b, last - 0.03, d.main_rear_top, d.main_rear_top + 0.075)
      for (const x of rearPosts(a === x1 ? 1 : -1)) wall('rail', f, x - 0.0475, x + 0.0475, last - 0.03, rowZ(main2, main2.last) + main2.riser, d.main_rail_top - 0.03)
    }
    // 両端の斜めの壁。上の端は、いちばん前からいちばん後ろまで、まっすぐ上がる。
    const slope = s => d.main_side_front_top + (d.main_side_rear_top - d.main_side_front_top) * s / last
    for (const [end, way] of [[lo, -1], [hi, 1]]) {
      ends.side_under.reduce(([s0, z0], [s1, z1]) => { for (const u of [end, s => end(s) + way * thick]) side('mainSide', f, u, s0, s1, z0, z1, slope(s0), slope(s1)); return [s1, z1] }, [0, 0])
      floor('mainWhiteCap', f, end, s => end(s) + way * thick, 0, last, slope(0), slope(last)); wall('band', f, end, s => end(s) + way * thick, 0, 0, d.main1_wall_top); wall('mainSide', f, end, s => end(s) + way * thick, 0, d.main1_wall_top, slope(0))
      const post = s => end(s) + way * thick / 2, up = d.main_side_rail
      const meet = last * (d.main_rail_top - up - slope(0)) / (slope(last) - slope(0))   // 後ろの手すりの高さに届いたら、そこからは平ら
      side('rail', f, post, 0, meet, slope(0) + up - 0.07, d.main_rail_top - 0.07, slope(0) + up, d.main_rail_top); side('rail', f, post, meet, last, d.main_rail_top - 0.07, d.main_rail_top - 0.07, d.main_rail_top, d.main_rail_top)
      for (let s = 0; s < last; s += 1.2) side('rail', f, post, s, s + 0.07, slope(s), slope(s), slope(s) + up, slope(s) + up)
    }
    // 裏の通路の天井にあたる、スタンドの裏の面。
    ends.side_under.reduce(([s0, z0], [s1, z1]) => { floor('under', f, lo, hi, s0, s1, z0, z1); return [s1, z1] })
    // 後段の中央の後ろにある、放送の建物。
    const { booth_eave_setback: eave, booth_wall_setback: face, booth_rear_setback: rearS } = d, roof = s => d.booth_eave_top + (d.booth_rear_top - d.booth_eave_top) * (s - eave) / (rearS - eave)
    floor('mainTread', f, x0, x1, endOf(main2, 6), face, d.booth_floor); wall('mainRiser', f, x0, x1, endOf(main2, 6), rowZ(main2, 6), d.booth_floor)
    wall('booth', f, x0, x1, face, d.booth_floor, d.booth_window_bottom); wall('boothWindow', f, x0, x1, face, d.booth_window_bottom, d.booth_eave_bottom)
    floor('boothUnder', f, x0, x1, eave, face, d.booth_eave_bottom); wall('mainWhite', f, x0, x1, eave, d.booth_eave_bottom, d.booth_eave_top)
    floor('roof', f, x0, x1, eave, rearS, d.booth_eave_top, d.booth_rear_top)
    for (const x of [x0, x1]) { side('booth', f, x, face, rearS, d.booth_floor, d.booth_floor, roof(face), roof(rearS)); side('mainWhite', f, x, eave, face, d.booth_eave_bottom, d.booth_eave_bottom, roof(eave), roof(face)) }
    wall('booth', f, x0, x1, rearS, d.booth_floor, d.booth_rear_top); wall('door', f, ...booth.door, face - 0.03, d.booth_floor, d.booth_eave_bottom)
    block('mainWhite', f, ...booth.box.x, ...booth.box.s, d.booth_eave_top, booth.box.top)
    const { deck, boxes, masts } = booth; block('under', f, ...deck.x, deck.s[0] + 0.1, deck.s[1], d.booth_eave_top, deck.beam); block('mainWhite', f, ...deck.x, ...deck.s, deck.beam, deck.floor)
    for (const s of deck.s) { for (const z of [deck.rail, (deck.rail + deck.floor) / 2]) wall('steel', f, ...deck.x, s, z - 0.04, z); for (let i = 0; i <= 4; i++) { const x = deck.x[0] + (deck.x[1] - deck.x[0] - 0.04) * i / 4; wall('steel', f, x, x + 0.04, s, deck.floor, deck.rail) } }
    for (const [a, b, z] of boxes) block('mainWhite', f, a, b, eave + 0.1, eave + 0.55, z, d.booth_eave_bottom)
    for (const [a, b, z0, z1] of masts) block('mainWhite', f, a, b, booth.box.s[0], booth.box.s[0] + 0.3, z0, z1)
    buildPitchside(tools)
  }

  // バックと両サイド。
  function bowl() {
    const { bowl1, bowl2 } = tiers, walk = d.bowl_walk_height, flip = stand => rear[stand].map(({ y: [a, b = corners[stand].y], ...part }) => ({ a, b, ...part })), all = { last: bowl2.last, s: d.bowl_rear_setback, top: d.bowl_rear_top }
    const parts = { east: flip('east'), west: flip('west').map(({ a, b, ...part }) => ({ a: -b, b: -a, ...part })), back: [{ a: -corners.east.x, b: -corners.west.x, ...all }] }
    const fronts = { east: [d.east_front_end, d.east_front_far], west: [-d.west_front_far, -d.west_front_end], back: [-d.back_front_half, d.back_front_half] }
    for (const stand of ['east', 'back', 'west']) {
      const f = faces[stand], mine = blocks.filter(b => b.stand === stand && !b.wedge), [a, b] = fronts[stand], list = parts[stand], ends = [Math.min(a, ...list.map(p => p.a)), Math.max(b, ...list.map(p => p.b))]
      const band = stand === 'back' ? [-front.east, -front.west] : [a, b]
      wall('curb', f, ...band, 0, -0.1, d.bowl_band_bottom); wall('band', f, ...band, 0, d.bowl_band_bottom, d.bowl_wall_top)
      floor('bandCap', f, ...band, 0, 0.2, d.bowl_wall_top); wall('inner', f, ...band, 0.2, bowl1.height, d.bowl_wall_top)
      floor('lowTread', f, a, b, 0.2, treadS(bowl1, 1), bowl1.height)
      steps('low', f, bowl1, [a, b], bowl1.first, bowl1.last, bowl1.height)
      behind('low', f, bowl1, a, b, walk); floor('walk', f, ...ends, ...aisle, walk)
      const doors = mine.filter(b => b.tier === 2).flatMap(b => b.gate ? [{ a: slots(b, b.rows[0]).at(-1).u - 0.2, b: slots(b, b.rows[0])[0].u + 0.2, rows: [bowl2.first, b.rows[0] - 1], gate: b.gate }] : doorway(b))
      list.sort((p, q) => p.a - q.a).forEach((part, i) => {
        const { a, b, last, s, back, top, ledge = rowZ(bowl2, last) + d.bowl_rear_ledge } = part
        steps('high', f, bowl2, [a, b], bowl2.first, last, walk, doors); floor('highTread', f, a, b, endOf(bowl2, last), s, rowZ(bowl2, last))
        wall('rearLow', f, a, b, s - 0.06, walk, ledge); wall('rear', f, a, b, s, walk, top); floor('rearCap', f, a, b, s, back ?? s + thick, top)
        if (back) return board(f, part)
        // 壁が前へ出たり下がったりする所の、間の壁。西では、低いほうの壁の上の端から高いほうの端へ傾く。
        const next = list[i + 1]; if (!next || next.back) return
        const [low, high] = [part, next].sort((p, q) => p.s - q.s); side('rear', f, b, low.s, high.s + thick, walk, walk, low.top, high.top)
      })
      for (const { a, b, rows: [, row], gate: n } of doors) gate(f, a, b, endOf(bowl2, row), walk, `${{ east: '東サイド', back: 'バック', west: '西サイド' }[stand]} ${n}`)
      frontRail(f, ...stand === 'back' ? [-d.back_end_outer, d.back_end_outer] : [a, b]); walkRail(f, mine)
    }
  }

  // 東サイドの中央の、箱の形で前へ出た看板の壁。看板は両脇にも付き、箱の後ろにはいちばん後ろの壁が続く。
  function board(f, { a, b, s, back, top, ledge }) {
    const { y: [left, middle, right], bottom } = rear.boards, walk = d.bowl_walk_height
    wall('boardWhite', f, left, middle, s - 0.03, bottom, top); wall('boardRed', f, middle, right, s - 0.03, bottom, top)
    for (const [u, out] of [[a, -1], [b, 1]]) { side('rear', f, u, s, back, walk, walk, top, top); side('rearLow', f, u + out * 0.06, s - 0.06, back, walk, walk, ledge, ledge); side('boardWhite', f, u + out * 0.03, s - 0.03, back, bottom, bottom, top, top) }
    wall('rear', f, a, b, d.bowl_rear_setback, walk, d.bowl_rear_top); floor('rearCap', f, a, b, d.bowl_rear_setback, d.bowl_rear_setback + thick, d.bowl_rear_top)
  }

  // 出入口。両脇に、段と同じ傾きの白い壁と手すり。奥に、番号の青い札の付く白い壁と暗い口。
  function gate(f, a, b, s, walk, text) {
    for (const u of [a, b - thick]) fin('gate', f, u, u + thick, d.gate_front_setback, s, walk, d.gate_front_top, d.gate_rear_top, d.gate_rail)
    // 白い塗りは、段の鼻先を結ぶ線の少し上で終わり、その下はコンクリートのまま。
    const [l, r] = [a + thick, b - thick], door = walk + d.gate_door_height, mid = (a + b) / 2, t = tiers.bowl2, nose = q => rowZ(t, t.first) + (q - treadS(t, t.first)) / d.row_depth * t.riser + 0.1
    for (const u of [a - 0.004, b + 0.004]) side('gateFoot', f, u, d.gate_front_setback, s, nose(d.gate_front_setback) - 0.6, nose(s) - 0.6, nose(d.gate_front_setback), nose(s))
    floor('walk', f, l, r, aisle[1], s, walk); wall('door', f, l, r, s - 0.02, walk, door); wall('gate', f, l, r, s - 0.02, door, d.gate_rear_top)
    wall('plate', f, mid - 0.5, mid + 0.5, s - 0.05, door + 0.2, d.gate_rear_top - 0.15).text = text
  }
  function frontRail(f, a, b) {
    const s = 0.265, gap = 0.586
    wall('rail', f, a, b, s, d.front_rail_top - bar, d.front_rail_top)
    for (let u = (Math.ceil(a / gap - 0.4) + 0.5) * gap; u < b - 0.1; u += gap) { wall('rail', f, u - pipe / 2, u + pipe / 2, s, d.front_rail_top - 0.455, d.front_rail_top); wall('gate', f, u - 0.072, u + 0.072, 0.21, 0.94, 1.03) }
  }
  // 横の通路の前の手すり。縦の通路の所で切れ、その端は前へ曲がって下りる。
  function walkRail(f, mine) {
    const s = aisle[0] + 0.2, z = d.bowl_walk_height, top = z + d.walk_rail, [reach, drop] = [0.54, 0.17], step = tiers.bowl1.riser
    for (const b of mine) if (b.tier === 1) {
      const list = slots(b, b.rows[1]), half = pitchOf(b) / 2, [l, r] = [list.at(-1).u - half, list[0].u + half], n = Math.max(1, Math.round(r - l))
      wall('rail', f, l, r, s, top - bar, top)
      for (let i = 0; i <= n; i++) { const u = l + (r - l - pipe) * i / n; wall('rail', f, u, u + pipe, s, z, top) }
      for (const u of [l, r - pipe]) { side('rail', f, u + pipe / 2, s - reach, s, top - drop - pipe, top - pipe, top - drop, top); wall('rail', f, u, u + pipe, s - reach, z - step, top - drop) }
    }
  }

  // バックとサイドの間の隅。後段は、向きの違う4つの面が扇形に並ぶ。前段は切れて、ピッチへ出る通路と、バックの D〜F 列だけの小さな区画がある。
  function corner() {
    const { bowl1, bowl2 } = tiers, walk = d.bowl_walk_height, last = d.corner_rear_setback, front = d.corner_walk_front, edge = walk - 0.2, deep = front + 1.7
    for (let k = 1; k <= 8; k++) {
      const f = faces[k], a = s => -spread(f, s), b = s => spread(f, s), end = rowZ(bowl2, bowl2.last) + f.lift
      steps('high', f, bowl2, [a, b], bowl2.first, bowl2.last, walk); floor('highTread', f, a, b, endOf(bowl2, bowl2.last), last, end)
      floor('walk', f, a, b, front, aisle[1], walk); wall('lowRiser', f, a, b, front, 0, edge); wall('walkEdge', f, a, b, front, edge, walk)
      // 手すり。ピッチへ出る通路の側の端は、階段の幅だけ空く。
      const s = front + 0.1, w = spread(f, s), open = [k === 1 ? 0.55 - w : -w, k === 8 ? w - 0.55 : w], top = walk + d.walk_rail
      wall('rail', f, ...open, s, top - pipe, top); for (let i = 0; i < 2; i++) { const u = open[0] + (open[1] - open[0]) * i / 2; wall('rail', f, u, u + pipe, s, walk, top) }
      wall('rearLow', f, a, b, last - 0.06, walk, end + d.bowl_rear_ledge); wall('rear', f, a, b, last, walk, d.bowl_rear_top); floor('rearCap', f, a, b, last, last + thick, d.bowl_rear_top)
    }
    // 隅の段は、となりの段と前後も高さも少しずれるので、境目の段の端に、横を向いた面を立てる。
    const { east, west } = corners, ends = [[faces.east, east.y], [faces[1], s => -spread(faces[1], s)], [faces[4], s => spread(faces[4], s)], [faces.back, -east.x], [faces.back, -west.x], [faces[5], s => -spread(faces[5], s)], [faces[8], s => spread(faces[8], s)], [faces.west, -west.y]]
    for (const [f, u] of ends) for (let row = bowl2.first; row <= bowl2.last; row++) { const s = treadS(bowl2, row), z = rowZ(bowl2, row) + f.lift; side('highRiser', f, u, s, s + d.row_depth, walk, walk, z, z) }
    // 端の白い壁の上の縁。どれも同じ傾き。
    const slope = s => d.passage_front_top + (d.passage_rear_top - d.passage_front_top) * (s - d.passage_front_setback) / (front - d.passage_front_setback)
    const flight = (f, a, b, s0, s1, z0, z1, n = 6) => { for (let i = 0; i < n; i++) { const s = s0 + (s1 - s0) * i / n, z = z0 + (z1 - z0) * (i + 1) / n; wall('lowRiser', f, a, b, s, z - (z1 - z0) / n, z); floor('lowTread', f, a, b, s, s + (s1 - s0) / n, z) } }
    for (const way of [1, -1]) {
      const east = way > 0, f = faces[east ? 'east' : 'west'], b = faces.back, far = east ? d.east_front_far : d.west_front_far
      // サイドの前段の端と、バック側の白い壁。その間がピッチへ出る通路で、上に縦の桟の手すりの付いた床が渡る。両側の前の端は青い板。
      const u = v => east ? v : -v, x = v => -way * v
      for (const y of [far - thick, d.passage_far]) fin('gate', f, u(y), u(y + thick), d.passage_front_setback, front, 0, d.passage_front_top, d.passage_rear_top, d.gate_rail)
      const [p, q] = [u(far), u(d.passage_far)].sort((i, j) => i - j), high = walk + d.bridge_rail
      wall('walkEdge', f, p, q, front, edge, walk); floor('walk', f, p, q, front, aisle[1], walk); floor('tunnel', f, p, q, front, deep, edge); wall('tunnel', f, p, q, deep, 0, edge); for (const v of [p, q]) side('tunnelSide', f, v, front, deep, 0, 0, edge, edge)
      for (const z of [walk + 0.12, high]) wall('rail', f, p, q, front + 0.05, z - 0.05, z); for (let i = 0; i <= 24; i++) { const v = p + (q - p - 0.025) * i / 24; wall('rail', f, v, v + 0.025, front + 0.05, walk + 0.08, high) }
      side('band', f, u(far + 0.01), 0, d.passage_front_setback, 0.06, 0.06, d.bowl_wall_top + 0.08, d.bowl_wall_top + 0.08)
      const corner = place(f, u(d.passage_far), d.passage_front_setback), end = place(b, x(d.back_end_outer), 0); quad('band', { ...end, z: 0 }, { ...corner, z: 0 }, { ...corner, z: d.bowl_wall_top }, { ...end, z: d.bowl_wall_top })
      flight(f, u(d.passage_far + thick), u(d.passage_far + thick + 0.9), 2.2, front, 0.9, walk)
      // バック前段の端の、スタンドの下へ入る口と、小さな区画。
      const [stair, inner, outer] = [d.back_front_half, d.back_end_inner, d.back_end_outer].map(x), wallS = d.back_end_wall_setback, s0 = d.back_fin_front
      for (const [v, w] of [[stair, thick], [inner, -thick], [outer, thick]]) fin('gate', b, v, v - way * w, s0, front, 0.3, slope(s0), d.passage_rear_top, d.gate_rail)
      const [l, r] = [stair - way * thick, inner + way * thick]; floor('lowTread', b, l, r, 0.2, front, bowl1.height); wall('door', b, l, r, front, bowl1.height, d.back_end_door); wall('gate', b, l, r, front, d.back_end_door, d.passage_rear_top)
      wall('rail', b, l, r, front + 0.05, d.passage_rear_top + 0.6, d.passage_rear_top + 0.65); for (const v of [l, (l + r) / 2, r]) wall('rail', b, v - 0.02, v + 0.02, front + 0.05, d.passage_rear_top, d.passage_rear_top + 0.65)
      floor('lowTread', b, inner, outer, 0.2, wallS, bowl1.height); wall('gate', b, inner, outer, wallS, bowl1.height, d.back_end_wall_top); floor('gateCap', b, inner, outer, wallS, wallS + thick, d.back_end_wall_top)
      const top = d.back_end_wall_top + 0.4; wall('rail', b, inner, outer, wallS + 0.1, top - 0.05, top); for (let i = 0; i <= 5; i++) { const v = inner + (outer - inner) * i / 5; wall('rail', b, v - 0.02, v + 0.02, wallS + 0.1, d.back_end_wall_top, top) }
      steps('low', b, bowl1, [inner, outer], 4, bowl1.last, bowl1.height); wall('lowRiser', b, inner, outer, aisle[0], rowZ(bowl1, bowl1.last), walk)
      floor('walk', b, stair, x(corners[east ? 'east' : 'west'].x * way), front, aisle[1], walk); flight(b, outer - way * thick, outer - way * (thick + 0.95), 2.2, front, 0.9, walk)
    }
  }

  // 東西のサイドとメインの間。前段の端の白い壁、青い塀、渡り廊下。
  function between() {
    const walk = d.bowl_walk_height, { deck_rail, deck_thickness, wall_top, east, west } = ends
    fin('gate', faces.east, d.east_front_end - thick, d.east_front_end, 0, ends.fin_rear.east, 0, d.bowl_wall_top + 0.35, d.gate_front_top)
    fin('gate', faces.west, -d.west_front_end, -d.west_front_end + thick, 0, ends.fin_rear.west, 0, d.bowl_wall_top + 0.35, d.gate_front_top)
    // 東サイドの後段の端の、段と同じ傾きの白い壁。
    const [end] = rear.east; fin('gate', faces.east, end.y[0] - thick, end.y[0], aisle[1], d.bowl_rear_setback + thick, 0, 3.4, end.top)
    const { y: [y0, y1, y2], s, top } = east.box; fin('gate', faces.east, y0, y1, s, s + 1.6, walk - 1, top, top); quad('gate', ...[[y1, walk], [y2, walk], [y2, walk + 0.3], [y1, top]].map(([y, z]) => place(faces.east, y, s, z)))
    for (const { fence, deck } of [east, west]) {
      for (const { line, top } of fence) strip('band', line, 0, top)
      const away = (i, w) => { const [p, q] = [deck[Math.max(0, i - 1)], deck[Math.min(deck.length - 1, i + 1)]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), sign = Math.sign(p[0]); return [deck[i][0] - sign * (q[1] - p[1]) / l * w, deck[i][1] + sign * (q[0] - p[0]) / l * w, deck[i][2]] }
      const back = deck === west.deck ? west.wall.slice(-deck.length).map(([x, y], i) => [x, y, deck[i][2]]) : deck.map((_, i) => away(i, 2.3))
      strip('gate', deck, -deck_thickness, 0); strip('mesh', deck, 0, deck_rail - 0.1); strip('rail', deck, deck_rail - 0.1, deck_rail); ribbon('walk', deck, back)
      if (deck === east.deck) strip('mesh', back, 0, deck_rail)
    }
    // 渡り廊下の後ろの白い壁。後段の端の壁との間に、暗いすき間がある。
    const low = rear.west[0]; strip('rear', [[front.west - low.s, low.y[0]], ...west.wall.slice(0, 2)], 0, wall_top); strip('shade', west.wall.slice(1, 3), 0, wall_top - 0.02); strip('rear', west.wall.slice(2), 0, wall_top)
  }

  // 西の隅の、白い小屋と、そこからメインの裏へ続く床。
  function hut() {
    const { front: [[ax, ay], [bx, by]], depth, top, rail, slab, fins, cabinet } = ends.west.hut, l = Math.hypot(bx - ax, by - ay), back = (x, y) => [x - (by - ay) / l * depth, y + (bx - ax) / l * depth]
    const a = [ax, ay], b = [bx, by], [c, e] = [back(...a), back(...b)]
    strip('gate', [e, b, a, c], 0, top); ribbon('walk', [a, b], [c, e], top); strip('rail', [e, b, a, c], rail - 0.05, rail); strip('mesh', [b, a, c], top, rail - 0.05)
    strip('gate', slab.line, ...slab.z); ribbon('walk', slab.line, slab.line.map(([x, y]) => [x, y - 3]), slab.z[1])
    for (const [x, y, z] of fins) quad('gate', ...[[x - 1.9, slab.z[1]], [x, slab.z[1]], [x, z], [x, z]].map(([x, z]) => ({ x, y, z })))
    strip('cabinet', cabinet.front, 0, cabinet.top)
  }

  // スピーカー。白い箱が少し下を向き、ピッチの側の黒い面ほど大きい。
  function speaker([x, y, z]) {
    const far = [Math.abs(x) > 80, Math.abs(y) > 50], l = Math.hypot(...far), [fx, fy] = [-Math.sign(x) * far[0] / l, -Math.sign(y) * far[1] / l], [c, s] = [Math.cos(0.26), Math.sin(0.26)]
    const spot = (out, side, up) => ({ x: x + fx * (out * c + up * s) - fy * side, y: y + fy * (out * c + up * s) + fx * side, z: z + 0.5 - out * s + up * c }), ring = (out, w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => spot(out, u, v)), [near, back, mouth] = [ring(0.32, 0.42, 0.5), ring(-0.38, 0.26, 0.32), ring(0.325, 0.36, 0.43)]
    near.forEach((p, i) => quad('speaker', p, near[(i + 1) % 4], back[(i + 1) % 4], back[i])); quad('speaker', ...back); quad('speaker', ...near); quad('speakerFace', ...mouth)
    if (y < 0 && x * x < 6400) wall('rail', faces.main, x - 0.06, x + 0.06, front.main - y, rowZ(tiers.main2, tiers.main2.last) + tiers.main2.riser, z)
  }

  // 照明塔と大型ビジョン。
  function outside() {
    const { at: posts, radius: [r0, r1], ring, low, top, width: [w0, w1], depth: [d0, d1] } = towers
    const p = (x, y, z) => ({ x, y, z }), sides = 8
    for (const [x, y] of posts) {
      const turn = i => (i + 0.5) * 2 * Math.PI / sides, spot = (r, i, z) => p(x + r * Math.cos(turn(i)), y + r * Math.sin(turn(i)), z)
      for (let i = 0; i < sides; i++) quad('pole', spot(r0, i, 0), spot(r0, i + 1, 0), spot(r1, i + 1, top), spot(r1, i, top))
      for (let i = 0; i < sides; i++) quad('pole', spot(r0 + 0.12, i, ring - 0.15), spot(r0 + 0.12, i + 1, ring - 0.15), spot(r0 + 0.12, i + 1, ring + 0.15), spot(r0 + 0.12, i, ring + 0.15))
      // 灯具の枠。ピッチの中央を向き、上ほど広い。
      const l = Math.hypot(x, y), [fx, fy] = [-x / l, -y / l], node = (side, near, up) => { const w = (up ? w1 : w0) / 2 * side, q = (up ? d1 : d0) * near; return p(x + fx * q - fy * w, y + fy * q + fx * w, up ? top : low) }
      for (const near of [0.5, -0.5]) for (const v of [-1, 1]) for (const [lo, hi] of [[0, 1]]) { const q = node(v, near, lo), r = node(v, near, hi), e = 0.07; quad('lampBack', p(q.x - fy * e, q.y + fx * e, q.z), p(q.x + fy * e, q.y - fx * e, q.z), p(r.x + fy * e, r.y - fx * e, r.z), p(r.x - fy * e, r.y + fx * e, r.z)) }
      // 5枚の棚の、いちばん上は1段、ほかは2段に、灯具が6つずつ並ぶ。てっぺんに避雷針。
      quad('steel', p(x - 0.03, y, top), p(x + 0.03, y, top), p(x + 0.03, y, top + 1.9), p(x - 0.03, y, top + 1.9))
      const mix = (a, b, k) => p(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k), lift = (q, h) => p(q.x, q.y, q.z + h)
      for (let row = 0; row < 5; row++) {
        const k = (row + 0.12) / 4.75, [a, b, c, e] = [node(-1, 0.5, 0), node(1, 0.5, 0), node(-1, 0.5, 1), node(1, 0.5, 1)], [l0, r0] = [mix(a, c, k), mix(b, e, k)], [l1, r1] = [node(-1, -0.5, 0), node(1, -0.5, 0)].map((q, i) => mix(q, node(i ? 1 : -1, -0.5, 1), k))
        quad('lampBack', l0, r0, r1, l1); quad('lampBack', l0, r0, lift(r0, 0.12), lift(l0, 0.12))
        for (const h of row < 4 ? [0.14, 0.92] : [0.45]) for (let i = 0; i < 6; i++) { const [q, w] = [mix(l0, r0, (i + 0.12) / 6), mix(l0, r0, (i + 0.88) / 6)]; quad('lamp', lift(q, h), lift(w, h), lift(w, h + 0.6), lift(q, h + 0.6)) }
      }
    }
    const { at: [[ax, ay], [bx, by]], bottom, top: high, depth, panel } = screen, l = Math.hypot(bx - ax, by - ay), [ox, oy] = [(by - ay) / l, -(bx - ax) / l], on = (v, out, z) => p(ax + (bx - ax) * v + ox * out, ay + (by - ay) * v + oy * out, z)
    const face = (name, v0, v1, z0, z1, out) => quad(name, on(v0, out, z0), on(v1, out, z0), on(v1, out, z1), on(v0, out, z1))
    face('screenFrame', 0, 1, bottom, high, 0); face('screenBack', 0, 1, bottom, high, depth)
    for (const v of [0, 1]) quad('screenBack', on(v, 0, bottom), on(v, depth, bottom), on(v, depth, high), on(v, 0, high))
    for (const z of [bottom, high]) quad('screenBack', on(0, 0, z), on(1, 0, z), on(1, depth, z), on(0, depth, z))
    face('screen', ...panel, bottom + 0.55, high - 0.85, -0.04)
    for (const z of [0.29, 0.73]) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, l = 17, v = panel[0] / 2 + Math.cos(a) * 1.15 / l, h = bottom + (high - bottom) * z + Math.sin(a) * 1.15; face('clock', v - 0.05 / l, v + 0.05 / l, h - 0.12, h + 0.12, -0.05) }
    for (const v of [0.2, 0.5, 0.8]) face('pole', v - 0.03, v + 0.03, 0, bottom, depth / 2)
    // バックのいちばん後ろの看板と旗ざお。
    const { x: ends, bottom: foot } = rear.back_boards; ['boardRed', 'boardWhite', 'boardRed'].forEach((name, i) => wall(name, faces.back, -ends[i], -ends[i + 1], d.bowl_rear_setback - 0.03, foot, d.bowl_rear_top))
    for (const x of poles.flags.x) wall('steel', faces.back, -x - 0.035, -x + 0.035, d.bowl_rear_setback - 0.2, rowZ(tiers.bowl2, tiers.bowl2.last), poles.flags.top)
    for (const at of poles.speakers) speaker(at)
  }
}
