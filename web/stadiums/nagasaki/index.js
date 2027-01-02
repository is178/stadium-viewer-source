import { data, name, stands, blocks, rows, width, eye, beside } from './geometry.js'
import { map } from './map.js'

const span = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i))
const areas = [
  ['SSシート', span(106, 112)],
  ['Sシート', span(133, 137)],
  ['Aシート', [...span(103, 105), ...span(113, 115), ...span(129, 141), ...span(301, 315)]],
  ['Bシート', ['101', '102', '116', '117', '128', '142', '316']],
  ['Cシート', [...span(121, 127), ...span(321, 327)]],
  ['熱狂V･ファーレンシート', [...span(143, 146), ...span(149, 152)]],
  ['熱狂V･ファーレンシート（ReviveZone）', ['147', '148']],
  ['V･ファーレンシート', span(328, 338)],
  ['熱狂ビジターシート', span(118, 120)],
  ['ビジターシート', span(317, 320)]
].map(([name, blocks]) => ({ name, blocks }))

const clear = { 327: 3, 328: 3, 338: 5 }

export default {
  id: 'nagasaki', name, tag: 'ピーススタジアム',
  stands, blocks, rows, width, eye, beside, map, areas,
  far: 2100,
  tiers: { 1: '下段', 2: '上段' },
  first: { block: '109', row: 15 },
  cover: { block: '305', row: 8 },
  openRow: code => clear[code] ?? rows(code)[rows(code).length >> 1],
  kit: { home: 0x0783ce, shirts: 0x0776ba, shorts: 0x16428a, sleeves: 0xf1842d, away: 0xe5e8ec },
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
