import { stadium } from './geometry.js'

export const kit = { home: 0xf2c80a, shirts: 0xd4b000, away: 0x2450a0, shorts: 0x18181a, socks: 0x18181a }
const areas = {
  '柏熱地帯（立見自由席）': { team: 'home', fans: 0.95, cheer: true }, サンライズシート: { team: 'home', fans: 0.75 }, コーナーシート: { team: 'home', fans: 0.65 },
  ARホーム指定席: { team: 'home', fans: 0.7 }, ALホーム指定席: { team: 'home', fans: 0.65 }, SDホーム指定席: { team: 'home', fans: 0.65 }, SFホーム指定席: { team: 'home', fans: 0.65 },
  MRホーム指定席: { team: 'home', fans: 0.6 }, SS指定席: { team: 'home', fans: 0.45 }, 'ビジター（ミックス）指定席': { team: 'away', fans: 0.5 }, 'ビジターゴール裏（立見）': { team: 'away', fans: 0.8, cheer: true }
}
const sides = new Map(stadium.ticket_areas.items.flatMap(({ name, blocks }) => blocks.map(code => [code, areas[name]])))
export const sideOf = block => sides.get(block.code)
