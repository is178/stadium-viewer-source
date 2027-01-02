import { block, p3 } from '../../src/pen.js'
import { blocks, d, isEnd } from './geometry.js'
import { levels, onDeck } from './stands.js'

export const light = {
  apron: 0x46785d, track: 0xa65d52, lane: 0xe5dfd9, sand: 0xceb98f,
  pressGlass: 0x334752, pressFrame: 0xbdc7cb, fascia: 0x1e4671, access: 0x121c27,
  suite: 0xe2e4df, deepWall: 0xc5c9c9
}
export const ground = ['track', 'lane', 'sand', 'apron']

function oval(add, name, inner, outer, z) {
  for (const side of [-1, 1]) {
    const at = (angle, r) => p3(side * (d.track_straight / 2 + Math.sin(angle) * r), side * Math.cos(angle) * r, z)
    for (let j = 0; j < 64; j++) {
      const a = Math.PI * j / 64, b = Math.PI * (j + 1) / 64
      add(name, [at(a, inner), at(b, inner), at(b, outer), at(a, outer)])
    }
    const point = (s, r) => p3(s * d.track_straight / 2, side * r, z)
    add(name, [point(-1, inner), point(1, inner), point(1, outer), point(-1, outer)])
  }
}
function groundLevel(add) {
  add('apron', [p3(-115, -102, -.06), p3(115, -102, -.06), p3(115, 102, -.06), p3(-115, 102, -.06)])
  const r = d.track_inner_radius, lanes = d.track_lanes, w = d.lane_width
  oval(add, 'track', r, r + lanes * w, -.035)
  for (let i = 0; i <= lanes; i++) {
    const radius = r + w * i
    oval(add, 'lane', radius - .025, radius + .025, -.02)
  }
  for (const x of [-34, 34]) block(add, 'sand', [x - 4.65, x + 4.65], [52, 55], [-.05, .01], ['bottom', 'low_x', 'high_x', 'low_y', 'high_y'])
}

function windowRow(deck, [lo, hi], depth, bottom, top, panes) {
  deck.band('pressGlass', [depth, bottom], [depth, top], lo, hi)
  for (let i = 0; i <= panes; i++) {
    const u = lo + (hi - lo) * i / panes
    deck.box('pressFrame', [u - .07, u + .07], [depth - .12, depth], [bottom, top], ['bottom', 'back'])
  }
  for (const z of [bottom, top]) deck.band('pressFrame', [depth - .11, z - .08], [depth - .11, z + .08], lo, hi)
}

function rooms(add) {
  const main = onDeck(add, 'main')
  for (const span of [[-47.25, -2.6], [2.6, 59.85]]) windowRow(main, span, 69.46, 0, 2.83, Math.round((span[1] - span[0]) / 1.7))
  main.band('access', [70.3, 0], [70.3, 2.9], -2.7, 2.7)
  main.band('deepWall', [77.45, 0], [77.45, 9.5], -50.23, 52.43)
  for (const u of [-50.23, 52.43]) main.fin('deepWall', u, [[77.45, 0], [83.8, 0], [83.8, 10.7], [77.45, 9.5]])
  main.box('suite', [-47.25, 59.85], [83.8, 91], [0, 16.2], [])
  windowRow(main, [-40, 51], 83.39, 12.85, 15.88, 37)
  main.box('fascia', [-40.6, 51.6], [81.1, 85.3], [15.88, 16.8], [])
  main.box('suite', [-36, 47], [85.4, 91.5], [16.2, 18.4], [])
  windowRow(main, [-29, 41], 85.14, 16.83, 18.24, 33)
  main.box('suite', [-29.2, 41.2], [84.8, 91.6], [18.23, 18.6], [])
  const back = onDeck(add, 'back')
  for (let i = -4; i < 4; i++) windowRow(back, [i * 7.2, i * 7.2 + 7.2], 71, 4.12, 5.9, 4)
  windowRow(back, [-37.7, 37.7], 71.72, 8.12, 10.92, 28)
  for (const side of [-1, 1]) {
    back.fin('deepWall', side * 63.28, [[64.2, 0], [75, 0], [75, 14], [64.2, 9.8]])
    back.fin('deepWall', side * 38.93, [[70.4, 0], [83.3, 0], [83.3, 19.2], [70.4, 12.5]])
  }
  back.band('deepWall', [74.75, 0], [74.75, 14.4], -63.28, 63.28)
  for (const b of blocks) {
    const { rear, last } = levels(b), deck = onDeck(add, b.stand)
    if (isEnd(b)) continue
    const foot = b.stand === 'back' && b.tier === 1 ? last.floor : 0
    const top = last.floor + (b.tier === 1 ? 2 : 1.28)
    deck.band('deepWall', [rear + .03, foot], [rear + .03, top], ...b.span)
  }
}

export function build(add) {
  groundLevel(add)
  rooms(add)
}
