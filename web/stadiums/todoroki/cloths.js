import { blockOf, lines, place, rowAt, stadium, stretch } from './geometry.js'
import { mix } from './pen.js'
import { flag } from '../../src/detail/flags.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { hash } from '../../src/detail/random.js'
import { albedo } from '../../src/detail/shade.js'
import { WORDS } from '../../src/detail/signs.js'

const { edge, wall, flags } = stadium.shell.bowl.cloths, AWAY = 0xff0000
const [white, pale, sky, blue, black, yellow, red] = [0xe4e8ee, 0xa9cdef, 0x62aae8, 0x3a78cf, 0x1c2029, 0xf2dc3c, 0xcf3038].map(hex => albedo(hex)), ADS = { white, black, yellow, red }
const TONES = { home: [white, pale, white, sky, white, pale, blue, white, pale, sky, white, black], broad: [pale, white, pale], away: [AWAY, white, AWAY, black, AWAY, white] }

const at = (w, s, z) => { const p = place(lines.bowl, w, s, z); return [p.x, p.y, p.z] }

function cloth(mesh, profile, [from, to], colour, word) {
  const low = profile[0][1], tall = profile.at(-1)[1] - low, n = Math.ceil((to - from) / 2.5)
  for (let k = 0; k < n; k++) for (let j = 0; j + 1 < profile.length; j++) {
    const [a, b] = [k, k + 1].map(v => mix(from, to, v / n)), [u, v] = [k, k + 1].map(v => word * 2 + v / n), [[s0, z0], [s1, z1]] = profile.slice(j, j + 2), [y0, y1] = [z0, z1].map(z => (z - low) / tall)
    mesh.quad(at(a, s0, z0), at(b, s0, z0), at(b, s1, z1), at(a, s1, z1), colour, KIND.cloth, [u, y0, v, y0, v, y1, u, y1])
  }
}
function hang(mesh, profile, [from, to], tones, seed) {
  const [[s, low]] = profile, tall = profile.at(-1)[1] - low
  for (let w = from, i = 0; to - w > tall * 1.5; i++) {
    const word = (i * 3 + seed) % 8, long = Math.min(to - w, WORDS[word][1] * tall * 0.67 * (1 + 0.3 * hash(i, seed, 1)) / stretch(lines.bowl, w, s))
    cloth(mesh, profile, [w, w + long - 0.06], tones[hash(i, seed, 2) * tones.length | 0], word); w += long
  }
}

export const pieces = {
  edgecloth({ mesh }) {
    const { foot, nose, head } = edge
    for (const { team, w, double } of edge.runs) if (double) { hang(mesh, [foot, nose], w, TONES[team], 1 + w[0] | 0); hang(mesh, [nose, head], w, TONES[team], 4 + w[0] | 0) } else hang(mesh, [foot, nose, head], w, TONES[team], w[0] | 0)
  },
  wallcloth({ mesh }) {
    const profile = wall.z.map(z => [wall.s, z])
    for (const { team, w } of wall.runs) hang(mesh, profile, w, TONES[team], w[0] | 0)
    wall.ads.forEach(([from, to, colour], i) => cloth(mesh, profile, [from, to], ADS[colour], 8 + i * 3 % 8))
  }
}

export function supporterFlags() {
  const mesh = new Mesher(), home = [white, sky, blue, black]
  let id = 0
  for (const { block: code, w: [from, to], count, team } of flags) for (let i = 0; i < count; i++) {
    const h = k => hash(i, k, from | 0), w = from + (to - from) * (i + h(1)) / count, { s, floor } = rowAt(blockOf(code), 2 + (h(2) ** 1.5 * 9 | 0)), [x, y] = at(w, s, 0), [x1, y1] = at(w, s - 1, 0), front = [x1 - x, y1 - y]
    flag(mesh, { from: [x, y, floor + 1.7], along: [-front[1], front[0]], front, colour: team === 'away' ? h(6) > 0.6 ? white : AWAY : home[h(6) * 4 | 0], id: 10 * ++id, h }, KIND.flag)
  }
  return mesh
}
