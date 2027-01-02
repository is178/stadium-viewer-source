import { decks, edge, rowLine, spot, stadium } from './geometry.js'
import { onDeck } from './stands.js'
import { flat, mix, p3, pairs } from '../../src/pen.js'

const { main, back, end, box, wheel, tunnel, lip } = stadium.shell.rails
export const light = {
  railWallM: 0xb9b7ae, railWallB: 0xaaa99f, railWallE: 0xaca9a5,
  baseStrip: 0x797875, walkKerb: 0xc4c1b9, railHose: 0xd8d5cc,
  wheelFace: 0xe6e6df, railPlain: 0xcfcecc
}

const sections = [
  ['railWalkM', decks.main, main.aisle, 7.5, 0.32, stadium.plan.main.cross],
  ['railWalkB', decks.back, back.aisle, 6, 0.327, stadium.plan.back.cross],
  ['railUpper', decks.back, back.upper, 12.76, 0.267, stadium.plan.back.upper]
]
function crossing(draw) {
  for (const [key, deck, [s, top, half], foot, mid, row] of sections) {
    const group = deck.name, plan = stadium.plan[group], floor = rowLine(group, row).floor
    for (let i = 0; i < plan.highest.length; i++) {
      if (key === 'railWalkM' && (i === 12 || i === 21)) continue
      if (key === 'railUpper' && (i < 4 || i > 29)) continue
      const centre = (edge(group, i) + edge(group, i + 1)) / 2
      const box = plan.gates.includes(i) && row === plan.cross ? stadium.shell.rails[group].cabinet : 0
      draw({ key, deck, s, top, foot, mid, floor, centre, half, box })
    }
  }
}

const at = (deck, u, s, z) => flat(spot(deck, u, s, z))
const down = ([x, y, z], h) => [x, y, z - h]
export function bars(make, fine) {
  const rail = (key, line, levels, depth, spacing = 1.04) => {
    for (const [p, q] of pairs(line)) {
      for (const h of levels) make(key, down(p, h), down(q, h), h ? 0.017 : 0.029)
      const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / spacing))
      for (let i = 0; i <= n; i++) {
        const a = p.map((v, j) => mix(v, q[j], i / n))
        make(key, down(a, depth), a, 0.023)
        if (fine) make(key, down(a, depth - 0.02), down(a, depth - 0.06), 0.042)
      }
    }
  }
  const front = (deck, s, height, a, b) => [at(deck, a, s, height), at(deck, b, s, height)]
  const gate = (key, deck, s, top, a, b, count) => {
    const depth = top - 0.16
    rail(key, front(deck, s, top, a, b), [0, depth - 0.06], depth, (b - a) / (2 * count))
    if (!fine) return
    for (let i = 0; i < count * 12; i++) {
      if (i % 6 === 0) continue
      const u = mix(a, b, i / (count * 12))
      make(key, at(deck, u, s, 0.22), at(deck, u, s, top), 0.013)
    }
  }
  const [m, z, w] = main.fence, [s, h, r] = back.fence
  rail('railMain', front(decks.main, m, z, -w, w), [0, 0.277, 0.557], z - main.wall, 1.02)
  rail('railBack', front(decks.back, s, h, -r, r), [0, 0.46], h - back.wall)
  for (const [a, b] of [[-back.end, -r], [r, back.end]]) gate('railDoorB', decks.back, s, h, a, b, 10)
  for (const deck of [decks.north, decks.south]) {
    const high = end[deck.name]
    for (const [a, b] of end.spans) rail('railEnd', front(deck, end.front, high, a, b), [0, high - 0.94], high - end.wall)
    for (const [a, b] of end.doors) gate('railDoorE', deck, end.front, end.north, a, b, 5)
    for (const path of end.rim) rail('railRim', path.map(([x, y, z]) => [x * deck.y, y, z]), [0, 0.43], 0.98)
    const side = end.flank[deck === decks.north ? 0 : 1]
    for (const sign of [-1, 1]) rail('railFlank', side.map(([x, y, z]) => [x, sign * y, z]), [0, 0.44], 0.94)
  }
  crossing(({ key, deck, s, top, foot, mid, centre, half }) => {
    rail(key, front(deck, s, top, centre - half, centre + half), [0, mid], top - foot)
  })
  for (const deck of [decks.main, decks.back]) {
    const group = deck.name, [s, z, t, h, half] = stadium.shell.rails[group].gate
    for (const i of stadium.plan[group].gates) {
      const u = (edge(group, i) + edge(group, i + 1)) / 2
      const line = [[u - half, s, z], [u - half, t, h], [u + half, t, h], [u + half, s, z]]
      rail(deck === decks.main ? 'railMouthM' : 'railMouthB', line.map(p => at(deck, ...p)), [0, 0.39], 0.91)
    }
  }
  for (const line of tunnel) rail('railTunnel', line, [0, 0.36], 0.96)
  for (const line of wheel) rail('railWheel', line, [0, 0.356, 0.676], 0.941, 1.07)
  for (const line of lip) rail('railLip', line, [0], 0.26, 1.03)
  for (const line of box) rail('railBox', line, [0, 0.28, 0.56, 0.84, 1.12, 1.4], 1.59, 1.09)
}

export function cabinets(draw) {
  crossing(({ deck, s, top, centre, box }) => {
    if (box) draw(deck, centre, s, top, box)
  })
}
export function build(add, fine) {
  const [s, , w] = main.fence, [t, , r] = back.fence
  const m = onDeck(add, decks.main), b = onDeck(add, decks.back)
  m.box('railWallM', [-w, w], [s - 0.08, s + 0.11], [main.wall - 0.24, main.wall], [])
  m.box('baseStrip', [-w, w], [s - 0.08, s + 0.12], [main.wall - 0.4, main.wall - 0.24], ['top'])
  b.box('railWallB', [-r, r], [t - 0.096, t + 0.11], [0, back.wall])
  for (const deck of [decks.north, decks.south]) {
    const p = onDeck(add, deck)
    for (const span of end.spans) p.box('railWallE', span, [end.front - 0.09, end.front + 0.11], [0.152, end.wall], [])
    p.box('baseStrip', [end.spans[0][0], end.spans.at(-1)[1]], [end.front - 0.12, end.front + 0.126], [0, 0.154])
  }
  for (const [[u, y, top], [v]] of lip) m.box('wheelFace', [Math.min(u, v), Math.max(u, v)], [-y - 0.08, -y + 0.1], [top - 1.19, top - 0.26])
  crossing(({ deck, s, foot, floor, centre, half }) => {
    onDeck(add, deck).box('walkKerb', [centre - half, centre + half], [s - 0.1, s + 0.104], [floor, foot])
  })
  cabinets((deck, u, s, high, half) => {
    onDeck(add, deck).box('railHose', [u - half, u + half], [s + 0.054, s + 0.33], [high - 0.89, high], [])
  })
  if (!fine) bars((key, a, b, radius) => {
    const upright = a[0] === b[0] && a[1] === b[1]
    const point = ([x, y, z], k) => upright ? p3(x + radius * k, y + radius * k, z) : p3(x, y, z + radius * k)
    add('railPlain', [point(a, -1), point(b, -1), point(b, 1), point(a, 1)])
  }, false)
}
