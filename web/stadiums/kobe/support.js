import { stadium } from './geometry.js'

const cheering = {
  サポーターズシート: { team: 'home', fans: 0.55, cheer: true }, ビジターシート: { team: 'away', fans: 0.95, cheer: true },
  メインサポーター指定席: { team: 'home', fans: 0.7 }, ビッグサポーター指定席: { team: 'home', fans: 0.7 }, 'ホーム指定席（北）': { team: 'home', fans: 0.45 }
}
const sides = new Map(stadium.ticket_areas.items.flatMap(({ name, blocks }) => cheering[name] ? blocks.map(code => [code, { ...cheering[name] }]) : []))
for (const code of ['W1-331', 'W2-331', 'E1-52', 'E2-45']) sides.delete(code)
export const sideOf = block => sides.get(block?.code)
export const vacant = new Set(['N1-111', 'N2-111'])
