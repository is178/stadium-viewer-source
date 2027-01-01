import { blocks, COUNTER, decks, HIGH, specialChair, stadium, toDeck } from './geometry.js'
import { onDeck, pairs, spot } from './pen.js'
import { sets } from './rows.js'

const T = stadium.shell.tables, BOARD = 0.03, sides = [-1, 1], TERRACE = 3
export const light = {
  seat_counter: 0xd9dbe0, seat_counter_board: 0x24356e, seat_counter_terrace: 0xd9dbe0, seat_counter_terrace_board: 0x24356e, seat_counter_terrace_front: 0x3b4b86,
  seat_high_counter: 0xc9c6c0, seat_high_counter_board: 0x1f2747, seat_high_counter_front: 0x4a5487, seat_party_counter: 0xc9c6c0, seat_party_counter_board: 0x1f2747, seat_party_counter_front: 0x46549b,
  room_4f_board: 0xc9c6c0, room_4f_board_board: 0x1f2747, room_4f_board_front: 0x46549b,
  seat_table4: 0xdfe0e4, seat_suite_lounge: 0xdfe0e4, seat_table6: 0x4d4038, seat_living5_base: 0x33291f, seat_living5_corner: 0xe4dfd6, seat_living5_table: 0x3a3632,
  seat_balcony: 0x5a5b60, seat_balcony_frame: 0x95897a, seat_balcony_frame_grey: 0x3b3d41, seat_balcony_table: 0xf0f0ee, seat_balcony_table_rim: 0x5a4230,
  seat_party_sofa: 0xe9e6df, seat_party_sofa_back: 0x6b4a33, seat_party_table: 0xa9794f, room_press_desk: 0xd5d8da, seat_press_booth: 0xd5d8da, room_press_long: 0xb9bdc0
}

const overlap = ([a, b], { left, right }) => right < b && left > a
function deskOf(b, row) {
  if (row === COUNTER) return b.tier === 1 ? 'seat_counter' : 'seat_counter_terrace'
  if (row === HIGH) return 'seat_high_counter'
  const chair = b.tier === 2 && row === TERRACE && specialChair(b.code, row)
  return chair === 'seat_wicker' ? 'seat_counter_terrace' : chair === 'seat_party_chair' ? 'seat_party_counter' : chair === 'seat_high_stool' && 'seat_high_counter'
}
// 机のある列。from と to は、机の右と左の端の u。at と z は、席の列の奥行きと床。
export const counters = blocks.flatMap(b => b.rows.flatMap(row => {
  const name = deskOf(b, row); if (!name) return []
  const { at, floor, runs } = b.lines.get(row), before = b.lines.get(b.rows[b.rows.indexOf(row) - 1]), size = T.counters[name]
  return runs.map(run => {
    let [from, to] = [run.right - size.margin, run.left + size.margin + (name === 'seat_counter_terrace' ? (run.first - 1) * run.pitch : 0)]
    if (name === 'seat_counter' || name === 'seat_high_counter' && row === TERRACE) for (const r of before.runs.filter(r => overlap([from, to], r))) [from, to] = [Math.min(from, r.right - 0.25), Math.max(to, r.left + 0.25)]
    return { name, size, deck: b.deck, at, z: floor, from, to, chairs: Array.from({ length: run.count }, (_, i) => ({ u: run.right + i * run.pitch, number: run.first + run.count - 1 - i })) }
  })
})).sort((a, b) => a.from - b.from).reduce((list, desk) => {
  const last = list.findLast(({ name, deck }) => name === 'seat_party_counter' && deck === desk.deck)
  if (desk.name === 'seat_party_counter' && last && desk.from - last.to < 2) Object.assign(last, { to: desk.to, chairs: [...last.chairs, ...desk.chairs] }); else list.push(desk)
  return list
}, []).map(desk => desk.name === 'seat_party_counter' && desk.chairs.length < 6 ? { ...desk, name: 'room_4f_board', from: desk.from - desk.size.alone, to: desk.to + desk.size.alone } : desk)

function counter(add, fine, { name, size, deck, at, z, from, to }) {
  const { box } = onDeck(add, deck), s = at - size.front, [low, high] = [z + size.gap, z + size.top + size.lip], face = name + (name === 'seat_counter' ? '_board' : '_front'), back = s + BOARD + size.depth
  if (!fine) { box(face, [from, to], [s, s], [low, high], ['back', 'top', 'bottom', 'left', 'right']); box(name, [from, to], [s, back], [z, z + size.top], ['front', 'back', 'bottom', 'left', 'right']); return }
  box(face, [from, to], [s, s + BOARD], [low, high], ['back', 'top', 'bottom', 'left', 'right']); box(name + '_board', [from, to], [s, s + BOARD], [low, high], ['front', 'bottom'])
  box(name, [from + BOARD, to - BOARD], [s + BOARD, back], [z + size.top - 0.04, z + size.top], size.sides ? ['front', 'left', 'right'] : ['front'])
  if (size.sides) for (const u of [from, to - BOARD]) box(name + '_board', [u, u + BOARD], [s + BOARD, back], [low, high])
}

const solid = ['bottom', 'front', 'back', 'left', 'right']
const draw = {
  seat_table4(add, fine, { block: { deck }, u, s, z }) {
    const { front, wide, deep, top, thick, lip } = T.table4, n = fine ? 32 : 3, p = (a, b, h) => spot(deck, u + a, s + front + b, z + top - h), edge = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [-wide / 2 * Math.cos(a) * (i % n ? 1 : 0.95), deep * Math.sin(a) ** 0.8] })
    for (const [[a, d], [b, e]] of pairs(edge)) { add('seat_table4', [p(a, 0, 0), p(b, 0, 0), p(b, e, 0), p(a, d, 0)]); if (fine) add('seat_table4', [p(a, d, thick), p(b, e, thick), p(b, e, 0), p(a, d, 0)]) }
    const [half, high, r] = [lip[0] / 2, lip[1], fine ? 0.07 : 0], turns = fine ? 5 : 0, crest = turns ? [-1, 1].flatMap(k => { const arc = Array.from({ length: turns + 1 }, (_, i) => { const a = i / turns * Math.PI / 2; return [k * (half - r + r * Math.cos(a)), high - r + r * Math.sin(a)] }); return k < 0 ? arc : arc.reverse() }) : [[-half, high], [half, high]], rise = [[-half, 0], ...crest, [half, 0]]
    for (const [[a, c], [b, e]] of pairs(rise)) { if (fine) add('seat_table4', [p(a, 0, -c), p(b, 0, -e), p(b, 0.03, -e), p(a, 0.03, -c)]); if (b > a) for (const y of fine ? [0, 0.03] : [0.03]) add('seat_table4', [p(a, y, 0), p(b, y, 0), p(b, y, -e), p(a, y, -c)]) }
  },
  seat_suite_lounge(add, fine, { block: { deck }, u, s, z }) {
    const { back, wide, top, thick } = T.lounge; onDeck(add, deck).box('seat_suite_lounge', [u - wide / 2, u + wide / 2], [s + back - wide / 2, s + back + wide / 2], [z + top - thick, z + top], fine ? [] : solid)
  },
  seat_table6(add, fine, { block: { deck }, u, s, z }) {
    const { back, wide, long, top, thick } = T.table6; onDeck(add, deck).box('seat_table6', [u - wide / 2, u + wide / 2], [s + back - long / 2, s + back + long / 2], [z + top - thick, z + top], fine ? [] : solid)
  },
  seat_living5(add, fine, { block: { deck }, u, s, z }) {
    const { half, front, back, wall, seat, high, inner, cushion, pillow, table } = T.living5, { box } = onDeck(add, deck), rear = s + back - 0.66, [y0, y1] = [s + front, s + back], some = fine ? undefined : ['bottom', 'left', 'right']
    box('seat_living5_base', [u - half, u + half], [y1, y1 + wall], [z, z + high], some); box('seat_living5_base', [u - half + wall, u + half - wall], [rear, y1], [z, z + seat], some)
    for (const k of sides) {
      const span = (a, b) => [u + k * a, u + k * b].sort((p, q) => p - q)
      box('seat_living5_base', span(half - wall, half), [y0, y1], [z, z + high]); box('seat_living5_base', span(inner, half - wall), [y0, rear], [z, z + seat])
      box('seat_living5_corner', span(inner, half - wall), [rear, y1 - cushion], [z + seat, z + seat + cushion]); if (fine) box('seat_living5_corner', span(inner, half - wall), [y1 - cushion, y1], [z + seat, z + pillow])
    }
    box('seat_living5_table', [u - table.wide / 2, u + table.wide / 2], [s + table.front, s + table.front + table.deep], [z, z + table.high])
  },
  seat_balcony_sofa(add, fine, { block: { deck }, u, s, z, turn }) {
    const { side, rear, high, seat, wall, low } = T.balcony, { box } = onDeck(add, deck), name = turn % 2 ? 'seat_balcony_frame_grey' : 'seat_balcony_frame', rope = [z + seat, z + high], pan = [z + seat - 0.04, z + seat + 0.03]
    for (const k of sides) {
      const span = (a, b) => [u + k * a, u + k * b].sort((p, q) => p - q), at = [s + side.front, s + side.back]
      if (fine) box('seat_balcony_frame_grey', span(side.inner + wall, side.outer - wall), at.map((v, i) => v + (i ? -wall : wall)), pan); else { box(name, span(side.outer - wall, side.outer), at, rope); box(name, span(side.inner, side.outer), at, pan, solid) }
    }
    const [across, at] = [[u - rear.half, u + rear.half], [s + rear.front, s + rear.back]]
    if (fine) box('seat_balcony_frame_grey', across.map((v, i) => v + (i ? -wall : wall)), at.map((v, i) => v + (i ? -wall : wall)), pan); else { box(name, across, [s + rear.back - wall, s + rear.back], rope); box(name, across, at, pan, solid) }
    box('seat_balcony', [u - low.side / 2, u + low.side / 2], [s + low.front, s + low.front + low.side], [z + low.top - 0.025, z + low.top], fine ? [] : solid)
  },
  seat_balcony_table(add, fine, { block: { deck }, u, s, z }) {
    const { back, wide, long, top, thick, rim } = T.balcony.desk, { box } = onDeck(add, deck), at = [[u - wide / 2, u + wide / 2], [s + back - long / 2, s + back + long / 2]]
    box('seat_balcony_table', ...at, [z + top - thick, z + top], fine ? undefined : solid); if (fine) box('seat_balcony_table_rim', ...at, [z + top - thick - rim, z + top - thick], ['top'])
  }
}

// パーティーテラスの奥の、低い机と、それを囲む2人掛けのソファ2つ（後ろと左）。u と s は机の真ん中。
export const lounges = blocks.filter(b => b.rows.some(row => deskOf(b, row) === 'seat_party_counter')).flatMap(b => {
  const { runs, floor } = { runs: b.lines.get(b.rows[0]).runs, floor: b.lines.get(TERRACE).floor }, middle = (runs[0].left + runs.at(-1).right) / 2
  return T.party.places.map(off => ({ deck: b.deck, u: middle + off, s: T.party.back, z: floor }))
})
export const partySofas = ({ u, s }) => { const { table: [wide, deep], sofa: [long, thick] } = T.party; return [{ u: [u - long / 2, u + long / 2], s: [s + deep / 2 + 0.3, s + deep / 2 + 0.3 + thick], rest: 'back' }, { u: [u + wide / 2 + 0.2, u + wide / 2 + 0.2 + thick], s: [s - long / 2, s + long / 2 - 0.35], rest: 'left' }] }
function lounge(add, fine, place) {
  const { u, s, z, deck } = place, { table: [wide, deep, top], sofa: [, , high], seat } = T.party, { box } = onDeck(add, deck)
  box('seat_party_table', [u - wide / 2, u + wide / 2], [s - deep / 2, s + deep / 2], [z + top - 0.05, z + top], fine ? undefined : solid)
  for (const { u: [u0, u1], s: [s0, s1], rest } of partySofas(place)) {
    box('seat_party_sofa', [u0, u1], [s0, s1], [z + seat - 0.14, z + seat], fine ? undefined : solid)
    const [a, b] = rest === 'back' ? [[u0, u1], [s1 - 0.05, s1]] : [[u1 - 0.05, u1], [s0, s1]]; box('seat_party_sofa_back', a, b, [z + seat, z + high])
  }
}

const press = decks.main_upper, floorAt = s => [...press.rows.values()].reduce((best, row) => Math.abs(row.at - s) < Math.abs(best.at - s) ? row : best).floor
export const pressSeats = stadium.others.press.map(([x, y]) => toDeck(press, { x, y })), BOOTH_FROM = 71
export const pressDesks = [...Map.groupBy(pressSeats.filter(p => p.s < BOOTH_FROM), p => p.s.toFixed(1)).values()].flatMap(row => { const list = row.sort((a, b) => a.u - b.u); return list.filter((_, i) => i % 2 === 0).map((p, i) => ({ u: (p.u + list[2 * i + 1].u) / 2, s: p.s, z: floorAt(p.s) })) })
export const booths = sides.map(k => { const list = pressSeats.filter(p => p.s > BOOTH_FROM && p.u * k > 0), us = list.map(p => p.u), ss = list.map(p => p.s); return { from: Math.min(...us), to: Math.max(...us), s: (Math.min(...ss) + Math.max(...ss)) / 2, z: floorAt(Math.min(...ss)) } })
function pressBox(add, fine) {
  const { box } = onDeck(add, press), { desk: D, booth: B, wall: W } = T.press
  for (const { u, s, z } of pressDesks) { const span = [u - D.wide / 2, u + D.wide / 2], y = s - D.front; box('room_press_desk', span, [y, y + BOARD], [z, z + D.top - D.thick], fine ? undefined : ['bottom', 'back', 'top', 'left', 'right']); box('room_press_desk', span, [y - 0.02, y + D.deep], [z + D.top - D.thick, z + D.top], fine ? [] : solid) }
  for (const { from, to, s, z } of booths) { const span = [from - B.over, to + B.over]; box('seat_press_booth', span, [s - B.deep / 2, s + B.deep / 2], [z + B.top - 0.04, z + B.top], fine ? [] : solid); box('seat_press_booth', span, [s - 0.02, s + 0.02], [z, z + B.top - 0.04]) }
  box('room_press_long', [-W.half, W.half], [W.at, W.at + W.deep], W.z)
}

export function build(add, fine) {
  for (const desk of counters) counter(add, fine, desk)
  for (const set of sets) draw[set.name](add, fine, set)
  for (const place of lounges) lounge(add, fine, place)
  pressBox(add, fine)
}
