import { stadium } from './geometry.js'
import { deckOf, lengthTo, point } from './pen.js'
import { lipOf } from './rails.js'
import { benches } from './rows.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { hash } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'
import { WORDS } from '../../src/detail/signs.js'

const { boards, banners, flags } = stadium.shell.match
const AWAY = 0xff0000, [red, deep, orange, yellow, white, black] = [0xd3202c, 0xa31722, 0xe57a26, 0xe9b83c, 0xe6e6e2, 0x1b1c20].map(hex => albedo(hex))
const TONES = { home: [red, orange, red, yellow, deep, red, white], away: [AWAY, white, AWAY, black] }, POLES = { home: [red, red, orange, white, deep], away: [AWAY, AWAY, white] }

export function pitchBoards(mesh) {
  const { high, low, runs } = boards
  for (const [[x0, y0], [x1, y1]] of runs) {
    const long = Math.hypot(x1 - x0, y1 - y0), back = [(y1 - y0) / long * 0.12, -(x1 - x0) / long * 0.12], at = (k, off, z) => [x0 + (x1 - x0) * k + back[0] * off, y0 + (y1 - y0) * k + back[1] * off, z]
    mesh.quad(at(0, 0, low), at(1, 0, low), at(1, 0, high), at(0, 0, high), 0x1a3f9e, KIND.board, [0, 0, long, 0, long, 1, 0, 1])
    mesh.quad(at(0, 1, low), at(1, 1, low), at(1, 1, high), at(0, 1, high), 0x2a2c30, KIND.boardBack, [0, 0, long, 0, long, 1, 0, 1]); mesh.quad(at(0, 0, high), at(1, 0, high), at(1, 1, high), at(0, 1, high), 0x2a2c30)
  }
}
export function cloths(mesh) {
  for (const [line, { deck: name, u: [from, to], z: [low, high], team }] of banners.entries()) {
    const deck = deckOf(...name.split(' ')), s = lipOf(deck) - 0.16, tall = high - low
    for (let u = from, i = 0; to - u > tall * 1.5; i++) {
      const word = (i * 3 + line) % 8, per = lengthTo(deck, u + 0.5, s) - lengthTo(deck, u - 0.5, s), long = Math.min(to - u, WORDS[word][1] * tall * 0.67 * (1 + 0.3 * hash(i, line, 1)) / per), n = Math.ceil(long / 2.5), colour = TONES[team][hash(i, line, 2) * TONES[team].length | 0]
      for (let k = 0; k < n; k++) { const [a, b] = [k, k + 1].map(v => u + (long - 0.08) * v / n), [p, q] = [k, k + 1].map(v => word * 2 + v / n); mesh.quad(point(deck, a, s, low), point(deck, b, s, low), point(deck, b, s, high), point(deck, a, s, high), colour, KIND.cloth, [p, 0, q, 0, q, 1, p, 1]) }
      u += long
    }
  }
}
export function supporterFlags() {
  const mesh = new Mesher(); let id = 0
  for (const { team, stand, rows: [first, last], reach, count } of flags) {
    const list = benches.filter(bench => bench.stand === stand && !bench.seatless && bench.row >= first && bench.row <= last && Math.abs(bench.at(bench.middle(0), 0, 0)[1]) < reach)
    for (let i = 0; i < count; i++) {
      const h = k => hash(i, k, team.length), { count: chairs, middle, at } = list[(i + h(1)) / count * list.length | 0], m = middle(h(2) * chairs | 0), [x, y, z] = at(m, 0, 1.7), [x1, y1] = at(m, -1, 0), front = [x1 - x, y1 - y]
      flag(mesh, { from: [x, y, z], along: [-front[1], front[0]], front, colour: POLES[team][h(6) * POLES[team].length | 0], id: 10 * ++id, h }, KIND.flag)
    }
  }
  return mesh
}
