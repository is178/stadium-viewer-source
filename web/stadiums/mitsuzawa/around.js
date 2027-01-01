import { data } from './geometry.js'
import { kit } from './shape.js'

const { hospital, boxes, far, shed, houses, trees, poles } = data.around

// スタジアムの外に見える建物と木と、遠くの地平線。shape.js と同じ、名前の付いた四角形の集まり。
export function buildAround() {
  const { out, quad, strip, ribbon } = kit(), p = (x, y, z) => ({ x, y, z })
  // 正面の折れ線（x の大きい順）の、x が from から to までの部分。off だけ、スタジアムの側へ出す。
  const cut = (line, from, to, off = 0) => {
    const on = x => { const i = line.findIndex(([v], k) => k && v <= x), [[x0, y0], [x1, y1]] = [line[i - 1], line[i]]; return x0 === x1 ? y1 : y0 + (y1 - y0) * (x - x0) / (x1 - x0) }
    return [[from, on(from)], ...line.filter(([x]) => x < from && x > to), [to, on(to)]].map(([x, y]) => [x, y - off])
  }

  medical(); town(); crowns()
  return out

  // バックの後ろの病院。階ごとの灰色の帯と窓、角のガラスの張り出し、手前の低い棟。
  function medical() {
    const { front, high_to, high_top, top, attic, attic_top, line, storey, storeys, glass, windows, sign, middle, low } = hospital
    const [left, right] = [front[0][0], front.at(-2)[0]], [corner, back] = front.slice(-2)
    strip('hospital', cut(front, left, high_to), 0, high_top); strip('hospital', cut(front, high_to, right), 0, top); strip('hospital', attic, top, attic_top)
    strip('hospitalSide', [corner, attic[1]], 0, top); strip('hospitalSide', [attic[1], back], 0, attic_top); strip('hospitalSide', [front[0], [front[0][0] + 3, front[0][1] + 25]], 0, high_top)
    for (let k = -1; k < storeys; k++) {
      const z = line - k * storey, end = k < 0 ? high_to : right
      if (k >= 0) strip('ledge', cut(front, left, right, 0.1), z - 0.12, z + 0.12)
      strip('hospitalBand', cut(front, left, end, 0.06), z - 2.75, z - 1.55)
      for (const [a, b] of windows) if (b > end) strip('window', cut(front, a, b, 0.1), z - 2.72, z - 1.62)
      if (k >= 0) for (const [a, b] of glass) strip('glass', cut(front, a, b, 0.15), z - storey + 0.2, z - 0.15)
      if (k >= 0) for (const t of [0.12, 0.4, 0.68]) { const [[x0, y0], [x1, y1]] = [attic[1], back], v = w => [x0 + (x1 - x0) * w - 0.08, y0 + (y1 - y0) * w]; strip('window', [v(t), v(t + 0.14)], z - storey + 0.4, z - 0.3) }
    }
    const [[ax, ay], [bx, by]] = sign.front, turn = (x, y) => [x + (by - ay) / Math.hypot(bx - ax, by - ay) * sign.depth, y - (bx - ax) / Math.hypot(bx - ax, by - ay) * sign.depth]
    strip('hospital', sign.front, high_top - 2, sign.top); strip('hospitalSide', [sign.front[1], turn(bx, by)], high_top - 2, sign.top); strip('hospital', sign.box, high_top - 2, sign.box_top); strip('hospitalSide', [sign.box[1], turn(...sign.box[1])], high_top - 2, sign.box_top)
    strip('hospital', middle.front.slice(0, 2), 0, middle.top); strip('hospitalSide', middle.front.slice(1), 0, middle.top); ribbon('ledge', middle.front.slice(0, 2), middle.front.slice(0, 2).map(([x, y]) => [x, y + 12]), middle.top)
    for (const [z0, z1] of middle.bands) { strip('ledge', cut(middle.front.slice(0, 2), 148.7, 66.1, 0.08), z1 + 1.55, z1 + 1.75); for (let x = 146; x > 68; x -= 12.6) strip(x < 84 ? 'shade' : 'window', cut(middle.front.slice(0, 2), x, Math.max(66.5, x - 11.4), 0.08), z0, z1) }
    for (const [z0, z1] of middle.bands) strip('shade', [[65.9, 81], [64.4, 87.6]], z0, z1)
    const face = low.front.slice(0, 4); strip('hospital', face.slice(0, 2), 0, low.left_top); strip('shade', face.slice(1, 3), 0, low.top - 0.6); strip('hospital', face.slice(2, 4), 0, low.top); strip('hospitalSide', low.front.slice(3), 0, low.top); ribbon('ledge', face.slice(2, 4), [[62, 92], [-3, 88]], low.top)
    for (const [a, b, z0, z1] of low.windows) strip('window', cut(face, a, b, 0.08), z0, z1)
  }

  // 木。葉のかたまりを、上ほどすぼむ7角形の輪を積んだ形にする。いちばん下の輪は、地面のすぐ上。
  function crowns() {
    const sides = 7
    trees.forEach(([x, y, r, top], i) => {
      const rings = [[top, 0], [top - r * 0.22, 0.6], [top - r * 0.62, 0.95], [top - r * 1.15, 1], [1.2, 0.72]]
      const spot = ([z, wide], k) => { const a = (k + (i % 5) / 5) * 2 * Math.PI / sides, grow = wide * (1 + 0.1 * Math.sin(k * 2.4 + i)); return p(x + r * grow * Math.cos(a), y + r * grow * Math.sin(a), z) }
      rings.slice(1).forEach((low, n) => { for (let k = 0; k < sides; k++) quad(['leafTop', 'leaf', 'leafSide', 'leafLow'][n], spot(low, k), spot(low, k + 1), spot(rings[n], k + 1), spot(rings[n], k)) })
      strip('trunk', [[x - 0.25, y], [x + 0.25, y]], 0, 1.4)
    })
  }

  // 箱の形の建物と病院の屋上の部屋、屋根の傾いた建物、西側の家並み、遠くの高いビル。
  function town() {
    for (const { front: [a, b], depth, top, windows = [], grooves = [], stacks = [] } of boxes) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], on = (v, back) => [a[0] + ux * v + uy * back, a[1] + uy * v - ux * back], side = (v, d, z = top, back = 0) => strip('hospitalSide', [on(v, back), on(v, back + d)], 0, z)
      strip('hospital', [a, b], 0, top); side(0, depth[0]); side(l, depth[1])
      for (const [v, w, z0, z1] of windows) strip('window', [on(v, -0.06), on(w, -0.06)], z0, z1)
      for (const [v, w, z0, z1] of grooves) strip('shade', [on(v, -0.05), on(w, -0.05)], z0, z1)
      for (const [v, w, z] of stacks) { strip('ledge', [on(v, 5), on(w, 5)], 0, z); for (const e of [v, w]) side(e, w - v, z, 5) }
    }
    for (const { x: [x0, x1], y, top } of far) strip('haze', [[x0, y], [x1, y]], 0, top)
    const { ridge, eave, ridge_top, eave_top } = shed, up = (line, z) => line.map(([x, y]) => [x, y, z])
    ribbon('shedRoof', up(eave, eave_top), up(ridge, ridge_top)); strip('shade', eave.map(([x, y]) => [x, y + 0.6]), 0, eave_top)
    quad('hospital', p(...eave[0], 0), p(...ridge[0], 0), p(...ridge[0], ridge_top), p(...eave[0], eave_top))
    for (const [x, y, w, l, top, tone] of houses) {
      const [x0, x1, y0, y1] = [x - w / 2, x + w / 2, y - l / 2, y + l / 2], eaves = tone === 'white' ? top : top - 1.7, wall = tone === 'white' || tone === 'gray' ? 'houseWhite' : 'house', roof = 'roof_' + tone, along = w > l
      for (const v of [x0, x1]) strip(wall, [[v, y0], [v, y1]], 0, eaves); for (const v of [y0, y1]) strip(wall, [[x0, v], [x1, v]], 0, eaves)
      const [r0, r1] = along ? [p(x0 + 1.5, y, top), p(x1 - 1.5, y, top)] : [p(x, y0 + 1.5, top), p(x, y1 - 1.5, top)], c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([a, b]) => p(a, b, eaves))
      // 白い家は、屋根が平らで、上に小さな部屋が載る。
      if (tone === 'white') { quad(roof, ...c); const [v0, v1, u0, u1] = [x - w * 0.2, x + w * 0.2, y - l * 0.35, y - l * 0.05]; strip(wall, [[v1, u0], [v1, u1], [v0, u1], [v0, u0], [v1, u0]], top, top + 1.6); quad('roof_dark', p(v0, u0, top + 1.6), p(v1, u0, top + 1.6), p(v1, u1, top + 1.6), p(v0, u1, top + 1.6)) }
      const faces = tone === 'white' ? [] : along ? [[c[0], c[1], r1, r0], [c[2], c[3], r0, r1], [c[1], c[2], r1, r1], [c[3], c[0], r0, r0]] : [[c[1], c[2], r1, r0], [c[3], c[0], r0, r1], [c[0], c[1], r0, r0], [c[2], c[3], r1, r1]]
      for (const f of faces) quad(roof, ...f)
      for (const z of [eaves - 2.2, eaves - 4.9]) for (const v of [-0.25, 0.2]) quad('window', ...[[v, z], [v + 0.17, z], [v + 0.17, z + 1.1], [v, z + 1.1]].map(([a, h]) => p(x1 + 0.05, y + a * l, h)))
    }
    // 電柱。腕木の付く物は、上のほうに短い横木が2本ある。
    for (const [x, y, top, arms] of poles) { for (const [a, b] of [[0.13, 0], [0, 0.13]]) quad('pole', p(x - a, y - b, 0), p(x + a, y + b, 0), p(x + a * 0.7, y + b * 0.7, top), p(x - a * 0.7, y - b * 0.7, top)); for (let i = 0; i < arms * 2; i++) quad('pole', p(x, y - 0.9, top - 0.5 - i * 0.6), p(x, y + 0.9, top - 0.5 - i * 0.6), p(x, y + 0.9, top - 0.38 - i * 0.6), p(x, y - 0.9, top - 0.38 - i * 0.6)) }
    const n = 48, r = 300, rise = i => 14.5 + 1.5 * Math.sin(i * 1.7) + 1.2 * Math.sin(i * 0.9 + 2), on = (i, z) => p(r * Math.cos(i * 2 * Math.PI / n), r * Math.sin(i * 2 * Math.PI / n), z)
    for (let i = 0; i < n; i++) { quad('far', on(i, -1), on(i + 1, -1), on(i + 1, rise((i + 1) % n)), on(i, rise(i))); quad('land', p(0, 0, -0.6), on(i, -0.6), on(i + 1, -0.6), p(0, 0, -0.6)) }
  }
}
