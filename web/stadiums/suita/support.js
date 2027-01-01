import { stadium } from './geometry.js'

export const kit = { home: 0x194bb2, shirts: 0x1a3a86, away: 0xeeeeee, shorts: 0x171820, socks: 0x171820 }
const cheering = { 'ガンバサポーターシート（自由席）': 'home', ビジター指定席: 'away' }
export const sides = new Map(stadium.ticket_areas.items.flatMap(({ name, blocks }) => cheering[name] ? blocks.map(code => [code, cheering[name]]) : []))
