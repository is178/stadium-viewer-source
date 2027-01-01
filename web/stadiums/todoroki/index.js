import { stadium, d, beside, blockOf, blocks, eye, locate, nearestChair, place, rowAt, rowsAt, rowsOf, runs, widthOf } from './geometry.js'

const flat = ({ x, y }) => [-x, -y]
const onMap = (b, row, w, off = 0) => flat(place(b.deck.line, w, rowAt(b, row).s + b.deck.map + off))
const half = d.row_half_depth, stride = 3

function outline(b) {
  const ends = rowsOf(b).map(row => ({ row, list: runs(b, row) })).filter(({ list }) => list.length).map(({ row, list }) => ({ row, right: list[0][0], left: list.at(-1)[1] }))
  const [first, last] = [ends[0], ends.at(-1)]
  const across = ({ row, right, left }, off) => { const n = Math.ceil((left - right) / stride); return Array.from({ length: n + 1 }, (_, i) => onMap(b, row, right + (left - right) * i / n, off)) }
  // 1列だけ短い所（机の席は1列おき）は埋める。少しずつ短くなる所は、角を結ばず、斜めのまっすぐな線にする。
  const filled = (key, longer, shorter) => ends.map((end, i) => ends[i - 1] && ends[i + 1] ? longer(end[key], shorter(ends[i - 1][key], ends[i + 1][key])) : end[key])
  const side = key => {
    const w = key === 'left' ? filled(key, Math.max, Math.min) : filled(key, Math.min, Math.max), slanted = i => [w[i] - w[i - 1], w[i + 1] - w[i]].some(step => Math.abs(step) > 0.4 && Math.abs(step) < 3)
    return ends.flatMap(({ row }, i) => slanted(i) ? [onMap(b, row, w[i])] : [onMap(b, row, w[i], -half), onMap(b, row, w[i], half)])
  }
  const widest = ends.reduce((a, e) => e.left - e.right > a.left - a.right ? e : a), deep = ends.filter(e => e.left - e.right > (widest.left - widest.right) * 0.8)
  const right = Math.max(...deep.map(e => e.right)), left = Math.min(...deep.map(e => e.left)), middle = deep[deep.length >> 1]
  return { code: b.code, tier: b.tier, line: [...across(first, -half), ...side('left'), ...across(last, half).reverse(), ...side('right').reverse()], middle: onMap(b, middle.row, (right + left) / 2) }
}

const tapSlack = 1.2
function at([x, y], loose = false) {
  let best = null
  for (const b of blocks) {
    const { w, s } = locate(b.deck.line, { x: -x, y: -y }), t = Math.min(1, Math.max(0, (w - b.w[0]) / (b.w[1] - b.w[0])))
    for (const row of rowsAt(b, t)) {
      const chair = nearestChair(b, row, t), deep = Math.abs(rowAt(b, row).s + b.deck.map - s), far = Math.hypot(deep, chair.outside + Math.max(0, b.w[0] - w, w - b.w[1]))
      if ((loose || far <= tapSlack) && far < (best?.far ?? Infinity)) best = { far, block: b.code, row, t }
    }
  }
  return best && { block: best.block, row: best.row, t: best.t }
}

const letters = 'ABCDEFGHJKLMNPQRSTUV'
const rowName = row => row > 100 ? letters[row % 100 - 1] : row
const openAt = 0.55, clearOfRail = { '2階F': 26 }
const edge = Math.max(...blocks.flatMap(b => [0, 1].flatMap(t => onMap(b, rowsOf(b).at(-1), b.w[0] + t * (b.w[1] - b.w[0]), half).map(Math.abs)))) + 2

export default {
  id: 'todoroki',
  name: stadium.names.shown,
  tag: 'とどろき',
  stands: { main: 'メイン', back: 'バック', north: '北サイド', south: '南サイド', low: 'ピッチサイド' },
  blocks: blocks.map(({ code, slug, name, stand, tier }) => ({ code, slug, name, stand, tier })),
  areas: stadium.ticket_areas.items.map(({ name, blocks }) => ({ name, blocks })),
  first: { block: '108', row: 108 },
  kit: { home: 0x3274b4, away: 0xa8222a, shirts: 0x2c68b4, shorts: 0x15161a, socks: 0x1b1d22, sleeves: 0x17181c },
  openRow: code => { if (clearOfRail[code]) return clearOfRail[code]; const list = rowsAt(blockOf(code), 0.5); return list[Math.round((list.length - 1) * openAt)] },
  rows: (code, t = 0.5) => rowsAt(blockOf(code), t),
  rowName,
  eye,
  width: (code, row) => widthOf(blockOf(code), row),
  beside: (code, way) => beside(blockOf(code), way)?.code ?? null,
  map: {
    size: [edge, edge],
    shapes: blocks.map(outline),
    labels: [{ text: 'メイン', at: [0, 47] }, { text: 'バック', at: [0, -47] }, { text: '北', at: [-69, 0] }, { text: '南', at: [69, 0] }],
    text: 0,
    place: ({ block, row, t }) => { const b = blockOf(block); return onMap(b, row, nearestChair(b, row, t).w) },
    at
  },
  far: 1400,
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
