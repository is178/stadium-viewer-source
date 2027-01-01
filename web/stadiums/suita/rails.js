import { d, decks, stadium } from './geometry.js'
import { mix, onDeck } from './pen.js'

const { rails: { boards }, stands: { front, balcony }, rooms: { press } } = stadium.shell
export const light = {
  wall_ad: 0xd5d7db, wall_ad_blue: 0x254a8d, wall_ad_dark: 0x303741,
  side_wall_ads: 0xe1e2e3, side_wall_ads_blue: 0x2b5496, room_press_sign: 0xdfdfe0
}

export function build(add, fine) {
  function plate(deck, name, a, b, s, top, height) {
    const draw = onDeck(add, deck), face = s - boards.depth
    if (fine) draw.box(name, [a, b], [face, s], [top-height, top], ['back'])
    else draw.band(name, [face, top-height], [face, top], a, b)
  }
  const pattern = ['wall_ad', 'wall_ad_blue', 'wall_ad', 'wall_ad', 'wall_ad_dark', 'wall_ad']
  function band(deck, bays, centre = 0) {
    const s = deck.rows.get(1).front, top = deck.tier === 2 ? balcony.vip : balcony.upper
    for (let i = 0; i < 2*bays; i++) {
      const a = centre + (i-bays)*d.bay/2
      plate(deck, pattern[i%pattern.length], a+boards.seam, a+d.bay/2-boards.seam, s, top-boards.margin, boards.height)
    }
  }
  band(decks.main_middle, boards.mainBays)
  band(decks.back_middle, boards.vipBays)
  band(decks.back_upper, boards.upperBays)
  for (const deck of [decks.nw_middle, decks.ne_middle]) {
    const middle = -Math.sign(deck.c*deck.s)*(d.front_wall_short-d.front_wall_long)/Math.SQRT2
    band(deck, 2, middle)
  }
  for (const k of [-1, 1]) {
    const at = i => k*mix(front.boxWidth/2, boards.lowerEnd, i/boards.lowerCount)
    for (let i = 0; i < boards.lowerCount; i++) {
      const [a, b] = [at(i), at(i+1)].sort((a, b) => a-b)
      const name = i === boards.lowerCount-1 ? 'side_wall_ads_blue' : 'side_wall_ads'
      plate(decks.back_lower, name, a+boards.seam, b-boards.seam, d.front_wall_long, front.top-boards.margin, boards.lowHeight)
    }
  }
  const centre = (press.z[2]+press.z[3])/2
  plate(decks.main_upper, 'room_press_sign', -boards.pressWidth/2, boards.pressWidth/2, press.face, centre+boards.pressHeight/2, boards.pressHeight)
}
