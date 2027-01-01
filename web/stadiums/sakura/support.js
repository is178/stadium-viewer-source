import { stadium } from './geometry.js'

export const kit = { home: 0xc41f55, shirts: 0xd43c69, away: 0xe9e9e6, shorts: 0x1c2148, sleeves: 0x1c2148 }
const cheering = {
  'ホームサポーター指定席（前段）': { team: 'home', fans: 0.95, cheer: true }, 'ホームサポーター自由席（後段）': { team: 'home', fans: 0.9, cheer: true },
  ビジターサポーター指定席: { team: 'away', fans: 0.95, cheer: true }, ミックスメイン南S指定席: { team: 'away', fans: 0.45 }
}
const sides = new Map(stadium.ticket_areas.items.flatMap(({ name, blocks }) => cheering[name] ? blocks.map(code => [code, cheering[name]]) : []))
export const sideOf = block => sides.get(block?.code)
