import { PITCH } from '../../src/field.js'

export const light = { lawn: 0x598342, perimeter: 0xd1d9df, panelBack: 0x222833, dugout: 0x24354b, benchSeat: 0x335384 }
export const ground = ['lawn']

export function build(add, fine = true) {
  const point = (x, y, z) => ({ x, y, z })
  const flat = (name, a, b, c, d, z) => add(name, [point(a, b, z), point(c, b, z), point(c, d, z), point(a, d, z)])
  const wall = (name, a, b, c, d, bottom, top, offset = 0) => {
    const last = offset + Math.hypot(c - a, d - b)
    add(name, [point(a, b, bottom), point(c, d, bottom), point(c, d, top), point(a, b, top)], [offset, 0, last, 0, last, 1, offset, 1])
  }
  // 軽い3Dのピッチ内は共通の芝だけを描く。同じ高さにもう1枚重ねると縞がちらつく。
  if (fine) flat('lawn', -59, -41, 59, 42, 0)
  else {
    const x = PITCH.length / 2, y = PITCH.width / 2
    flat('lawn', -59, -41, 59, -y, 0)
    flat('lawn', -59, y, 59, 42, 0)
    flat('lawn', -59, -y, -x, y, 0)
    flat('lawn', x, -y, 59, y, 0)
  }
  wall('perimeter', 51.7, 39.5, -51.7, 39.5, 0.04, 0.93)
  wall('panelBack', -51.7, 39.58, 51.7, 39.58, 0.04, 0.93)
  for (const s of [-1, 1]) {
    const x = s * 56.8
    wall('perimeter', x, -33 * s, x, 33 * s, 0.04, 0.9, 110)
    wall('panelBack', x + s * 0.08, 33, x + s * 0.08, -33, 0.04, 0.9)
    const start = s * 4.1, end = s * 16.1
    wall('dugout', start, -40.1, end, -40.1, 0, 1.58)
    flat('dugout', start, -40.1, end, -39.35, 1.58)
    for (const x of [start, end]) wall('dugout', x, -40.1, x, -39.35, 0, 1.58)
    for (let i = 0; i < 18; i++) {
      const a = start + s * (0.35 + 0.63 * i), b = a + s * 0.55
      wall('benchSeat', a, -39.53, b, -39.53, 0.38, 1.07)
      flat('benchSeat', a, -39.53, b, -39.04, 0.4)
    }
  }
}
