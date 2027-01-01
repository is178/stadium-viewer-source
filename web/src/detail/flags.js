import { KIND } from './mesh.js'
import { mix } from '../pen.js'

export function flag(mesh, { from: [x, y, z], along, front, colour, id, h }, kind) {
  const lean = (h(3) - 0.5) * 1.3, way = h(5) < 0.5 ? -1 : 1, high = 1.5 + 1.3 * h(4), long = high * (1.25 + 0.35 * h(8)), pole = high + 1.1 + 0.8 * h(9), droop = 0.25 + 0.6 * h(10), phase = h(11) * 6.28
  const at = (a, b, c) => [x + along[0] * a + front[0] * c, y + along[1] * a + front[1] * c, z + b], [c, s] = [Math.cos(lean), Math.sin(lean)]
  const cloth = (t, u) => { const b = pole - high * (1 - u), wave = t * (0.16 + 0.3 * t) * Math.sin(t * 7.5 + u * 1.6 + phase), out = t * long * (1 - 0.14 * droop * t); return at(s * b + way * c * out, c * b - way * s * out * 0.7 - droop * long * 0.45 * t * t - 0.12 * (1 - u) * t * Math.sin(t * 6 + phase), 0.25 + wave * high * 0.45) }
  mesh.beam(at(0, 0, 0), at(s * pole, c * pole, 0.25), 0.045, 0xc9ccca, kind)
  for (let j = 0; j < 7; j++) for (let k = 0; k < 3; k++) { const [t0, t1, u0, u1] = [j / 7, (j + 1) / 7, k / 3, (k + 1) / 3]; mesh.quad(cloth(t0, u0), cloth(t1, u0), cloth(t1, u1), cloth(t0, u1), colour, kind, [id + t0, u0, id + t1, u0, id + t1, u1, id + t0, u1]) }
}

// 2点から垂らす幕。壁に掛けるときは、上端から折り返す位置 drop と壁からの張り出し depth を渡す。
// word は共通の横断幕に使う言葉の番号（signs.js）。独自の柄を描くときは 0 のままにする。
export function hang(mesh, a, b, height, colour, { over, lower = colour, word = 0, kind = KIND.cloth } = {}) {
  const base = 2 * word
  const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy)
  const steps = Math.ceil(length / .19), seed = a[0] + a[1]
  const rows = over ? [0, over.drop / height, .54, .77, 1] : [0, .2, .4, .6, .8, 1]
  const at = (x, down) => {
    const offset = x * length, pin = Math.sin(x * Math.round(length) * Math.PI) ** 2
    const phase = seed + offset * 6.5 + down * Math.sin(offset * 2.7 + seed)
    const ripple = (Math.sin(phase) + .51 * Math.sin(phase * 1.7)) * (over ? .037 : .09)
    const bow = over ? (down === 0 ? .023 : over.depth) : Math.sin(phase * .18) * .26 * down ** 2
    const depth = bow + ripple * down
    const hem = Math.sin(x * Math.PI) * (.063 + .025 * Math.cos(seed)) + .05 * (x - .5) * Math.sin(seed)
    const sag = over ? .026 * pin * (1 - down) + hem * down ** 2 : .015 * down
    const drift = over ? (.5 - x) * .035 : .12 - .2 * x + .06 * Math.cos(a[0])
    const t = x + down ** 2 * drift
    return [mix(a[0], b[0], t) + depth * dy / length, mix(a[1], b[1], t) - depth * dx / length, mix(a[2], b[2], t) - height * down - sag + ripple * down * .38]
  }
  for (let j = 0; j < rows.length - 1; j++) {
    const u = rows[j], v = rows[j + 1]
    for (let i = 0; i < steps; i++) {
      const x = i / steps, y = (i + 1) / steps
      mesh.quad(at(x, v), at(y, v), at(y, u), at(x, u), u < .54 ? colour : lower, kind, [base + x, 1 - v, base + y, 1 - v, base + y, 1 - u, base + x, 1 - u])
    }
  }
}
