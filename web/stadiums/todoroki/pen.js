import { lines, metres, place, stadium } from './geometry.js'

export const p3 = (x, y, z) => ({ x, y, z }), flat = ({ x, y, z }) => [x, y, z], mix = (a, b, k) => a + (b - a) * k
export const pairs = list => list.slice(1).map((b, i) => [list[i], b])

const [bend, middle] = lines.main.map(part => part.to)
const folds = { bowl: stadium.shell.bowl.columns.w, main: [...Array.from({ length: 9 }, (_, i) => bend * i / 8), ...Array.from({ length: 9 }, (_, i) => middle + bend * i / 8)] }
export const facets = (key, from, to, every = 1) => [from, ...folds[key].filter((w, i) => i % every === 0 && w > from + 0.3 && w < to - 0.3), to]

// key は 'bowl'（北→バック→南）か 'main'（南→北）。every を 2 にすると、折る所を1つおきにする。
// 張る面の uv は、band と strip では、横が手前の縁に沿った長さ（m。w が −100 の所で 0）、縦が [s0, z0] の側で 0、[s1, z1] の側で 1。fin と、box の right・left では、横が s。
export function pen(add, key, every = 1) {
  const line = lines[key], at = (w, s, z) => place(line, w, s, z), run = (w, s) => metres(line, -100, w, s)
  const band = (name, [s0, z0], [s1, z1], from, to) => {
    for (const [a, b] of pairs(facets(key, from, to, every))) { const [u, v] = [a, b].map(w => run(w, Math.min(s0, s1))); add(name, [at(a, s0, z0), at(b, s0, z0), at(b, s1, z1), at(a, s1, z1)], [u, 0, v, 0, v, 1, u, 1]) }
  }
  return {
    at, run, band,
    strip(name, profile, from, to) { for (const [p, q] of pairs(profile)) band(name, p, q, from, to) },
    // 線を横切る面。corners は [s, z] を4つ、下の手前・下の奥・上の奥・上の手前の順に。
    fin(name, w, corners) { add(name, corners.map(([s, z]) => at(w, s, z)), corners.flatMap(([s], i) => [s, i >> 1])) },
    // 線に沿う箱。skip に、張らない面を書く（front ピッチの側、back、left w の大きい側、right、top、bottom）。
    box(name, [w0, w1], [s0, s1], [z0, z1], skip = ['bottom']) {
      const face = (key, draw) => skip.includes(key) || draw()
      face('front', () => band(name, [s0, z0], [s0, z1], w0, w1)); face('back', () => band(name, [s1, z0], [s1, z1], w0, w1)); face('top', () => band(name, [s0, z1], [s1, z1], w0, w1)); face('bottom', () => band(name, [s0, z0], [s1, z0], w0, w1))
      for (const [key, w] of [['right', w0], ['left', w1]]) face(key, () => add(name, [at(w, s0, z0), at(w, s1, z0), at(w, s1, z1), at(w, s0, z1)], [s0, 0, s1, 0, s1, 1, s0, 1]))
    }
  }
}

export function block(add, name, [x0, x1], [y0, y1], [z0, z1], skip = ['bottom']) {
  const face = (key, list, long) => skip.includes(key) || add(name, list.map(p => p3(...p)), [0, 0, long, 0, long, 1, 0, 1])
  face('west', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], x1 - x0); face('east', [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], x1 - x0)
  face('south', [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], y1 - y0); face('north', [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], y1 - y0)
  face('top', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], x1 - x0); face('bottom', [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], x1 - x0)
}
