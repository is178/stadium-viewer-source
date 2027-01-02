import { near, far } from './ridge.js'

export const hotelColors = {
  hotelTower: 0xe2dfd4, hotelCrown: 0xbabec0, hotelCornice: 0x747577,
  hotelBalcony: 0xf1efe7, hotelSoffit: 0x8d8d88, hotelFin: 0xdad5c7,
  hotelWindow: 0x8296b1, hotelSash: 0x374452, hotelCurtain: 0xc4cbd0,
  hotelRail: 0x52606b, hotelBase: 0xd5d4c9, hotelPier: 0xe9e8dd,
  hotelDoor: 0x35424d, hotelVent: 0x242c35, hotelGallery: 0xe3e2d8,
  hotelBox: 0x666970, hotelGlass: 0x8295a8, hotelRibbon: 0x255495,
  hotelBeam: 0x777977, hotelTray: 0x959b9e,
  hotelStep: 0xaaaead, hotelSeat: 0x304779, hotelArm: 0x818c98,
  screenNorth: 0x111d35, screenSouth: 0x111d35, screenCase: 0x24272c,
  screenFrame: 0x51545a, screenBrace: 0x656971, screenDeck: 0x858887,
  screenGuard: 0x9a9fa2, screenWire: 0x9b9c98,
  cityOffice: 0xeae9e3, cityGlass: 0x788fa4, cityBar: 0x506378,
  cityDeck: 0xb0b4b8, citySouth: 0xe2e1dc, cityHouses: 0xc6c6c0,
  cityHills: 0x7b9584, cityRidge: 0x96abba,
}

function facade(add, x = 0, y = 0, dx = 1, dy = 0) {
  const p = (u, d, z) => ({ x: x + dx * u - dy * d, y: y + dy * u + dx * d, z })
  const face = (name, a, b, d, h, top) =>
    add(name, [p(b, d, h), p(a, d, h), p(a, d, top), p(b, d, top)])
  const flat = (name, a, b, d, e, z) =>
    add(name, [p(a, d, z), p(a, e, z), p(b, e, z), p(b, d, z)])
  const side = (name, u, d, e, h, top) =>
    add(name, [p(u, d, h), p(u, e, h), p(u, e, top), p(u, d, top)])
  function box(name, a, b, d, e, h, top, under = name) {
    face(name, a, b, d, h, top)
    face(name, b, a, e, h, top)
    side(name, a, d, e, h, top)
    side(name, b, e, d, h, top)
    flat(name, a, b, d, e, top)
    flat(under, a, b, e, d, h)
  }
  return { p, face, flat, side, box }
}

function railing(w, a, b, d, z, h, detail) {
  w.face('hotelRail', a, b, d, z + h - .065, z + h)
  if (!detail) return
  const n = Math.round(b - a)
  for (let i = 0; i <= n; i++) {
    const x = a + (b - a) * i / n
    w.face('hotelRail', x - .023, x + .023, d + .012, z, z + h - .065)
  }
}

function glazing(w, name, a, b, d, z, top, panes, detail) {
  w.face(name, a, b, d, z, top)
  if (!detail) return
  w.face('hotelSash', a, b, d - .04, top - .105, top)
  w.face('hotelSash', a, b, d - .04, z, z + .085)
  for (let i = 0; i <= panes; i++) {
    const x = a + i * (b - a) / panes
    w.face('hotelSash', x - .035, x + .035, d - .04, z + .085, top - .105)
  }
}

function tower(add, w, detail) {
  const levels = [
    [45.92, 32.36], [46.93, 35.77], [47.93, 39.19], [48.94, 42.6],
    [49.95, 46.02], [50.96, 49.43], [51.91, 53.66],
  ]
  const regular = [-49.44, ...Array.from({ length: 23 }, (_, i) => (i - 11) * 3.95), 49.44]
  const suites = [-49.44, -30, -18, -6, 0, 6, 12, 18, 24, 30, 36, 42, 49.44]
  for (let i = 0; i < levels.length; i++) {
    const [d, z] = levels[i], top = levels[i + 1]?.[1] ?? 58.8
    const last = i === levels.length - 1, left = last ? -43.29 : -49.44
    const wall = last ? 54.46 : d + 2.13
    w.box('hotelBalcony', left, 49.44, d, wall, z, z + .28, 'hotelSoffit')
    railing(w, left + .06, 49.38, d + .08, z + .28, 1.12, detail)
    if (last) {
      w.box('hotelTower', -49.54, 43.3, wall, 76, z, top)
      w.box('hotelTower', 43.3, 49.44, wall, 76, z, z + .54)
      w.flat('hotelTower', -49.44, left, levels[i - 1][0] + 2.13, wall, z)
      glazing(w, 'hotelGlass', -32, 38, wall - .08, z + .34, 57, 47, detail)
      continue
    }
    w.face('hotelTower', left, 49.44, wall, z, top)
    w.side('hotelTower', left, wall, 76, z, top)
    w.side('hotelTower', 49.44, 76, wall, z, top)
    w.face('hotelTower', 49.44, left, 76, z, top)
    const bays = i === levels.length - 2 ? suites : regular
    for (let j = 1; j < bays.length; j++) {
      const a = bays[j - 1], b = bays[j], inset = Math.min(.95, (b - a) * .145)
      const h = z + 2.45
      glazing(w, 'hotelGlass', a + inset, b - inset, wall - .06, z + .32, h, Math.round((b - a) * .76), detail)
      w.face('hotelWindow', a + inset, b - inset, wall - .06, z + .28, z + .32)
      if (!detail) continue
      const curtain = .18 + ((i * 7 + j * 13) % 9) * .064
      w.face('hotelCurtain', a + inset + .045, a + inset + curtain, wall - .085, z + .42, h - .12)
      w.flat('hotelSoffit', a + inset, b - inset, wall - .15, wall, h)
      if (j === bays.length - 1) continue
      const front = d + .34
      for (const x of [b - .065, b + .065]) {
        add('hotelFin', [w.p(x, front, z + .28), w.p(x, wall, z + .28),
          w.p(x, wall, top), w.p(x, front, top - .72)])
      }
      w.face('hotelFin', b - .065, b + .065, front, z + .28, top - .72)
      add('hotelFin', [w.p(b - .065, front, top - .72), w.p(b + .065, front, top - .72),
        w.p(b + .065, wall, top), w.p(b - .065, wall, top)])
    }
  }
  w.box('hotelCornice', -31.74, 38.09, 52.4, 54.46, 56.94, 57.26, 'hotelSoffit')
  w.box('hotelCrown', 12.25, 43.47, 56.5, 69, 58.8, 63.36)
  if (detail) {
    for (let z = 59; z < 63.3; z += .25) w.face('hotelSoffit', 12.28, 43.43, 56.47, z, z + .046)
    for (let x = 14; x < 43; x += 2) w.face('hotelCrown', x, x + .075, 56.45, 58.8, 63.36)
  }
}

function lounge(w, detail) {
  w.box('hotelBox', -30.7, 31, 51.97, 56.5, 20.83, 23.06, 'hotelSoffit')
  w.box('hotelBox', -30.7, -14.37, 51.97, 56.5, 23.06, 23.62)
  w.box('hotelBox', 14.37, 31, 51.97, 56.5, 23.06, 23.62)
  w.box('hotelBox', -30.7, 31, 51.97, 56.5, 26.28, 27.49, 'hotelVent')
  w.box('hotelBox', -30.7, -30.61, 51.97, 52.1, 23.62, 26.28)
  w.box('hotelBox', 30.91, 31, 51.97, 52.06, 23.62, 26.28)
  w.face('hotelGlass', -18.96, -14.37, 52.06, 23.62, 26.28)
  w.face('hotelGlass', -14.37, 14.37, 52.06, 23.06, 26.28)
  w.face('hotelGlass', 14.37, 31, 52.06, 23.62, 26.28)
  w.side('hotelGlass', -18.96, 52.06, 56.5, 23.62, 26.28)
  w.side('hotelGlass', 31, 52.06, 56.5, 23.62, 26.28)
  railing(w, -30.65, -19, 52.12, 23.62, 1.03, detail)
  if (!detail) return
  for (let i = 0; i <= 25; i++) {
    const x = -18.96 + i * 49.96 / 25
    w.face('hotelSash', x - .04, x + .04, 52, Math.abs(x) < 14.37 ? 23.06 : 23.62, 26.28)
  }
  w.box('hotelSash', -30.84, 31.14, 51.8, 56.6, 27.42, 27.58)
  railing(w, -30.6, 30.9, 52.05, 27.58, 1.05, true)
}

function seats(add, w, a, b, count, d, z, detail) {
  if (!detail) {
    w.face('hotelSeat', a, b, d + .22, z + .2, z + .88)
    return
  }
  const pitch = (b - a) / count
  for (let i = 0; i < count; i++) {
    const x = a + pitch * i + .045, end = x + pitch - .09
    add('hotelSeat', [w.p(end, d + .17, z + .31), w.p(x, d + .17, z + .31),
      w.p(x + .018, d + .26, z + .9), w.p(end - .018, d + .26, z + .9)])
    w.flat('hotelSeat', x, end, d - .25, d + .2, z + .43)
    w.face('hotelSeat', x, end, d - .25, z + .35, z + .43)
    w.face('hotelArm', x + .05, end - .05, d + .11, z, z + .43)
    w.side('hotelArm', x - .03, d - .18, d + .17, z + .54, z + .6)
  }
}

// 帯と床板の前縁は写真から推定。奥側はゴール裏の席まで延ばさず、両端の斜めの壁に合わせる。
const wingStart = { x: 63.7, y: 56.5 }
const wingEnd = { x: 73, y: 47.2 }

function tiers(add, w, detail) {
  function strip(part, length, y, end, tipY, d, z, h, e = null) {
    const dx = end - length, dy = y - tipY, span = Math.hypot(dx, dy)
    const corner = s => s === null ? wingStart.x : length + s * dy / (span + dx)
    const a = corner(d), b = corner(e)
    const rear = e === null ? wingStart.y : y + e
    function outer(sign, s, top) {
      if (s === null) return w.p(sign * wingEnd.x, wingEnd.y, top)
      return w.p(sign * (end + s * dy / span), tipY + s * dx / span, top)
    }
    const floor = part === 'hotelRibbon' ? 'hotelStep' : part
    w.face(part, -a, a, y + d, z, h)
    add(floor, [w.p(-a, y + d, h), w.p(-b, rear, h), w.p(b, rear, h), w.p(a, y + d, h)])
    for (const sign of [-1, 1]) {
      const joint = (s, top) => w.p(sign * corner(s), s === null ? wingStart.y : y + s, top)
      const [l, r] = sign > 0 ? [outer(sign, d, z), joint(d, z)] : [joint(d, z), outer(sign, d, z)]
      add(part, [l, r, { ...r, z: h }, { ...l, z: h }])
      add(floor, [joint(d, h), outer(sign, d, h), outer(sign, e, h), joint(e, h)])
      add(floor, [outer(sign, d, z), outer(sign, e, z), outer(sign, e, h), outer(sign, d, h)])
      if (part === 'hotelStep') continue
      add('hotelSoffit', [joint(d, z), outer(sign, d, z), outer(sign, e, z), joint(e, z)])
    }
    if (part !== 'hotelStep') {
      add('hotelSoffit', [w.p(-a, y + d, z), w.p(a, y + d, z), w.p(b, rear, z), w.p(-b, rear, z)])
    }
  }
  strip('hotelRibbon', 63.18, 50.18, 70.25, 41.73, 0, 10.85, 11.55)
  strip('hotelGallery', 63.63, 50.09, 72.22, 41.4, 0, 16.42, 16.94)
  const wings = [-1, 1].map(sign => {
    const span = Math.hypot(7.07, 8.45)
    return facade(add, sign * 63.18, 50.18, 7.07 / span, -sign * 8.45 / span)
  })
  for (let i = 0; i < 3; i++) {
    const z = 11.68 + i * .44, depth = .32 + i * .9
    strip('hotelStep', 63.18, 50.18, 67.92, 44.51, depth, i ? z - .44 : 11.55, z,
      i === 2 ? null : depth + .9)
    for (let j = -3; j <= 3; j++) {
      const x = j * 12
      seats(add, w, x - 5.45, x + 5.45, 20, 50.95 + .9 * i, z, detail)
    }
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const x = sign * (44 + 4.18 * j)
        seats(add, w, x - 1.62, x + 1.62, 5, 50.95 + .9 * i, z, detail)
      }
      const wing = wings[sign === 1 ? 1 : 0]
      seats(add, wing, sign * 1.75 - 1.36, sign * 1.75 + 1.36, 5, depth + .45, z, detail)
      seats(add, wing, sign * 5.36 - 1.62, sign * 5.36 + 1.62, 6, depth + .45, z, detail)
    }
  }
  for (let i = -15; i < 15; i++) {
    const x = i * 4 + 2
    seats(add, w, x - 1.61, x + 1.61, 5, 50.75, 16.94, detail)
    if (detail && i > -15) w.box('hotelFin', x - 2.06, x - 1.94, 53.6, 56.5, 16.94, 19.96)
  }
  railing(w, -60, 60, 51.4, 16.94, 1.52, detail)
  if (detail) {
    for (let i = -3; i < 3; i++) {
      const x = 12 * i + 6
      for (let j = 0; j < 2; j++) {
        const z = 11.68 + j * .44, d = 51.4 + j * .9
        w.face('hotelStep', x - .48, x + .48, d - .44, z, z + .22)
        w.flat('hotelStep', x - .48, x + .48, d - .44, d, z + .22)
      }
    }
  }
}

function podium(add, w, detail) {
  w.box('hotelBase', -63.7, 63.7, 56.5, 76, 0, 32.36, 'hotelSoffit')
  w.flat('hotelSoffit', -49.44, 49.44, 56.5, 48.05, 32.36)
  for (let x = -54; x <= 54; x += 12) {
    w.box('hotelPier', x - .6, x + .6, x === 42 ? 55.33 : 55.6, 56.52, 12.56, 16.42)
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * 12, half = Math.abs(i) === 5 ? 3.5 : 5.38
    glazing(w, 'hotelDoor', x - half, x + half, 56.38, 12.62, 15.93, 8, detail)
    if (detail) w.face('hotelSash', x - half, x + half, 56.3, 15.36, 15.44)
  }
  for (let x = -60; x < 60; x += 4) {
    if (Math.abs(x + 2) < 12) continue
    glazing(w, 'hotelDoor', x + .64, x + 3.36, 56.4, 17, 20.05, 3, detail)
  }
  for (let x = -12; x < 12; x += 6) glazing(w, 'hotelDoor', x + .38, x + 5.62, 56.4, 17, 19.75, 4, detail)
  for (const sign of [-1, 1]) {
    for (const [a, b] of [[18.7, 43.6], [45.4, 55], [56.7, 58.2]]) {
      const x = sign * (a + b) / 2, half = (b - a) / 2
      glazing(w, 'hotelDoor', x - half, x + half, 56.42, 23.56, 26.08, Math.ceil(half * 1.4), detail)
    }
    const wing = facade(add, sign * wingStart.x, wingStart.y, Math.SQRT1_2, -sign * Math.SQRT1_2)
    const bay = (name, a, b, d, z, top) => wing.face(name, sign * a, sign * b, d, z, top)
    const width = Math.hypot(wingEnd.x - wingStart.x, wingEnd.y - wingStart.y)
    bay('hotelBase', 0, width, 0, 10.85, 27.5)
    bay('hotelDoor', 1, 12.8, -.08, 12.6, 15.95)
    bay('hotelDoor', 1.4, 12, -.08, 17.05, 19.72)
    wing.flat('hotelBase', 0, sign * 19.8, -1.25, 0, 27.55)
    bay('hotelBox', 0, 19.8, -1.25, 26.64, 27.55)
    if (detail) {
      for (let i = 1; i < 12; i++) bay('hotelSash', i, i + .09, -.12, 12.6, 15.95)
      if (sign === 1) {
        wing.box('hotelGallery', 2, width, -3.62, -2.6, 16.94, 17.68)
        railing(wing, 2, width, -3.44, 17.68, 1.12, true)
      }
    }
  }
  for (let i = -9; i <= 9; i++) {
    const x = 6 * i
    w.face('hotelVent', x - 2.12, x + 2.12, 56.43, 27.62, 30.84)
  }
  tiers(add, w, detail)
  lounge(w, detail)
  if (detail) {
    for (let x = -60; x <= 60; x += 4) w.box('hotelBeam', x - .16, x + .16, 50.56, 56.5, 10.49, 10.85)
    w.box('hotelBeam', -63, 63, 51.1, 51.55, 10.45, 10.85)
    w.box('hotelTray', -63, 63, 53.9, 54.15, 10.33, 10.41)
    for (let x = -60; x <= 60; x += 4) w.side('hotelTray', x, 53.97, 54.07, 10.41, 10.49)
  }
}

function vision(add, name, x, y, ux, uy, z, width, height, detail) {
  const len = Math.hypot(ux, uy)
  const w = facade(add, x, y, ux / len, uy / len)
  const top = z + height, north = name === 'screenNorth', tiers = north ? 3 : 4
  const base = north ? 11.08 : 16.94, depth = north ? 2.25 : 1.45
  w.face(name, 0, width, 0, z, top)
  w.box('screenCase', -.105, width + .105, .065, .38, z - .12, top + .1)
  const start = north ? 1.25 : 2, finish = width - start
  for (let i = 0; i <= 4; i++) {
    const u = start + (finish - start) * i / 4
    w.box('screenFrame', u - .12, u + .12, depth - .18, depth + .12, base, top - 1.5)
    if (north && (i === 0 || i === 4)) w.box('screenFrame', u - .1, u + .1, .43, .65, base, z)
  }
  for (let i = 0; i < tiers; i++) {
    const h = z - .14 + i * height / tiers
    w.box('screenFrame', start - .16, finish + .16, .39, depth + .16, h - .15, h)
    if (!detail) continue
    for (let j = 0; j < 4; j++) {
      const a = start + (finish - start) * j / 4, b = a + (finish - start) / 4
      const v = depth + .105, up = h + height / tiers - .17
      const lo = j % 2 ? up : h, hi = j % 2 ? h : up
      add('screenBrace', [w.p(a, v, lo), w.p(b, v, hi), w.p(b, v, hi + .12), w.p(a, v, lo + .12)])
      for (let k = 0; k < 12; k++) {
        const s = a + k * (b - a) / 12
        w.flat('screenDeck', s, s + (b - a) / 12 - .025, .46, depth - .06, h + .025)
      }
    }
    for (const u of [start, finish]) {
      for (let k = 0; k < 3; k++) w.side('screenGuard', u, .48, depth, h + .36 * (k + 1), h + .36 * (k + 1) + .026)
      w.side('screenGuard', u, .5, .54, h, h + 1.11)
      add('screenBrace', [w.p(u, .44, h), w.p(u, depth, h + 1.61),
        w.p(u, depth, h + 1.75), w.p(u, .44, h + .14)])
    }
    for (let k = 0; k < 3; k++) {
      const level = h + .36 * (k + 1)
      w.face('screenGuard', start, finish, depth + .17, level, level + .026)
    }
    for (let j = 0; j <= 10; j++) {
      const u = start + (finish - start) * j / 10
      w.face('screenGuard', u - .022, u + .022, depth + .16, h, h + 1.11)
    }
  }
  if (!detail) return
  const n = Math.round(width / .9)
  for (let i = 0; i <= n; i++) {
    const u = i * width / n
    w.face('screenFrame', u - .024, u + .024, .397, z, top)
  }
  for (let j = 1; j < tiers * 2; j++) {
    const h = z + j * height / (2 * tiers)
    w.face('screenBrace', 0, width, .405, h - .024, h + .024)
    for (const u of [.07, width - .07]) w.side('screenFrame', u, .38, 1.1, h - .03, h + .03)
  }
  if (north) {
    w.box('screenWire', .82, 1.1, .49, .64, top - 2.57, top - 2.26)
    w.face('screenWire', .92, .95, .55, z, top - 2.5)
    for (let i = 0; i < 2; i++) {
      const h = top - .65 - 1.04 * i
      w.face('screenWire', .06, .78, .54, h, h + .025)
      add('screenWire', [w.p(.78, .54, h), w.p(.96, .54, h - .18),
        w.p(.96, .54, h - .155), w.p(.78, .54, h + .025)])
      w.face('screenWire', .955, .98, .54, top - 2.4, h - .155)
    }
  }
}

function office(add, w, detail) {
  const corners = [[163.6, 26.8], [120.78, 26.8], [112.67, 34.45], [112.67, 81.3], [163.6, 81.3]]
  for (let i = 0; i < corners.length; i++) {
    const [x, y] = corners[i], [u, v] = corners[(i + 1) % corners.length]
    const length = Math.hypot(x - u, y - v)
    const wall = facade(add, x, y, (x - u) / length, (y - v) / length)
    wall.face('cityGlass', -length, 0, 0, 0, 49.2)
    wall.face('cityOffice', -length, 0, -.1, 47.35, 49.2)
    for (let level = 40.1; level > 0; level -= 4) {
      wall.face('cityOffice', -length, 0, -.13, level - 1.38, level)
    }
    if (i !== 1) wall.face('cityOffice', -length, i === 2 ? -7.7 : 0, -.13, 43.2, 44.45)
    if (detail) {
      const n = Math.round(length / 1.32)
      for (let j = 1; j < n; j++) {
        const at = -length * j / n
        wall.face('cityBar', at - .035, at + .035, -.055, 12, 47.35)
      }
    }
  }
  w.flat('cityOffice', 120.78, 163.6, 26.8, 81.3, 49.2)
  add('cityOffice', [w.p(120.78, 26.8, 49.2), w.p(112.67, 34.45, 49.2),
    w.p(112.67, 81.3, 49.2), w.p(120.78, 81.3, 49.2)])
  w.box('cityDeck', 117, 153, 50, 78, 49.2, 51.64)
  w.box('cityDeck', 117.6, 121.4, 35.6, 42.6, 52.65, 53.08)
  for (const x of [118.2, 120.8]) {
    for (const y of [37, 41]) w.box('cityBar', x, x + .22, y, y + .22, 49.2, 52.65)
  }
  if (detail) {
    w.side('cityBar', 117.6, 35.6, 42.6, 54.08, 54.16)
    for (let i = 0; i <= 7; i++) w.side('cityDeck', 117.6, 35.6 + i, 35.68 + i, 53.08, 54.08)
    w.box('cityBar', 119, 119.15, 37, 37.15, 53.08, 56)
    w.box('cityBar', 119, 119.15, 41, 41.15, 53.08, 56)
    w.side('cityDeck', 119, 37, 41, 55.4, 55.58)
  }
}

function city(add, w, detail) {
  office(add, w, detail)
  w.box('citySouth', -163, -109.3, -43, 48.08, 0, 33.5)
  w.box('citySouth', -141, -115.45, 21.63, 42.4, 33.5, 35.17)
  w.box('citySouth', -146, -116, -17, 6, 33.5, 35.5)
  w.side('cityGlass', -109.2, -12, 3, 24, 31)
  if (detail) {
    for (let i = -12; i <= 3; i++) w.side('cityBar', -109.12, i, i + .1, 24, 31)
    w.box('cityDeck', -138, -118, -13, 5, 35.5, 36.58)
    for (let i = -13; i <= 5; i += 3) w.side('cityBar', -118, i, i + .09, 36.58, 38.45)
    w.box('cityDeck', -126, -118, -13, 5, 38.45, 38.65)
  }
  w.box('citySouth', -323, -284, 113, 174, 0, 61.1)
  for (let z = 31; z < 60; z += 4) w.side('cityGlass', -283.8, 116, 172, z, z + 2.6)
  for (const [x, y, n, h] of [[-155, -117, 7, 18], [124, -148, 6, 21], [-236, 152, 9, 48]]) {
    for (let i = 0; i < n; i++) {
      const a = x + i * 9, b = y + Math.sin(i * 2.4) * 9
      const top = h + Math.sin(2.1 * i + .4) * 6 + (h > 40 ? i * 2 : 0)
      w.box('cityHouses', a, a + 8, b, b + 9, 0, top)
      if (!detail) continue
      const d = b < 0 ? b + 9.08 : b - .08
      for (let z = top - 2.6; z > top - 15 && z > 0; z -= 3.4) {
        w.face('cityGlass', a + .7, a + 7.3, d, z, z + 1.6)
      }
    }
  }
  for (const [name, profile] of [['cityHills', near], ['cityRidge', far]]) {
    function ridge(i) {
      const r = profile[i], angle = Math.PI * 2 * i / profile.length
      return w.p(r * Math.cos(angle), r * Math.sin(angle), profile[i + 1])
    }
    const foot = p => w.p(p.x, p.y, -10)
    let a = ridge(0)
    for (let i = 2; i <= profile.length; i += 2) {
      const b = ridge(i % profile.length)
      add(name, [foot(a), foot(b), b, a])
      a = b
    }
  }
}

export function hotel(add, detail = true) {
  const w = facade(add)
  podium(add, w, detail)
  tower(add, w, detail)
  vision(add, 'screenNorth', 72.91, -44.266, -12.205, -13.231, 15.568, 18, 6, detail)
  vision(add, 'screenSouth', -72.68, 42.168, 10.409, 9.951, 17.961, 14.4, 8.2, detail)
  city(add, w, detail)
}
