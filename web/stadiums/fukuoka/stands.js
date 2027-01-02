import { d, decks, edge, landing, lastRow, mouth, rowLine, spot, stadium, step } from './geometry.js'
import { block, pen, pairs } from '../../src/pen.js'

export const light = {
  railStepM: 0xaaa69c, railStepB: 0xaca99d, railStepE: 0x878785,
  terrace: 0x777779, riser: 0x58565a, side_steps: 0xb4aea4, concourse: 0xada99f,
  retaining: 0x9f9c96, base_wall: 0x827e79, tunnel: 0x252528, access_deck: 0xd3d0c6,
  grass_border: 0x628946, track: 0xbc9c80
}
export const ground = ['grass_border', 'track']
export const onDeck = (add, deck) => pen(add, { at: (u, s, z) => spot(deck, u, s, z) })
export const backOf = (group, row) => rowLine(group, row).at + 0.27
export const frontOf = (group, row) => backOf(group, row) - step(group, row)
export const walkway = group => {
  const { cross } = stadium.plan[group]
  return { front: backOf(group, cross), rear: frontOf(group, cross + 1), z: rowLine(group, cross).floor }
}
export const bounds = (group, index) => {
  const end = group === 'end', lo = edge(group, index), hi = edge(group, index + 1)
  return [end ? Math.max(-44.2, lo) : lo, end ? Math.min(44.2, hi) : hi]
}

// 中央のV席だけ前後の間隔と列の数が異なる。左右の1区画は、横通路を越えると通常席に戻る。
function sections(stand, index) {
  if (stand === 'main' && index >= 13 && index <= 20) {
    const vip = ['centre', 1, lastRow('centre', index)]
    return index === 13 || index === 20 ? [vip, ['main', stadium.plan.main.cross + 1, lastRow('main', index)]] : [vip]
  }
  const group = stand === 'main' || stand === 'back' ? stand : 'end'
  return [[group, 1, lastRow(group, index)]]
}

function stairs(p, group, index, row, lo, hi, at) {
  const end = group === 'end', centre = group === 'centre'
  const last = rowLine(group, row), z = last.floor, rear = backOf(group, row)
  const stepName = end ? 'railStepE' : group === 'back' ? 'railStepB' : 'railStepM'
  const plan = stadium.plan[group], i = centre ? index - 13 : index
  const nearby = Math.min(plan.highest[i - 1] ?? 0, plan.highest[i] ?? 0)
  const wing = group === 'main' && row <= plan.cross && (index === 13 || index === 21)
  const measured = wing || (row <= nearby && !(group === 'back' && row > plan.upper && nearby === plan.upper + 1))
  const name = measured ? stepName : 'side_steps'
  const front = frontOf(group, row), lower = row === 1 ? z : rowLine(group, row - 1).floor
  const steps = end || row === 1 ? 1 : z - lower > 0.47 && group === 'back' && row > plan.upper ? 3 : 2
  const profile = [[front, lower]]
  for (let n = 1; n <= steps; n++) {
    const h = lower + (z - lower) * n / steps
    const a = front + (rear - front) * (n - 1) / steps, b = front + (rear - front) * n / steps
    if (z > lower) profile.push([a, h])
    profile.push([b, h])
  }
  if (centre && row === plan.cross) {
    for (let j = 1; j <= 5; j++) profile.push([rear + (j - 1) * 0.22, z + j * 0.196], [rear + j * 0.22, z + j * 0.196])
  }
  if (centre && row === 16) profile.push([rear, z + 0.13], [rear + 0.41, z + 0.13], [rear + 0.41, z + 0.26], [rear + 0.83, z + 0.26])
  p.strip(name, profile, lo, hi)
  for (const [[s, h], [t]] of pairs(profile)) {
    if (t <= s || Math.abs(at - h) < 0.001) continue
    for (const v of [lo, hi]) p.fin('retaining', v, [[s, Math.min(at, h)], [t, Math.min(at, h)], [t, Math.max(at, h)], [s, Math.max(at, h)]])
  }
}

function panel(p, stand, index) {
  const list = sections(stand, index), group = list[0][0], [u0, u1] = bounds(group, index)
  const front = frontOf(group, 1), start = rowLine(group, 1).floor
  const { rails } = stadium.shell
  const frontLine = group === 'end' ? rails.end.front : rails[stand].fence[0]
  const open = stand === 'main'
  const cap = (s0, s1, z0, z1, left = u0, right = u1) => {
    const foot = open && s0 < stadium.shell.rooms.under.front ? Math.max(2.34, z0) : z0
    if (z1 <= foot) return
    for (const u of [left, right]) p.fin('retaining', u, [[s0, foot], [s1, foot], [s1, z1], [s0, z1]])
  }
  if (!open) p.band('base_wall', [frontLine, 0], [frontLine, start], u0, u1)
  p.band('concourse', [frontLine, start], [front, start], u0, u1)
  cap(frontLine, front, open ? 2.34 : 0, start)
  let last = front, z = start
  for (const [kind, first, end] of list) {
    const half = kind === 'end' ? 0.57 : kind === 'main' && index >= 9 && index <= 23 ? 0.23 : kind === 'back' ? 0.26 : 0.37
    const left = u0 + half, right = u1 - half
    for (let row = first; row <= end; row++) {
      const a = frontOf(kind, row), b = backOf(kind, row)
      if (a - last > 0.001) {
        if (group === 'centre' && last < 56) {
          const high = rowLine('main', stadium.plan.main.cross).floor
          p.band('riser', [last, z], [last, high], left, right)
          p.band('concourse', [last, high], [last + 1.1, high], left, right)
          last += 1.1
          z = high
        }
        p.band('concourse', [last, z], [a, z], u0, u1)
        cap(last, a, 0, z)
      }
      const door = mouth(kind, index, row)
      const deck = kind === 'main' && landing(index, row)
      const lower = kind === 'main' && (index === 12 || index === 21) && row > 10 && row <= stadium.plan.main.cross
      const h = door || lower ? z : rowLine(kind, deck ? 9 : row).floor
      if (h > z + 0.001) p.band('riser', [a, z], [a, h], left, right)
      p.band(door || lower ? 'tunnel' : deck ? 'access_deck' : 'terrace', [a, h], [b, h], left, right)
      for (const [i, lo, hi] of [[index, u0, left], [index + 1, right, u1]]) {
        const onLanding = deck && Math.abs(i - 17) >= 6 && Math.abs(i - 17) <= 7
        if (onLanding) p.band('access_deck', [a, h], [b, h], lo, hi)
        else stairs(p, kind, i, row, lo, hi, h)
      }
      if (row === end || door || lower || deck) cap(a, b, 0, h)
      last = b
      z = h
    }
  }
  const rear = last + (group === 'end' ? 1.85 : 1.55)
  if (group === 'centre' && list.length === 1) {
    p.band('riser', [last, z], [last, z + 0.26], u0 + 0.37, u1 - 0.37)
    p.band('concourse', [last, z + 0.26], [last + 0.83, z + 0.26], u0 + 0.37, u1 - 0.37)
    last += 0.83
    z += 0.26
  }
  p.band('concourse', [last, z], [rear, z], u0, u1)
  p.band('retaining', [rear, z], [rear, 0], u0, u1)
  cap(last, rear, 0, z)
}

export function build(add) {
  for (const [stand, deck] of Object.entries(decks)) {
    const p = onDeck(add, deck), count = stand === 'main' || stand === 'back' ? 34 : 10
    for (let i = 0; i < count; i++) panel(p, stand, i)
  }
  const plane = (name, x, y, z) => block(add, name, [-x, x], [-y, y], [z, z], ['low_x', 'low_y', 'high_x', 'high_y', 'bottom'])
  plane('track', 150, 125, -0.06)
  plane('grass_border', d.lawn_length / 2, d.lawn_width / 2, -0.035)
}
