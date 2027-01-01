import { stadium, buildModel, blockAddress, seatEye } from '../../web/stadiums/nissan/geometry.js'

const model = buildModel(stadium)
const blocks = stadium.blocks.items
const failures = []
const check = (ok, message) => { if (!ok) failures.push(message) }
const turn = a => ((a % 360) + 360) % 360
const letters = { main: 'W', back: 'E', north: 'N', south: 'S' }

const expected = Object.values(letters).flatMap(l => [1, 2].flatMap(t => [1, 2, 3, 4, 5, 6].map(n => l + t + n))).sort()
check(JSON.stringify(blocks.map(b => b.code).sort()) === JSON.stringify(expected), 'the 48 block codes are not exactly W/E/N/S 11-16 and 21-26')

for (const tier of [1, 2]) {
  const ring = blocks.filter(b => b.tier === tier).sort((a, b) => a.from - b.from)
  let total = 0
  ring.forEach((b, i) => {
    const next = ring[(i + 1) % ring.length]
    const width = turn(b.to - b.from)
    total += width
    check(width > 0 && width < 30, `${b.code} is ${width.toFixed(2)} degrees wide`)
    check(Math.abs(turn(b.to - next.from + 180) - 180) < 0.011, `${b.code} does not meet ${next.code}`)
    check(turn(b.angle - b.from) < width, `${b.code} entrance is outside its range`)
  })
  check(Math.abs(total - 360) < 0.3, `tier ${tier} blocks cover ${total.toFixed(2)} degrees`)
}

for (const b of blocks) {
  check(b.code[0] === letters[b.stand] && Number(b.code[1]) === b.tier, `${b.code} has the wrong stand or tier`)
  const n = Number(b.code[2])
  const next = blocks.find(o => o.stand === b.stand && o.tier === b.tier && Number(o.code[2]) === n + 1)
  // 番号は上から見て反時計回りに増える。左手系なので atan2(y, x) は減る。
  if (next) check(turn(b.angle - next.angle) < 180, `${b.code} to ${next.code} runs the wrong way`)
  for (const t of [0, 0.5, 1]) {
    const eye = seatEye(model, blockAddress(model, b, 0, t))
    const want = b.from + t * turn(b.to - b.from)
    const got = Math.atan2(eye.y, eye.x) * 180 / Math.PI
    check(Math.abs(turn(got - want + 180) - 180) < 1e-6, `${b.code} t=${t} lands at ${turn(got).toFixed(3)}, expected ${turn(want).toFixed(3)}`)
  }
  const eye = seatEye(model, blockAddress(model, b, 0))
  const side = { main: eye.y < 0, back: eye.y > 0, north: eye.x > 0, south: eye.x < 0 }[b.stand]
  check(side, `${b.code} is not on the ${b.stand} side`)
}

const areas = stadium.ticket_areas.items
check(new Set(areas.map(a => a.name)).size === areas.length, 'a ticket area name is repeated')
for (const area of areas) {
  check(area.blocks.length > 0, `${area.name} has no block`)
  for (const code of area.blocks) check(blocks.some(b => b.code === code), `${area.name} points at ${code}, which is not a block`)
}


if (failures.length) {
  console.error(failures.join('\n'))
  console.error('FAIL', failures.length)
  process.exit(1)
}
console.log('PASS', blocks.length, 'blocks,', areas.length, 'ticket areas')
