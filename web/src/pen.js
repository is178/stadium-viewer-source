// 段や壁の面を書く道具。軽い3Dと光線の検査も使うので、three.js と web/src/detail/ を読み込まない。
export const p3 = (x, y, z) => ({ x, y, z }), flat = ({ x, y, z }) => [x, y, z], mix = (a, b, k) => a + (b - a) * k
export const pairs = list => list.slice(1).map((b, i) => [list[i], b])

// 列の並ぶ線に沿って書く。u は線に沿った位置、s は後ろへの長さ、z は高さ（m）。
//   at(u, s, z)     その場所を、ピッチの座標 { x, y, z } にする
//   run(u, s)       線の端からの長さ（m）。曲がった線で、s ごとに長さが変わるときに渡す
//   facets(a, b)    a から b までを、平らな面に分ける所の並び（両端も入れる）。曲がった線のときに渡す
// add(名前, [4つの点], uv) の uv は、横が長さ（m）、縦が手前（下）の端で 0、奥（上）の端で 1。
export function pen(add, { at, run = u => u, facets = (a, b) => [a, b] }) {
  const band = (name, [s0, z0], [s1, z1], from, to) => {
    for (const [a, b] of pairs(facets(from, to))) { const [u, v] = [a, b].map(w => run(w, Math.min(s0, s1))); add(name, [at(a, s0, z0), at(b, s0, z0), at(b, s1, z1), at(a, s1, z1)], [u, 0, v, 0, v, 1, u, 1]) }
  }
  return {
    at, run, band,
    // 断面の折れ線 [[s, z], …] を、from から to まで張る。
    strip(name, profile, from, to) { for (const [p, q] of pairs(profile)) band(name, p, q, from, to) },
    // 線を横切る面。corners は [s, z] を4つ、下の手前・下の奥・上の奥・上の手前の順に。
    fin(name, u, corners) { add(name, corners.map(([s, z]) => at(u, s, z)), corners.flatMap(([s], i) => [s, i >> 1])) },
    // 線に沿う箱。skip に、張らない面を書く（front ピッチの側、back、left は u の大きい側、right、top、bottom）。
    box(name, [u0, u1], [s0, s1], [z0, z1], skip = ['bottom']) {
      const face = (key, draw) => skip.includes(key) || draw()
      face('front', () => band(name, [s0, z0], [s0, z1], u0, u1)); face('back', () => band(name, [s1, z0], [s1, z1], u0, u1)); face('top', () => band(name, [s0, z1], [s1, z1], u0, u1)); face('bottom', () => band(name, [s0, z0], [s1, z0], u0, u1))
      for (const [key, u] of [['right', u0], ['left', u1]]) face(key, () => add(name, [at(u, s0, z0), at(u, s1, z0), at(u, s1, z1), at(u, s0, z1)], [s0, 0, s1, 0, s1, 1, s0, 1]))
    }
  }
}

// ピッチの座標（x、y、z）で書く箱。skip は、low_x・high_x・low_y・high_y・top・bottom。
export function block(add, name, [x0, x1], [y0, y1], [z0, z1], skip = ['bottom']) {
  const face = (key, corners, from, to) => skip.includes(key) || add(name, corners.map(p => p3(...p)), [from, 0, to, 0, to, 1, from, 1])
  face('low_y', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], x0, x1); face('high_y', [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], x0, x1)
  face('low_x', [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], y0, y1); face('high_x', [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], y0, y1)
  face('top', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], x0, x1); face('bottom', [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], x0, x1)
}
