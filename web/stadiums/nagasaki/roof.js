export const roofColors = {
  roofTop: 0x7a7b76, roofEave: 0x393e46, roofTrim: 0xc2c7c7, roofRib: 0x46474b,
  roofPurlin: 0x424852, roofUpper: 0x323944, roofChord: 0x404551, roofWeb: 0x36383c,
  roofV: 0x363a42, roofCross: 0x343944, roofPost: 0x50555b, roofTie: 0x474d55, roofTail: 0x404551,
  roofGusset: 0x595e67, roofWalk: 0x373d46, roofSpeaker: 0x21232b,
  roofLampCase: 0x525964, roofLamp: 0x636a70,
  canopyTop: 0xbcd9df, canopyRafter: 0x4d585f, canopyGrid: 0x75858a,
  canopyGirder: 0x394146, canopySpeaker: 0x282c31, canopyTie: 0x737e85,
}

const main = {
  point: (u, d, z) => ({ x: u, y: -d, z }),
  z: 29.9, soffit: 29.1,
  spans: [[39.7, -58.3, 58.3], [51.7, -69, 71], [75, -69, 71]],
}

function goal(sign, z, west, east, flare, back, support) {
  const span = d => [d, west - Math.min(14, d - 58.2), east + flare * (d - 58.2)]
  return {
    point: (u, d, h) => ({ x: sign * d, y: u, z: h }),
    z, soffit: 25.35, support, spans: [span(58.2), span(72.2), span(back)],
  }
}

const north = goal(1, 25.85, -42.9, 35.5, .43, 94, 85.7)
const south = goal(-1, 26, -43.4, 35.6, .44, 93, 85.3)
const canopy = {
  point: (u, d, z) => ({ x: u, y: d, z }),
  z: 31.65, spans: [[38.6, -75, 75], [53.7, -75, 75]],
}
const stands = [main, north, south]

export const roofPlanes = [...stands, canopy].flatMap(stand => {
  const { spans, point, z } = stand
  return spans.slice(1).map(([d, left, right], i) => {
    const [start, lo, hi] = spans[i]
    const line = [point(lo, start), point(hi, start), point(right, d), point(left, d)]
      .map(({ x, y }) => [x, y])
    if (stand === main || stand === north) line.reverse()
    return { line, z, glass: stand === canopy }
  })
})

function bounds(spans, depth) {
  const i = depth <= spans[1][0] ? 1 : 2
  const [a, l, r] = spans[i - 1], [b, endL, endR] = spans[i]
  const t = (depth - a) / (b - a)
  return [l + (endL - l) * t, r + (endR - r) * t]
}

function members(add, point, detail) {
  const face = (name, ...corners) => add(name, corners.map(p => point(...p)))
  function bar(name, a, b, width, height = width, round = false) {
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]
    const flat = Math.hypot(x, y), length = Math.hypot(flat, z)
    const nx = flat ? -y / flat : 1, ny = flat ? x / flat : 0
    function edge(p, side, up) {
      const s = side * width / 2, h = up * height / (2 * length)
      return point(p[0] + nx * s - ny * z * h, p[1] + ny * s + nx * z * h, p[2] + flat * h)
    }
    const ring = round && detail ? hex : square
    const start = ring.map(([s, h]) => edge(a, s, h))
    const end = ring.map(([s, h]) => edge(b, s, h))
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length
      add(name, [start[i], start[j], end[j], end[i]])
    }
    if (!round) {
      add(name, start.reverse())
      add(name, end)
    }
  }
  const tube = (name, a, b, diameter) => bar(name, a, b, diameter, diameter, true)
  return { face, bar, tube, detail }
}

const square = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
const hex = Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3), Math.sin(i * Math.PI / 3)])

function metalRoof(stand, { face, bar, detail }) {
  const { spans, z, soffit } = stand
  const [front, left, right] = spans[0], [back, west, east] = spans[2]
  function fascia(u, d, v, e) {
    face('roofEave', [u, d, soffit], [v, e, soffit], [v, e, z - .12], [u, d, z - .12])
    face('roofTrim', [u, d, z - .12], [v, e, z - .12], [v, e, z], [u, d, z])
    bar('roofPurlin', [u, d, soffit + .06], [v, e, soffit + .06], .14, .12)
  }
  fascia(left, front, right, front)
  fascia(east, back, west, back)
  for (let i = 1; i < spans.length; i++) {
    const [d, a, b] = spans[i - 1], [e, c, f] = spans[i]
    fascia(a, d, c, e)
    if (stand === main) fascia(f, e, b, d)
  }
  if (stand !== main) fascia(east, back, right, front)
  const bays = Math.round((back - front) / 2.4)
  for (let i = 1; i < bays; i++) {
    const d = front + (back - front) * i / bays
    const [lo, hi] = bounds(spans, d)
    bar('roofPurlin', [lo + .05, d, z - .29], [hi - .05, d, z - .29], .14, .32)
  }
  if (!detail) return
  for (let i = 1; i < spans.length; i++) {
    const [a, l0, r0] = spans[i - 1], [b, l1, r1] = spans[i]
    for (let u = Math.ceil(l1 / .4) * .4; u < r1; u += .4) {
      const ratio = u < l0 ? (l0 - u) / (l0 - l1) : u > r0 ? (u - r0) / (r1 - r0) : 0
      const start = a + (b - a) * ratio
      if (b - start < .3) continue
      face('roofRib', [u - .07, start, z - .015], [u, start, z - .135], [u, b, z - .135], [u - .07, b, z - .015])
      face('roofRib', [u, start, z - .135], [u + .07, start, z - .015], [u + .07, b, z - .015], [u, b, z - .135])
    }
  }
}

function chord({ face, bar, detail }, name, u, [d, h, thickness], [e, k, next]) {
  if (!detail) {
    bar(name, [u, d, h], [u, e, k], .28, thickness)
    return
  }
  const edge = (v, sign, depth, z, size) => [u + v, depth, z + sign * size / 2]
  for (const side of [-1, 1]) {
    face(name, edge(-.18, side, d, h, thickness), edge(.18, side, d, h, thickness),
      edge(.18, side, e, k, next), edge(-.18, side, e, k, next))
  }
  face(name, edge(0, -1, d, h, thickness), edge(0, 1, d, h, thickness),
    edge(0, 1, e, k, next), edge(0, -1, e, k, next))
}

function truss(stand, frame, u, joints, half) {
  const { bar, tube, detail } = frame
  const { z, spans } = stand
  const ceiling = z - .49, back = spans[2][0], [start, lo, hi] = spans[0]
  const front = Math.max(start + .15, joints[0][0] - 3.1)
  const [left, right] = bounds(spans, front)
  function local(d, side) {
    const end = u + side * half
    const tip = Math.max(left + .12, Math.min(right - .12, end))
    return [tip + (end - tip) * (d - front) / (back - .2 - front), d, ceiling]
  }
  for (const side of [-1, 1]) {
    const end = local(front, side)
    bar('roofUpper', end, local(back - .2, side), .23, .3)
    if (u + side * half > lo && u + side * half < hi)
      bar('roofPurlin', [end[0], start + .05, ceiling], end, .16, .23)
  }
  for (let i = 0; i < joints.length; i++) {
    const [d, h, size] = joints[i]
    const at = [u, d, h + size / 2 - .025]
    if (i > 0) {
      const tail = stand !== main && d > stand.support
      chord(frame, tail ? 'roofTail' : 'roofChord', u, joints[i - 1], joints[i])
    }
    if (detail) {
      bar('roofGusset', [u, d - .22, h], [u, d + .22, h], .33, size + .03)
      if (i) {
        const prev = joints[i - 1][0]
        tube('roofWeb', local(prev, -1), local(d, 1), .085)
        tube('roofWeb', local(prev, 1), local(d, -1), .085)
      }
    }
    for (const side of [-1, 1]) {
      tube('roofWeb', at, local(d, side), .16)
      if (i === 0) tube('roofWeb', at, local(front, side), .13)
      if (i + 1 < joints.length) tube('roofWeb', at, local(joints[i + 1][0], side), .15)
    }
  }
}

function mainTrusses(frame) {
  const { bar, tube, detail } = frame
  const pitch = 8.05, depth = 64.4
  const half = 1.98
  bar('roofCross', [-8 * pitch, depth, 24.2], [8 * pitch, depth, 24.2], .26, .48)
  for (let i = -8; i <= 8; i++) {
    const u = i * pitch, outer = Math.abs(i) === 8
    const nodes = [[52.2, 26.2, .35], [58.1, 25.25, .43], [depth, 24.2, .55], [69.4, 24.8, .5], [74.5, 25.4, .38]]
    if (!outer) nodes.unshift([46.3, 27, .28])
    truss(main, frame, u, nodes, half)
    const rear = outer ? 69.4 : 68.4
    bar('roofPost', [u, rear, 19.9], [u, rear, 24.7], .32)
    const upper = [u, depth, 23.98]
    tube('roofPost', upper, [u, rear, 20], .33)
    if (detail) tube('roofGusset', upper, [u, depth + (rear - depth) / 6, 23.98 - 3.98 / 6], .43)
    tube('roofTie', [u, 74.5, 25.4], [u, 74.5, 19.8], .15)
  }
  mainArrays(frame, 2 * pitch + half, 3 * pitch - half)
}

function goalTrusses(stand, frame) {
  const { z, support, spans } = stand
  const { bar, tube, detail } = frame
  const pitch = 8.7, rear = spans[2][0] - .55
  bar('roofCross', [stand === north ? -49.8 : -39.4, 79.85, 21.1], [38.9, 79.85, 21.1], .25, .48)
  for (let i = 0; i < 10; i++) {
    const u = -39.4 + pitch * i
    const end = i === 0 || i === 9
    const nodes = [end ? [65.7, 23, .28] : [64.1, 23.5, .28],
      [68.7, 22.65, .34], [74, 21.9, .44], [79.85, 21.1, .55], [support, 20, .6], [rear, 21.25, .4]]
    truss(stand, frame, u, nodes, 2.05)
    const foot = [u, support, 20]
    for (const side of [-1, 1]) tube('roofV', foot, [u + 4.2 * side, support, z - .55], .28)
    bar('roofCross', [u - 4.32, support, z - .53], [u + 4.32, support, z - .53], .32, .39)
    const upper = [u, 79.85, 20.86]
    tube('roofPost', upper, [u, 82.25, 17.7], .24)
    if (detail) tube('roofGusset', upper, [u, 80.28, 20.29], .33)
    tube('roofTie', [u, rear, 21.25], [u, rear, 14], .16)
  }
}

function lamp({ face, bar, detail }, u, d, z) {
  const corner = (x, h, inset) => [u + x, d - .55 * h + .835 * inset, z + .835 * h + .55 * inset]
  const panel = [[-.41, -.24], [.41, -.24], [.41, .24], [-.41, .24]]
  const front = panel.map(([x, h]) => corner(x, h, 0))
  face('roofLamp', ...front)
  if (!detail) return
  const back = panel.map(([x, h]) => corner(x, h, .33))
  face('roofLampCase', ...back)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face('roofLampCase', front[i], front[j], back[j], back[i])
  }
  bar('roofLampCase', corner(0, 0, .3), [u, d + .62, z + .45], .1)
}

function speaker({ bar }, name, u, d, z, beam) {
  for (const offset of [-1, 1]) {
    const x = u + offset
    bar(name, [x, d, z + .35], [x, d, beam], .11)
    bar(name, [x, d - .29, z - .09], [x, d + .29, z + .09], .9, .86)
  }
}

// メインのラインアレイ。点検歩廊の後ろから、客席側に向かって下端が曲がる。
function mainArrays({ bar, tube, detail }, inner, outer) {
  for (const [x, depth, height, back, end] of [[-18.49, 54.98, 25.4, 56.17, 22.78], [20.32, 54.67, 25.31, 55.84, 22.89]]) {
    const side = Math.sign(x)
    bar('roofSpeaker', [side * inner, depth, 29.25], [side * outer, depth, 29.25], .15)
    for (const offset of [-.27, .27])
      tube('roofSpeaker', [x + offset, depth, 29.25], [x + offset, depth, height], .05)
    const count = detail ? 10 : 3
    const at = t => [x, depth + (back - depth) * t * t, height + (end - height) * t]
    for (let i = 0; i < count; i++)
      bar('roofSpeaker', at(i / count), at((i + 1) / count), .7, .6)
  }
}

function lights(stand, frame) {
  const { bar, tube, detail } = frame
  const along = stand === main, pitch = along ? 8.05 : 8.7, count = along ? 14 : 9
  const d = along ? 50.7 : 69.1, h = along ? 27.15 : 23
  const mid = along ? 0 : -.25, start = mid - pitch * count / 2
  const length = pitch * count, floor = h - .57, n = along ? 6 : 7
  bar('roofWalk', [start, d + 1.1, floor], [start + length, d + 1.1, floor], 1.26, .13)
  bar('roofWalk', [start, d + .62, h + .45], [start + length, d + .62, h + .45], .13)
  for (let i = 0; i <= count; i++) {
    const u = start + pitch * i
    for (const side of [.62, 1.64])
      tube('roofWalk', [u, d + side, floor], [u, d + side, stand.z - .25], .1)
    if (detail && i < count) {
      for (const offset of [.5, 1])
        tube('roofWalk', [u, d + 1.64, floor + offset], [u + pitch, d + 1.64, floor + offset], .06)
    }
    if (i < count) {
      for (let j = 0; j < n; j++) lamp(frame, u + pitch * (j + .5) / n, d, h)
    }
  }
  if (detail) {
    const half = count * pitch / 2
    for (const r of [.28, .46, .64]) tube('roofWalk', [mid - half, d + r, floor - .18], [mid + half, d + r, floor - .18], .09)
    for (let u = mid - half; u <= mid + half; u += 2.4)
      bar('roofWalk', [u, d + .2, floor - .25], [u, d + .73, floor - .25], .056)
  }
  const pairs = along ? 3 : 2
  for (let i = -pairs; i <= pairs; i++)
    speaker(frame, 'roofSpeaker', mid + 2 * pitch * i, d + 1.1, floor - .66, floor)
}

function hotelCanopy({ z, spans }, frame) {
  const { bar, tube, detail } = frame
  const [front, left, right] = spans[0], back = spans[1][0]
  for (const d of [front, back])
    bar('canopyGrid', [left, d, z - .13], [right, d, z - .13], .16, .26)
  for (const u of [left, right])
    bar('canopyGrid', [u, front, z - .13], [u, back, z - .13], .16, .26)
  for (let i = 1; i <= 7; i++) {
    const d = front + i * 1.8
    bar('canopyGrid', [left, d, z - .09], [right, d, z - .09], .11, .17)
  }
  for (let u = -74; u <= 74; u += 2) {
    const deep = u % 4 !== 0
    const size = deep ? .33 : .17
    bar('canopyRafter', [u, front, z - size / 2 - .03], [u, back, z - size / 2 - .03], size * .65, size)
    if (deep) bar('canopyGirder', [u, front + 3.6, z - .29], [u, 47.7, 30.04], .19, .32)
  }
  bar('canopyGirder', [left, 47.7, 30.04], [right, 47.7, 30.04], .68, .58)
  for (let u = -72; u <= 72; u += 6)
    bar('canopyGirder', [u, 47.7, 30.04], [u, back, z - .4], .32, .48)
  for (const sign of [-1, 1]) {
    const top = [sign * 54, 48, z + 1.8]
    bar('canopyTie', [sign * 54, 48, 30.04], top, .3)
    for (const d of [39, 47.7]) tube('canopyTie', top, [sign * 74, d, z], .105)
    if (detail) tube('canopyTie', top, [sign * 54, 39, z], .1)
  }
  for (let i = -3; i <= 3; i++) speaker(frame, 'canopySpeaker', 18 * i, 47.67, 29.11, 29.81)
  for (let i = -6; i < 6; i++) {
    for (let j = 0; j < 6; j++) lamp(frame, i * 9 + 1.25 + j * 1.3, 47, 30)
  }
}

export function roof(add, detail = true) {
  for (const { line, z, glass } of roofPlanes)
    add(glass ? 'canopyTop' : 'roofTop', line.map(([x, y]) => ({ x, y, z })))
  for (const stand of stands) {
    const frame = members(add, stand.point, detail)
    metalRoof(stand, frame)
    if (stand === main) mainTrusses(frame)
    else goalTrusses(stand, frame)
    lights(stand, frame)
  }
  hotelCanopy(canopy, members(add, canopy.point, detail))
}

export { roof as build }
