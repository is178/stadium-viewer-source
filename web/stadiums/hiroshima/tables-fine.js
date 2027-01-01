import { CHAIRS } from './chair.js'
import { blocks, decks, specialChair, stadium, toDeck, toPitch } from './geometry.js'
import { point } from './pen.js'
import { plainKind, sets } from './rows.js'
import { booths, counters, lounges, partySofas, pressDesks, pressSeats, BOOTH_FROM } from './tables.js'
import { letters } from '../../src/detail/extras.js'
import { KIND } from '../../src/detail/mesh.js'
import { along } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'

const T = stadium.shell.tables, SOFT = 1.1, both = [-1, 1], paint = (hex, light = SOFT) => albedo(hex, light), plain = (hex, light) => [paint(hex, light), KIND.plain]
const BLACK = paint(0x1d1e21), STEEL = paint(0xa4a9ad), WHITE = paint(0xdcdee0), GREY = paint(0x4a4b50)
export const looks = {
  seat_counter: plain(0xd9dbe0), seat_counter_board: plain(0x24356e), seat_counter_terrace: plain(0xd9dbe0), seat_counter_terrace_board: plain(0x24356e), seat_counter_terrace_front: plain(0x3b4b86),
  seat_high_counter: plain(0xc9c6c0), seat_high_counter_board: plain(0x1f2747, 0.7), seat_high_counter_front: plain(0x4a5487), seat_party_counter: plain(0xc9c6c0), seat_party_counter_board: plain(0x1f2747, 0.7), seat_party_counter_front: plain(0x46549b, 1.3),
  room_4f_board: plain(0xc9c6c0), room_4f_board_board: plain(0x1f2747, 0.7), room_4f_board_front: plain(0x46549b, 1.3),
  seat_table4: plain(0xdfe0e4), seat_suite_lounge: plain(0xdfe0e4), seat_table6: plain(0x4d4038), seat_living5_base: plain(0x33291f), seat_living5_corner: plain(0xe4dfd6, 1.4), seat_living5_table: plain(0x33291f),
  seat_balcony: plain(0x5a5b60, 1.4), seat_balcony_frame: plain(0x95897a, 1.4), seat_balcony_frame_grey: plain(0x3b3d41, 1.4), seat_balcony_table: plain(0xf0f0ee, 1.6), seat_balcony_table_rim: plain(0x5a4230, 1.4),
  seat_party_sofa: plain(0xe9e6df, 1.3), seat_party_sofa_back: plain(0x6b4a33), seat_party_table: plain(0xa9794f), room_press_desk: plain(0xd5d8da, 1.2), seat_press_booth: plain(0xd5d8da), room_press_long: plain(0xb9bdc0)
}

const bar = (mesh, deck, p, q, wide, colour, high) => mesh.beam(point(deck, ...p), point(deck, ...q), wide, colour, KIND.plain, high)
const pole = (mesh, deck, [u, s, z], high, r, colour, n = 6) => mesh.tube(point(deck, u, s, z), point(deck, u, s, z + high), r, colour, KIND.plain, n)
const axis = (deck, u, s) => { const { x, y } = toPitch(deck, u, s); return [x, y, 0] }
const brick = (mesh, deck, [u0, u1], [s0, s1], [z0, z1], colour) => mesh.box(point(deck, (u0 + u1) / 2, (s0 + s1) / 2, (z0 + z1) / 2), axis(deck, (u1 - u0) / 2, 0), axis(deck, 0, (s1 - s0) / 2), [0, 0, (z1 - z0) / 2], colour, KIND.plain)
function disc(mesh, deck, [u, s, z], r, colour, n = 8) {
  const at = i => { const a = (i + 0.5) / n * 2 * Math.PI; return point(deck, u + r * Math.cos(a), s + r * Math.sin(a), z) }
  for (let i = 1; i < n - 2; i += 2) mesh.quad(at(0), at(i), at(i + 1), at(i + 2), colour, KIND.plain)
}
const round = (mesh, deck, [u, s, z], r, thick, colour, n = 12) => { pole(mesh, deck, [u, s, z - thick], thick, r, colour, n); disc(mesh, deck, [u, s, z], r, colour, n) }
const pairsOf = (codes, rows) => blocks.filter(b => codes.includes(b.code)).flatMap(b => rows.flatMap(row => { const { at, floor, runs } = b.lines.get(row); return runs.filter(r => r.count === 2).map(r => ({ deck: b.deck, u: (r.left + r.right) / 2, s: at, z: floor })) }))

function pairTable(mesh, { deck, u, s, z }) {
  const { back, wide, deep, top, thick, box: [half, high], hole } = T.pair, y = s + back, colour = paint(0x554aa4, 0.9)
  brick(mesh, deck, [u - wide / 2, u + wide / 2], [y - deep / 2, y + deep / 2], [z + top - thick, z + top], colour); brick(mesh, deck, [u - half / 2, u + half / 2], [y - 0.06, y + 0.06], [z + top - thick - high, z + top - thick], colour)
  for (const k of both) disc(mesh, deck, [u + k * 0.09, y - 0.06, z + top + 0.002], hole, BLACK, 6)
  bar(mesh, deck, [u, y + 0.02, z + 0.15], [u, y, z + top - thick - high], 0.045, STEEL)
}
const stem = (mesh, deck, [u, s, z], top, leg, foot) => { pole(mesh, deck, [u, s, z], top, leg, BLACK, 8); round(mesh, deck, [u, s, z + 0.02], foot, 0.02, BLACK, 10) }
function chair(mesh, deck, [u, s, z], colour, { half = 0.21, top = 0.8, turn = -1, folded = false, frame = BLACK } = {}) {
  const y = (a, b) => [s + turn * a, s + turn * b].sort((p, q) => p - q)
  brick(mesh, deck, [u - half, u + half], y(-0.16, -0.12), [z + 0.4, z + top], colour)
  if (folded) brick(mesh, deck, [u - half, u + half], y(-0.02, 0.03), [z + 0.25, z + 0.61], colour); else brick(mesh, deck, [u - half, u + half], y(-0.1, 0.3), [z + 0.4, z + 0.45], colour)
  for (const k of both) bar(mesh, deck, [u + k * (half - 0.02), s - turn * 0.04, z], [u + k * (half - 0.02), s - turn * 0.04, z + 0.42], 0.035, frame)
}

export const pieces = {
  seat_counter_leg({ mesh }) {
    for (const { size, deck, at, z, from, to } of counters) {
      const s = at - size.front + 0.05
      for (const [u] of along([[from + 0.12, 0, 0], [to - 0.12, 0, 0]], size.leg)) { bar(mesh, deck, [u, s, z], [u, s, z + size.top - 0.04], 0.04, BLACK, 0.05); bar(mesh, deck, [u, s, z + 0.015], [u, s + 0.32, z + 0.015], 0.05, BLACK, 0.03); bar(mesh, deck, [u, s, z + size.top - 0.06], [u, s + size.depth - 0.06, z + size.top - 0.06], 0.035, BLACK) }
    }
  },
  seat_counter_plate({ mesh }) {
    for (const { size, deck, at, z, chairs } of counters) for (const { u, number } of chairs) {
      const s = at - size.front + 0.034, mid = z + size.top + size.lip * 0.55, p = (a, b) => point(deck, u + a, s, mid + b)
      mesh.quad(p(0.06, -0.018), p(-0.06, -0.018), p(-0.06, 0.018), p(0.06, 0.018), BLACK, KIND.plain)
      const q = (a, b) => point(deck, u + a, s + 0.002, mid + b); letters(mesh, String(number).padStart(2, '0'), [q(0.016, -0.012), q(-0.016, -0.012), q(-0.016, 0.012), q(0.016, 0.012)], BLACK)
    }
  },
  seat_pair_table({ mesh }) { for (const place of pairsOf(['114', '115', '116', '128', '129', '130'], [23, 24])) pairTable(mesh, place) },
  seat_suite_table({ mesh }) { for (const place of pairsOf(['427', '428', '429', '430', '431', '432'], [1, 2])) pairTable(mesh, place) },
  seat_north_pair_table({ mesh }) {
    const { back, wide, deep, top, thick, shelf, hole } = T.north_pair, grey = paint(0xb9b8b5)
    for (const { deck, u, s, z } of pairsOf(['443', '444', '446', '447'], [1, 2])) {
      const y = s + back, [y0, y1] = [y - deep / 2, y + deep / 2], x = wide / 2 - 0.03
      brick(mesh, deck, [u - wide / 2, u + wide / 2], [y0, y1], [z + top - thick, z + top], grey); for (const k of both) disc(mesh, deck, [u + k * 0.1, y0 + 0.12, z + top + 0.002], hole, BLACK, 6)
      for (const k of both) bar(mesh, deck, [u + k * x, y, z], [u + k * x, y, z + top - thick], 0.1, BLACK, 0.02)
      for (const b of [y0 + 0.02, y1 - 0.02]) bar(mesh, deck, [u - x, b, z + shelf], [u + x, b, z + shelf], 0.012, BLACK); for (let i = 0; i < 6; i++) { const a = -x + (i + 0.5) * x / 3; bar(mesh, deck, [u + a, y0 + 0.02, z + shelf], [u + a, y1 - 0.02, z + shelf], 0.008, BLACK) }
    }
  },
  seat_terrace_arm({ mesh }) {
    const { back, low, top, head } = T.arm
    for (const b of blocks.filter(({ code }) => stadium.ticket_areas.items.find(({ name }) => name === 'テラスシート').blocks.includes(code))) for (const row of [1, 2]) {
      const { at, floor: z, runs: [{ right, count, pitch }] } = b.lines.get(row)
      for (let i = 0; i <= count; i++) { const u = right + (i - 0.5) * pitch, s = at + back; bar(mesh, b.deck, [u, s - 0.05, z + low], [u, s, z + top - 0.08], 0.035, BLACK, 0.05); pole(mesh, b.deck, [u, s, z + top - 0.09], 0.09, head, BLACK); disc(mesh, b.deck, [u, s, z + top - 0.004], head, paint(0x0c0c0e), 6) }
    }
  },
  seat_row_plate({ mesh }) {
    const r = 0.05, points = [[-0.5, -1], [0.5, -1], [1, 0], [0.5, 1], [-0.5, 1], [-1, 0]]
    for (const b of blocks) for (const [row, { at, floor, runs }] of b.lines) if (!specialChair(b.code, row)) for (const { left, right, pitch, count } of runs) for (const [u, k] of count > 2 ? [[left, 1], [right, -1]] : []) {
      const p = points.map(([a, c]) => point(b.deck, u + k * Math.min(0.24, pitch / 2), at + 0.03 + a * r, floor + 0.33 + c * r)); mesh.quad(p[0], p[1], p[2], p[5], BLACK, KIND.plain); mesh.quad(p[5], p[2], p[3], p[4], BLACK, KIND.plain)
    }
  },
  seat_table_leg({ mesh }) {
    for (const { name, block: { deck }, u, s, z } of sets) {
      if (name === 'seat_table4') { const { front, top, thick, leg, foot, stem: at } = T.table4; stem(mesh, deck, [u, s + front + at, z], top - thick, leg, foot); const p = (a, b) => point(deck, u + a, s + front + 0.034, z + top + 0.09 + b); mesh.quad(p(0.045, -0.011), p(-0.045, -0.011), p(-0.045, 0.011), p(0.045, 0.011), BLACK, KIND.plain) }
      if (name === 'seat_suite_lounge') { const { back, top, thick, leg, foot } = T.lounge; stem(mesh, deck, [u, s + back, z], top - thick, leg, foot) }
      if (name === 'seat_table6') { const { back, long, top, thick, leg, foot } = T.table6; for (const k of both) stem(mesh, deck, [u, s + back + k * long * 0.28, z], top - thick, leg, foot) }
    }
  },
  seat_living5_glass({ mesh }) {
    for (const { name, block: { deck }, u, s, z } of sets) if (name === 'seat_living5') { const { front, deep, wide, high } = T.living5.table; brick(mesh, deck, [u - wide / 2 - 0.01, u + wide / 2 + 0.01], [s + front - 0.01, s + front + deep + 0.01], [z + high, z + high + 0.012], paint(0x5b5e62)) }
  },
  seat_long5_frame({ mesh }) { for (const { deck, right, left, s, z } of longs()) { const { frame: [a, b], top, bar: w } = T.long5; for (const u of [right + 0.35, left - 0.35]) for (const [p, q] of [[[a, w / 2], [b, w / 2]], [[a, 0], [a, top]], [[b, 0], [b, top]], [[a, top], [b, top]]]) bar(mesh, deck, [u, s + p[0], z + p[1]], [u, s + q[0], z + q[1]], w, BLACK); for (const y of [a, b]) bar(mesh, deck, [right, s + y, z + top], [left, s + y, z + top], w, BLACK) } },
  seat_long5_table({ mesh }) {
    const { tables: { ahead, top, radius, after }, tray } = T.long5
    for (const { deck, right, left, s, z } of longs()) {
      const out = left > 0 ? 1 : -1, end = out > 0 ? left : right
      for (const n of after) { const at = [end - out * n * 0.59, s - ahead]; round(mesh, deck, [...at, z + top], radius, 0.02, WHITE, 14); pole(mesh, deck, [...at, z], top - 0.02, 0.018, STEEL); round(mesh, deck, [...at, z + 0.012], 0.15, 0.012, GREY, 10) }
      const u = end + out * (0.03 + tray.wide / 2), y = s - tray.ahead; brick(mesh, deck, [u - tray.wide / 2, u + tray.wide / 2], [y - tray.deep / 2, y + tray.deep / 2], [z + tray.top - 0.02, z + tray.top], WHITE); disc(mesh, deck, [u, y - 0.08, z + tray.top + 0.002], 0.04, BLACK, 8)
      for (const k of both) { bar(mesh, deck, [u, y + k * 0.15, z + tray.top - 0.02], [u, y + k * 0.15, z + 0.36], 0.022, BLACK); bar(mesh, deck, [u, y + k * 0.15, z + 0.36], [end - out * 0.05, y + k * 0.15, z + 0.3], 0.022, BLACK) }
    }
  },
  seat_balcony_rope({ mesh: { pipes } }) {
    const { side, rear, seat, high, arm, rope: { step, radius, rail, leg, sag } } = T.balcony, post = paint(0x3b3d41, 1.4)
    function sofa(deck, z, colour, long, deep, place) {
      const at = (a, b, h) => point(deck, ...place(a, b), z + h), slack = t => 4 * sag * t * (1 - t), line = (n, make) => { const p = Array.from({ length: n + 1 }, (_, i) => make(i / n)); for (const [i, q] of p.slice(1).entries()) pipes.add(p[i], q, rail, colour) }
      const walls = [[long, t => [t * long - long / 2, 0], t => high - slack(t)], ...both.map(k => [deep, t => [k * long / 2, t * deep], t => high + (arm - high) * t - slack(t)])]
      for (const [far, foot, top] of walls) {
        line(6, t => at(...foot(t), top(t) - rail)); line(1, t => at(...foot(t), seat))
        for (let i = 1, n = Math.round(far / step); i < n; i++) pipes.add(at(...foot(i / n), seat), at(...foot(i / n), top(i / n) - rail), radius, colour, { round: [0, 0] })
      }
      for (const k of both) for (const [b, top] of [[0, high], [deep, arm]]) { pipes.add(at(k * long / 2, b, 0), at(k * long / 2, b, seat), leg * 0.8, post, { round: [0, 0] }); pipes.add(at(k * long / 2, b, seat - 0.02), at(k * long / 2, b, top), leg, post) }
    }
    for (const { name, block: { deck }, u, s, z, turn } of sets) if (name === 'seat_balcony_sofa') {
      const colour = turn % 2 ? paint(0x3b3d41, 1.4) : paint(0x95897a, 1.4), middle = s + (side.front + side.back) / 2
      for (const k of both) sofa(deck, z, colour, side.back - side.front - 2 * leg, side.outer - side.inner - 2 * leg, (a, b) => [u + k * (side.outer - leg - b), middle + a])
      sofa(deck, z, colour, 2 * (rear.half - leg), rear.back - rear.front - 2 * leg, (a, b) => [u + a, s + rear.back - leg - b])
    }
  },
  seat_balcony_leg({ mesh }) {
    const { low, desk } = T.balcony, four = (deck, us, ss, z, top, w, colour) => { for (const u of us) for (const s of ss) bar(mesh, deck, [u, s, z], [u, s, z + top], w, colour) }
    for (const { name, block: { deck }, u, s, z } of sets) {
      if (name === 'seat_balcony_sofa') four(deck, [u - low.side / 2 + 0.03, u + low.side / 2 - 0.03], [s + low.front + 0.03, s + low.front + low.side - 0.03], z, low.top - 0.025, 0.03, GREY)
      if (name === 'seat_balcony_table') four(deck, [u - desk.wide / 2 + 0.05, u + desk.wide / 2 - 0.05], [s + desk.back - desk.long / 2 + 0.05, s + desk.back + desk.long / 2 - 0.05], z, desk.top - desk.thick - desk.rim, 0.05, BLACK)
    }
  },
  seat_balcony_round({ mesh }) {
    const { at: [a, b], radius, top } = T.balcony.round
    for (const { name, block: { deck }, u, s, z } of sets) if (name === 'seat_balcony_sofa') { round(mesh, deck, [u + a, s + b, z + top], radius, 0.018, GREY, 16); pole(mesh, deck, [u + a, s + b, z + 0.12], top - 0.13, 0.03, GREY, 8); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bar(mesh, deck, [u + a, s + b, z + 0.14], [u + a + i * 0.17, s + b + j * 0.17, z + 0.012], 0.035, GREY, 0.025) }
  },
  seat_party_frame({ mesh }) {
    const wood = paint(0xa9794f), { table: [wide, deep, top], sofa: [, , high], seat } = T.party, cushion = paint(0xe9e6df, 1.3)
    for (const place of lounges) {
      const { deck, u, s, z } = place; for (const i of both) for (const j of both) bar(mesh, deck, [u + i * (wide / 2 - 0.05), s + j * (deep / 2 - 0.05), z], [u + i * (wide / 2 - 0.05), s + j * (deep / 2 - 0.05), z + top - 0.05], 0.05, wood)
      for (const { u: [u0, u1], s: [s0, s1], rest } of partySofas(place)) {
        for (const a of [u0 + 0.03, u1 - 0.03]) for (const b of [s0 + 0.03, s1 - 0.03]) bar(mesh, deck, [a, b, z], [a, b, z + (rest === 'back' ? b > s0 + 0.1 : a > u0 + 0.1) * (high - 0.58) + 0.58], 0.05, wood)
        if (rest === 'back') { brick(mesh, deck, [u0 + 0.08, u1 - 0.08], [s1 - 0.2, s1 - 0.06], [z + seat, z + high - 0.02], cushion); for (const a of [u0 + 0.03, u1 - 0.03]) bar(mesh, deck, [a, s0, z + 0.58], [a, s1, z + 0.58], 0.06, wood, 0.03) }
        else { brick(mesh, deck, [u1 - 0.2, u1 - 0.06], [s0 + 0.08, s1 - 0.08], [z + seat, z + high - 0.02], cushion); for (const b of [s0 + 0.03, s1 - 0.03]) bar(mesh, deck, [u0, b, z + 0.58], [u1, b, z + 0.58], 0.06, wood, 0.03) }
      }
    }
  },
  room_press_chair({ mesh }) { for (const { u, s } of pressSeats) if (s < BOOTH_FROM) chair(mesh, decks.main_upper, [u, s, pressDesks.find(d => Math.abs(d.s - s) < 0.1).z], paint(0x26282d), { top: 0.84 }) },
  seat_press_booth_chair({ mesh }) { for (const { u, s } of pressSeats) if (s > BOOTH_FROM) { const { z, s: middle } = booths[u > 0 ? 1 : 0]; chair(mesh, decks.main_upper, [u, s, z], paint(0x9a9ea2), { top: 0.84, turn: s < middle ? 1 : -1 }) } },
  seat_closed({ mesh }) {
    for (const [x, y] of stadium.others.closed) {
      const { deck, row, at, floor, u, block } = closedAt({ x, y }); chair(mesh, deck, [u, at, floor], CHAIRS[plainKind(block, row, u)].base, { folded: true, top: 0.79, frame: STEEL })
    }
  }
}
const longs = () => blocks.flatMap(b => [1, 2].flatMap(row => { const line = b.lines.get(row); return (line?.runs ?? []).filter(r => specialChair(b.code, row, r.first) === 'seat_long5').map(r => ({ deck: b.deck, left: r.left + 0.29, right: r.right - 0.29, s: line.at, z: line.floor })) }))
function closedAt(p) {
  const near = blocks.filter(b => b.stand === 'main' && b.tier !== 2).flatMap(block => { const { u, s } = toDeck(block.deck, p); return [...block.deck.rows].map(([row, { at, floor }]) => ({ block, deck: block.deck, row, at, floor, u, off: Math.abs(at - s) * 10 + Math.max(0, block.right - u, u - block.left) })) })
  return near.reduce((best, place) => place.off < best.off ? place : best)
}
