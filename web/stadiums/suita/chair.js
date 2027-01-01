import { d, stadium } from './geometry.js'
import { labelSeat } from '../../src/detail/seat-label.js'
import { seatKinds } from './rows.js'
import { skins } from './skin.js'
import { BLACK, chairSet, noChair, PALE, SECOND } from '../../src/detail/chair-maker.js'
import { albedo } from '../../src/detail/shade.js'

const { back, arm, cup, plate } = stadium.shell.chairs
export const EYE = -.28
const both = [-1, 1], bright = albedo(0xc4c1b8, .85), pad = 0x151d31

function frame(make, half, seat) {
  for (const s of both) make.box([s * half, EYE, seat - .08], [.014,.055,.13], BLACK, .8)
  if (!make.fine) return
  make.box([0, EYE - .04, seat - .2], [half,.025,.025], BLACK, .82)
  make.box([0, EYE - .04, (seat - .2)/2], [.032,.027,(seat - .2)/2], BLACK, .77)
}

function armrest(make, x) {
  const [width, depth, top] = arm, end = .06, hole = width * .38
  make.box([x, EYE + .11, top/2], [width*.37,.052,top/2], BLACK, .74)
  make.box([x, end-depth/2, top-.038], [width/2,depth/2,.022], BLACK, .45)
  const y = end - width*.68
  if (!make.fine) return
  const front = y+hole, rear = y-hole
  make.box([x, (end-depth+rear)/2, top-.008], [width/2,(depth+rear-end)/2,.008], BLACK, 1.35)
  make.box([x, (end+front)/2, top-.008], [width/2,(end-front)/2,.008], BLACK, 1.35)
  for (const s of both) make.box([x+s*(width/2+hole)/2, y, top-.008], [(width/2-hole)/2,hole,.008], BLACK, 1.35)
}

function shell(skin, spec, open, seat) {
  const { height, width, form } = spec, h = width/2, fine = skin.fine
  const cushioned = form === 'padded', fold = form === 'fold'
  const thick = fold ? back.depth : .05, sag = fold ? .012 : 0
  const shape = { cols: fine ? 8 : 2, turns: fine ? 4 : 1, mid: fine ? 3 : 1 }
  const rows = [[-.31,.34,h*(cushioned ? .71 : .86),.48],[-.33,.5,h*.9,.78],[-.36,.63,h*.97,.95],[-.396,height-.06,h,1],[-.411,height,h,1]]
  skin.sheet(rows, { ...shape, thick, round: cushioned ? .087 : .045, sag, hollow: .014, shade: .84, lip: 1.28 })
  if (cushioned) {
    skin.sheet([[-.302,.4,h*.72,.6],[-.334,.62,h*.9,.94],[-.374,height-.04,h*.91,1]], { ...shape, thick: .021, round: .065, hollow: .014, flip: -1, sides: [-1], rear: SECOND })
  }
  const w = fold ? back.width/2 : h - .018
  if (open) {
    skin.sheet([[-.3,seat,w-.01,.45],[-.16,seat+.006,w,.78],[back.length-.3,seat-.018,w,1]],
      { ...shape, thick: back.thickness, round: .054, hollow: .009, flip: -1 })
  } else {
    skin.sheet([[-.24,.26,w-.026,.52],[-.23,.39,w,.83],[-.244,.54,w,.96],[-.265,.64,w-.004,1]],
      { ...shape, thick: back.thickness, round: .078, hollow: -.009, rear: cushioned ? SECOND : 0 })
  }
  if (spec === seatKinds.seat_vc_pair) skin.label([0,-.366,height-.095], [-.125,0,0], [0,-.017,.064], PALE, 1)
  return sag
}

function wheelchair(make) {
  make.box([0,-.1,.44], [.2,.2,.02], BLACK, 1)
  make.shell([[-.31,.46,.19,.6],[-.36,.9,.19,1]], { thick: .02, front: BLACK })
  const rim = k => { const a = k * Math.PI / 6; return [-.2 + .29 * Math.cos(a), .36 + .29 * Math.sin(a)] }
  for (const s of both) {
    for (let k = 0; k < 12; k++) make.leg([s*.26,...rim(k)], [s*.26,...rim(k+1)], .012, BLACK, .9)
    make.leg([s*.2,.1,.44], [s*.2,.3,.1], .012, BLACK, .9)
  }
}

const forms = []
export const CHAIRS = Object.fromEntries(Object.entries(seatKinds).map(([kind, spec]) => {
  const { colour, light, width, height, form } = spec
  const base = albedo(parseInt(colour.slice(1), 16), light)
  const sheets = [
    { from: [.035,.34], to: [.15,height], half: [width*.43,width/2], round: .12 },
    { from: [-.04,.26], to: [-.015,.64], half: [width*.42,width*.46], round: .22, tone: .86 }
  ]
  if (kind === 'seat_vc_pair') sheets.push({ from: [.074,height-.16], to: [.111,height-.03], half: [.125,.125], colour: bright })
  const set = forms.push({ spec, last: false })
  if (form === 'padded' || form === 'arm') forms.push({ spec, last: true })
  return [kind, { set, end: forms.length, base, far: { colour: base, sheets } }]
}))

export function chairSets(made = new Set()) {
  const wheel = chairSet(wheelchair, false)
  if (wheel.open[0].index.count) made.add('seat_wheel')
  return [{ open: wheel.open, folded: noChair.folded }, ...forms.map(({ spec, last }) => {
    const { width, height, form } = spec, arms = form === 'arm' || form === 'padded'
    const seat = arms ? .45 : back.seat
    const frames = chairSet(make => {
      frame(make, width/2 - .004, seat)
      made.add('seat_frame')
      if (arms) {
        const gap = (form === 'padded' ? d.exciting_width : d.vip_width) / 2
        armrest(make, gap)
        if (last) armrest(make, -gap)
        made.add('seat_arm')
      }
    })
    for (const [pose, list] of Object.entries(frames)) frames[pose] = list.map((g, far) => {
      const skin = skins(!far), open = pose === 'open'
      const sag = shell(skin, spec, open, seat), [widthTag, highTag] = plate
      const label = { width: widthTag, height: highTag, oval: true }
      const plates = [{ ...label, z: height - sag - .044, side: -1 }]
      if (!open) plates.push({ ...label, z: .536, side: 1 })
      made.add('seat_number')
      if (form === 'fold') {
        skin.cup([width/2-.053, -.402-cup[1]/2, height-cup[2]-.084], cup[0]/2, .084, BLACK, .96)
        made.add('seat_cup')
      }
      return labelSeat(skin.onto(g), plates)
    })
    return frames
  })]
}

export const colour = ({ tone }) => CHAIRS[tone]?.base ?? 0
export const second = seat => seat.tone === 'seat_exciting' ? pad : colour(seat)
