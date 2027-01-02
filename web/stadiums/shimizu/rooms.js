import { d, decks, stadium } from './geometry.js'
import { mix, p3, pairs, pen } from '../../src/pen.js'
import { PITCH } from '../../src/field.js'

const { apron, boards, signs, east, west, truss, tunnel, goals, woods, horizon } = stadium.shell.rooms
const clay = 0xa04c40
export const light = {
  mainApron: clay, backApron: clay, eastApron: clay, westApron: clay, apronOuter: clay, grassMargin: 0x66974b, fieldOutside: 0x73766c,
  eastScreen: 0x503833, eastCase: 0xbcaea3, eastVideo: 0x15171b, eastTruss: 0x282326, eastBracing: 0x302c2b, eastFoot: 0x595553,
  westScreen: 0x202127, westVideo: 0x17191d, westLip: 0xd77735, westPlinth: 0x686969,
  entryCover: 0xde6a27, entryLining: 0x692d1b,
  mainAds: 0xeeeae5, cornerAds: 0xf3f2ef, eastAds: 0x35639a, westAds: 0xdac850, backAds: 0xe7e7e1,
  eastRearAds: 0xf1f1ea, westRearAds: 0xedece9, panelShell: 0x25272a, adRunner: 0xd5d6d2,
  goalMats: 0x116755, lowSigns: 0xedcf47, signEnds: 0x939596,
  fieldWoods: 0x476037, fieldRidge: 0x728aa7, horizonBelt: 0xa5b2bf, fujiPeak: 0x8ca2bd, summitSnow: 0xebedf0
}
export const screens = ['eastVideo', 'westVideo']
export const ground = ['mainApron', 'backApron', 'eastApron', 'westApron', 'apronOuter', 'grassMargin']
const unit = [0, 0, 1, 0, 1, 1, 0, 1]
const rad = Math.PI / 180
const noise = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v) }

// 正面から見て右の端から左へ u、板の背後へ s。
export function frame([x, y], [x1, y1]) {
  const width = Math.hypot(x1 - x, y1 - y), a = (x1 - x) / width, b = (y1 - y) / width
  return { width, at: (u, s, z) => p3(x + u * a - s * b, y + u * b + s * a, z) }
}
export const eastFace = frame(...east.ends), westFace = frame(...west.ends)
const lastWest = [...decks.W2.rows.values()].at(-1).floor
export const westBase = lastWest + west.lift

function displays(add, fine) {
  const e = pen(add, eastFace), w = pen(add, westFace), span = westFace.width
  function face(draw, side, width, [lo, hi], [a, b, z, h]) {
    for (const [l, r, low, high] of [[0, width, lo, z], [0, width, h, hi], [0, a, z, h], [b, width, z, h]])
      draw.band(side + 'Screen', [0, low], [0, high], l, r)
    add(side + 'Video', [draw.at(b, 0, z), draw.at(a, 0, z), draw.at(a, 0, h), draw.at(b, 0, h)], unit)
  }
  face(e, 'east', eastFace.width, east.z, east.video)
  e.box('eastCase', [0, eastFace.width], [0, east.depth], east.z, ['front'])
  const bottom = westBase, top = bottom + west.height, [left, right, below, above] = west.video
  face(w, 'west', span, [bottom + west.lip, top - west.lip], [right, span - left, bottom + below, top - above])
  w.box('westScreen', [0, span], [0, west.depth], [bottom + west.lip, top - west.lip], ['front', 'top', 'bottom'])
  for (const z of [bottom, top - west.lip]) w.box('westLip', [0, span], [z === bottom ? 0 : -0.16, west.depth], [z, z + west.lip], [z === bottom ? 'top' : 'bottom'])
  const [wide, deep] = west.plinth, inset = (span - wide) / 2
  w.box('westPlinth', [inset, span - inset], [0, deep], [lastWest, bottom], ['top'])
  w.box('westPlinth', [0, span], [-west.walk, 0], [bottom - 0.12, bottom], ['back'])
  for (const u of [1, span / 2, span - 1]) w.box('westPlinth', [u - 0.48, u + 0.48], [0.12, deep - 0.12], [0, lastWest], ['top', 'bottom'])

  const { posts, levels, post, girder, depth, brace, plinth: [a, b, low, high] } = truss
  const cross = (name, point, l, r, z, h, s) => {
    const dx = r - l, dy = h - z, scale = brace / (2 * Math.hypot(dx, dy)), x = dy * scale, y = dx * scale
    add(name, [point(l - x, s, z + y), point(r - x, s, h + y), point(r + x, s, h - y), point(l + x, s, z - y)])
  }
  for (const s of [0, depth]) {
    const name = s ? 'eastBracing' : 'eastTruss'
    for (const u of posts) e.box(name, [u - post / 2, u + post / 2], [s, s + post], [high, east.z[0]], ['top', 'bottom'])
    for (const z of levels) e.box(name, [posts[0] - post / 2, posts[2] + post / 2], [s - 0.04, s + post + 0.04], [Math.max(high, z - girder / 2), z + girder / 2], [])
    for (const [l, r] of pairs(posts)) for (const [z, h] of pairs(levels)) {
      cross(name, e.at, l, r, z, h, s + 0.02)
      cross(name, e.at, r, l, z, h, s + 0.12)
    }
  }
  for (const u of posts) {
    for (const z of levels) e.box('eastBracing', [u - post / 2, u + post / 2], [post, depth], [Math.max(high, z - girder / 2), z + girder / 2], ['front', 'back'])
    if (fine) for (const [z, h] of pairs(levels)) for (const [l, r] of pairs([z, (z + h) / 2, h])) {
      const side = (s, du, height) => e.at(u + du, s, height)
      cross('eastBracing', side, post / 2, depth + post / 2, l, r, -0.04)
      cross('eastBracing', side, depth + post / 2, post / 2, l, r, 0.04)
    }
    e.box('eastFoot', [u - 0.55, u + 0.55], [0.18, depth + 0.28], [0, low], ['top', 'bottom'])
  }
  e.band('eastTruss', [0, low], [0, high], a, b)
  e.box('eastBracing', [a, b], [0, depth + post], [low, high], ['front'])
}

function paths(add) {
  const [m, b, w, e] = d.fronts, { limits: [x0, x1, y0, y1], edge, bevel } = apron
  const tile = (name, l, r, a, h, z = 0) => add(name, [p3(l, a, z), p3(r, a, z), p3(r, h, z), p3(l, h, z)])
  tile('mainApron', x0, x1, y0 - edge, y0)
  tile('backApron', x0, x1, y1, y1 + edge)
  tile('eastApron', x0 - edge, x0, y0, y1)
  tile('westApron', x1, w, y0, y1)
  tile('apronOuter', -e, x0 - edge, y0, y1)
  const x = PITCH.length / 2, y = PITCH.width / 2
  for (const [a, h, l, r] of [[-m, y0, -y, y0], [y1, b, y, y1]]) {
    tile('apronOuter', -e, x0, a, h); tile('apronOuter', x1, w, a, h)
    tile('apronOuter', x0, x1, a < y0 ? a : a + edge, h > y1 ? h : h - edge)
    tile('grassMargin', -x, x, l, r)
    for (const [outer, inner] of [[x0, -x], [x1, x]]) {
      const u = outer - Math.sign(outer) * bevel, v = r - Math.sign(r) * bevel
      const p = p3(outer, v, 0), q = p3(u, r, 0)
      add('apronOuter', [p3(outer, r, 0), q, p3((outer + u) / 2, (r + v) / 2, 0), p])
      add('grassMargin', [p, q, p3(inner, r, 0), p3(inner, v, 0)])
    }
  }
  for (const [a, h] of [[x0, -x], [x, x1]]) tile('grassMargin', a, h, y0 + bevel, y1 - bevel)
  tile('fieldOutside', -e, w, -130, -m, -0.03); tile('fieldOutside', -e, w, b, 140, -0.03)
  tile('fieldOutside', -155, -e, -130, 140, -0.03); tile('fieldOutside', w, 155, -130, 140, -0.03)
}

export const panels = Object.entries(boards).flatMap(([name, rows]) => rows.map(([a, b, low, high], i) => {
  const axis = frame(a, b), led = i === 1 && !!signs.sections[name]
  const depth = led ? signs.ledDepth : name.includes('Rear') ? signs.rearDepth : name === 'cornerAds' ? signs.cornerDepth : signs.depth
  return { name, i, axis, low, high, depth, led }
}))

function adverts(add, fine) {
  for (const { name, i, axis, low, high, depth, led } of panels) {
    const { at, width } = axis, draw = pen(add, axis)
    const count = name === 'backAds' ? Math.ceil(width / signs.backSpan) : signs.sections[name]?.[i] ?? 1
    for (let k = 0; k < count; k++) {
      const start = name === 'backAds' ? Math.max(0, width - (k + 1) * signs.backSpan) : k * width / count
      const end = name === 'backAds' ? width - k * signs.backSpan : (k + 1) * width / count
      const id = name === 'backAds' ? k : led ? k + 3 : k + i
      add(name, [at(end, 0, low), at(start, 0, low), at(start, 0, high), at(end, 0, high)], [id, 0, id + 1, 0, id + 1, 1, id, 1])
    }
    if (fine) draw.box('panelShell', [0, width], [0, depth], [low, high], low ? ['front'] : ['front', 'bottom'])
    if (led) {
      const [front, rear, z] = signs.runner
      draw.band('adRunner', [-front, z], [rear, z], 0, width)
    }
  }
  for (const corners of goals.mats) add('goalMats', corners.map(([x, y]) => p3(x, y, goals.matHigh)), unit)
  for (const [x, a, b, ridge, h] of goals.signs) {
    const back = x + Math.sign(x) * goals.depth
    for (const front of [x, back]) add('lowSigns', [p3(front, a, 0), p3(front, b, 0), p3(ridge, b, h), p3(ridge, a, h)], unit)
    for (const y of [a, b]) add('signEnds', [p3(x, y, 0), p3(ridge, y, h), p3(back, y, 0), p3(ridge, y, 0)])
  }
}

function entrance(add, fine) {
  const { mouth, centre, width, high, depth, edge, folds } = tunnel
  const profile = inset => {
    const points = [], r = width * 0.23, half = width / 2, count = fine ? 5 : 2
    for (const side of [-1, 1]) {
      const foot = [centre + side * (half - inset), 0]
      if (side < 0) points.push(foot)
      for (let i = 0; i <= count; i++) {
        const angle = Math.PI / 2 * (side < 0 ? i : count - i) / count
        points.push([centre + side * (half - r + (r - inset) * Math.cos(angle)), high - r + (r - inset) * Math.sin(angle)])
      }
      if (side > 0) points.push(foot)
    }
    return points
  }
  const draw = pen(add, { at: p3 }), lip = profile(0), inner = profile(edge), n = fine ? folds * 2 : 1
  let last = lip
  for (let i = 1; i <= n; i++) {
    const next = i % 2 && fine ? profile(edge * 0.38) : lip
    const a = mouth + depth * (i - 1) / n, b = mouth + depth * i / n
    for (let j = 1; j < last.length; j++) add('entryCover', [p3(a, ...last[j - 1]), p3(b, ...next[j - 1]), p3(b, ...next[j]), p3(a, ...last[j])])
    last = next
  }
  draw.strip('entryLining', inner, mouth, mouth + depth)
  for (let i = 1; i < lip.length; i++) draw.fin('entryCover', mouth, [lip[i - 1], inner[i - 1], inner[i], lip[i]])
  for (let i = 1; i < inner.length / 2; i++) draw.fin('entryLining', mouth + depth, [inner[i - 1], inner.at(-i), inner.at(-i - 1), inner[i]])
}

function polar([x, y, z], bearing, elevation, radius) {
  return p3(x + radius * Math.cos(bearing * rad), y + radius * Math.sin(bearing * rad), z + radius * Math.tan(elevation * rad))
}

function forest(add, fine) {
  for (const { eye, radius, profile } of woods.belts) {
    for (const layer of fine ? [0, 1, 2] : [0]) {
      const r = radius - layer * 9, step = fine ? 0.65 : 3.6
      let last, prev, seed = layer * 359, run = 0
      for (const [[a, z], [b, h]] of pairs(profile)) {
        const count = Math.ceil((b - a) * rad * r / step)
        for (let i = 0; i < count; i++) {
          const width = mix(...woods.diameter, noise(seed++))
          const crown = Math.min(count - i, Math.max(1, Math.round(width / step)))
          const rise = (noise(seed++) - 0.65) * 1.7
          for (let j = 0; j <= crown; j++) {
            const t = (i + j) / count, angle = mix(a, b, t), s = (angle - profile[0][0]) * rad * r
            const q = polar(eye, angle, mix(z, h, t), r + 1.7 * Math.sin(s * 0.18) + 0.5 * noise(seed++))
            const arc = Math.sqrt(Math.max(0, 1 - (2 * j / crown - 1) ** 2))
            q.z += rise - layer * 2.7 + (fine ? width * 0.28 * (arc - 0.75) + (noise(seed++) - 0.5) * 0.66 : 0)
            const foot = p3(q.x, q.y, -1)
            if (last && j) add('fieldWoods', [prev, foot, q, last], [run, 0, s, 0, s, 1, run, 1])
            if (j || !last) { last = q; prev = foot; run = s }
          }
          i += crown - 1
        }
      }
    }
  }
}

export function skyline(add, fine, eye = horizon.eye) {
  function ridge(name, profile, radius, bottom, rough) {
    const at = (a, z) => polar(eye, a, z, radius)
    for (const [[a, h], [b, k]] of pairs(profile)) {
      const n = fine ? Math.ceil((b - a) / (rough ? 0.11 : 2)) : 1
      let z = h
      for (let i = 1; i <= n; i++) {
        const angle = mix(a, b, i / n), left = mix(a, b, (i - 1) / n)
        const height = mix(h, k, i / n) + (i === n || h === k ? 0 : rough * (noise(i + a) - 0.5))
        const band = (part, y0, y1, top0, top1) => add(part, [at(left, y0), at(angle, y1), at(angle, top1), at(left, top0)], [left, y0, angle, y1, angle, top1, left, top0])
        if (name === 'fujiPeak' && Math.min(h, k) > 3) {
          const edge = x => 2.81 + 0.19 * noise(x)
          band(name, bottom, bottom, edge(left), edge(angle))
          band('summitSnow', edge(left), edge(angle), z, height)
        } else band(name, bottom, bottom, z, height)
        z = height
      }
    }
  }
  const { peak, peakRadius, ridgeRadius, beltRadius, belt: [start, end, level] } = horizon
  ridge('fujiPeak', peak, peakRadius, -1, 0.045)
  ridge('fieldRidge', horizon.ridge, ridgeRadius, -4, 0.16)
  ridge('horizonBelt', [[start, level], [end, level]], beltRadius, -4, 0.0)
}

export function build(add, fine = true) {
  paths(add)
  adverts(add, fine)
  displays(add, fine)
  entrance(add, fine)
  forest(add, fine)
  skyline(add, fine)
}
