// 原点は椅子を置く印。足を着く床を高さ0、前を +y とする。
// 開いた椅子の正中線から 2 mm 外した断面を取る。左右の継ぎ目に沿って切らない。
function section({ attributes, index }, x = .002) {
  const p = attributes.position.array, tri = index.array, lines = []
  for (let t = 0; t < tri.length; t += 3) {
    let y, z
    for (let k = 0; k < 3; k++) {
      const a = 3 * tri[t + k], b = 3 * tri[t + (k + 1) % 3]
      if ((p[a] < x) === (p[b] < x)) continue
      const u = (x - p[a]) / (p[b] - p[a]), h = p[a + 1] + u * (p[b + 1] - p[a + 1]), v = p[a + 2] + u * (p[b + 2] - p[a + 2])
      if (y !== undefined) lines.push([y, z, h, v])
      y = h; z = v
    }
  }
  return lines
}
const cross = (a, b, c, d, x) => a === c || (x - a) * (x - c) > 0 ? -Infinity : b + (d - b) * (x - a) / (c - a)

// 正面からは座面の裏、後ろからは背もたれに札を沿わせる。座席の前後は +1、-1 で渡す。
export function chairSide(g, x, side) {
  const lines = section(g, x)
  return (z, center, reach) => {
    let out = -Infinity
    for (const [a, b, c, d] of lines) {
      const y = cross(b, a, d, c, z)
      if (Number.isFinite(y) && (center == null || Math.abs(y - center) <= reach)) out = Math.max(out, side * y)
    }
    return side * out
  }
}

// 腰と背が触れる所。断面を測るのは椅子の型ごとに一度だけ。
export function seatFit(open) {
  const lines = section(open)
  const heights = [-.185, -.145, -.105].map(y => {
    let z = -Infinity
    for (const [a, b, c, d] of lines) {
      const h = cross(a, b, c, d, y)
      if (h > .28 && h < .53) z = Math.max(z, h)
    }
    return z
  })
  const seat = heights.sort((a, b) => a - b)[1]
  if (!Number.isFinite(seat)) return null
  // 着座姿勢の背中は腰から 10 cm 上がるごとに約 16 mm 後ろへ傾く。
  let back = -Infinity
  for (const [slice, curve] of [[lines, 0], [section(open, .106), .009], [section(open, -.106), .009]]) {
    for (const h of [.068, .095, .13, .18, .23, .28, .32, .36, .40, .44]) for (const [a, b, c, d] of slice) {
      const y = cross(b, a, d, c, seat + h)
      if (y < -.14) back = Math.max(back, y + .16 * h - curve)
    }
  }
  return { seat, back: Number.isFinite(back) ? back : null }
}

// フードやダウンの背中が厚いときは、その分だけ上体を起こして前に寄せる。
export function leanForCoat(person) {
  if (person.pose !== 'sit') return 0
  if(Number.isFinite(person.head?.fitLean))return person.head.fitLean
  const v = person.lods[0].attributes.position.array
  let lean = 0
  for (let k = 0; k < v.length; k += 3) {
    const h = v[k + 2] - .4
    if (Math.abs(v[k]) <= .18 && h > .17 && h < .55) lean = Math.max(lean, (-v[k + 1] - .421 - .16 * h) / (h - .05))
  }
  return lean
}

// 人物の腰の高さは 400 mm、背面は y = -414 mm。向きを変える中心を腰に移す。
export function sit(place, fit, [x, y]) {
  const [vx, vy, size] = place.turn
  const lift = fit.seat - .40 * size, depth = fit.back === null ? 0 : Math.max(-.006, fit.back + .429 * size)
  const pivot = .365 * size
  place.at[0] += x * depth + (vx - x) * pivot
  place.at[1] += y * depth + (vy - y) * pivot
  place.at[2] += lift
  place.feet[0] = Math.max(0, depth - .055)
  place.feet[1] = lift
}
