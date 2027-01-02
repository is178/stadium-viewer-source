import { map } from './map.js'
import { data, blocks, blockOf, chair, lineOf, name } from './geometry.js'

const order = blocks.filter(b => b.stand !== 'pitch').map(b => b.code)
const codes = (stand, low, high) => blocks.filter(b => b.stand === stand && b.first >= low && b.last <= high).map(b => b.code)
export default {
  id: 'okayama', name, map,
  stands: { main: 'メイン', back: 'バック' },
  tiers: { 1: '' },
  blocks: blocks.map(({ code, label, stand }) => ({ code, stand: stand === 'pitch' ? 'back' : stand, tier: 1, label: code, slug: code.toLowerCase(), name: (stand === 'main' ? 'メイン' : stand === 'back' ? 'バック' : '') + label })),
  areas: [
    { name: 'SA指定席', blocks: codes('main', 1, 100) },
    { name: 'S指定席（北）', blocks: codes('main', 101, 140) },
    { name: 'SS指定席・FAGIシート', blocks: codes('main', 141, 210) },
    { name: 'S指定席（南）', blocks: codes('main', 211, 250) },
    { name: 'SB指定席・メインミックス指定席', blocks: codes('main', 251, 350) },
    { name: 'バックミックス指定席（目安）', blocks: codes('back', 1, 90) },
    { name: 'バック指定席（ホーム）', blocks: codes('back', 91, 210) },
    { name: 'ホーム応援エリア（目安）', blocks: codes('back', 211, 360) },
    { name: 'ピッチサイドシート', blocks: ['F1'] }
  ],
  areaWords: { label: '席の区分' },
  first: { block: 'M9', row: 14 },
  kit: { home: 0x9c153f, away: 0x2664b5, shirts: 0x98143d },
  rows: code => blockOf(code).rows,
  openRow: code => blockOf(code).rows.find(r => r >= 15) ?? blockOf(code).rows[0],
  eye(seat) { const { x, y, z } = chair(seat); return { x, y, z } },
  seatNumber(seat) {
    const { stand, number } = chair(seat)
    if (stand === 'pitch') return 'F' + Math.ceil(number / 10) + '・' + ((number - 1) % 10 + 1)
    return stand === 'back' && number > 210 ? '目安' + number : number
  },
  width(code, row) {
    const line = lineOf(code, row) ?? lineOf(code, this.openRow(code)), a = line[0], b = line.at(-1)
    return Math.max(.5, Math.hypot(b.x - a.x, b.y - a.y))
  },
  beside(code, way) {
    const i = order.indexOf(code)
    const other = order[i - way]
    return other && blockOf(other).stand === blockOf(code).stand ? other : null
  },
  light: () => import('./light.js'),
  detail: () => import('./detail.js')
}
