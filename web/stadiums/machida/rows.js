import { bands, blocks, distance, isEnd, point, step } from './geometry.js'
export const colours = { backlessSeat: 0x2878bc, blueSeat: 0x174b96, premiumSeat: 0xe85c32 }

const low = { face: 'backlessSeat', front: [-.22, .45], rear: [.16, .45] }
const high = { face: 'blueSeat', front: [-.22, .43], rear: [.22, .79] }
export const forms = {
  backless: { ...low, half: .19 },
  wideBackless: { ...low, half: .215 },
  blue: { ...high, half: .195 },
  wideBlue: { ...high, half: .215 },
  premium: { ...high, face: 'premiumSeat', half: .235 }
}

function kind(block, pitch) {
  if (block.stand === 'main' && block.code === '中央') return 'premium'
  if (isEnd(block) || block.stand === 'back' && block.tier === 1) return pitch < .45 ? 'backless' : 'wideBackless'
  return pitch < .45 ? 'blue' : 'wideBlue'
}

function bench(block, row, seats) {
  const { stand } = block, { depth, floor } = step(block, row), count = seats.length
  const middle = i => seats[i].u
  const centre = (middle(0) + middle(count - 1)) / 2
  const du = count > 1 ? (middle(count - 1) - middle(0)) / (count - 1) : .43 / distance(block, depth, centre - .5, centre + .5)
  const edge = i => middle(0) + (i - .5) * du
  const pitch = distance(block, depth, centre - du / 2, centre + du / 2)
  function ahead(u) {
    const [x, y] = point(stand, u - .001, depth, 0), [a, b] = point(stand, u + .001, depth, 0)
    const length = Math.hypot(a - x, b - y)
    return [(y - b) / length, (a - x) / length]
  }
  function at(u, behind, up) {
    const [x, y, z] = point(stand, u, depth, floor + up), [fx, fy] = ahead(u)
    return [x - behind * fx, y - behind * fy, z]
  }
  const way = ahead(centre)
  return { block, row, count, pitch, middle, edge, at, ahead, way, kinds: Array(count).fill(kind(block, pitch)) }
}

export const benches = []
for (const block of blocks) for (const { row, seats } of bands(block)) {
  for (let start = 0, end; start < seats.length; start = end) {
    end = start + 1
    while (end < seats.length && end - start < 32 && seats[end].bay === seats[start].bay &&
      Math.abs(seats[end].number - seats[end - 1].number) === 1) end++
    benches.push({ ...bench(block, row, seats.slice(start, end)), line: benches.length })
  }
}

export function chairs(add) {
  for (const { count, kinds, edge, at } of benches) {
    const { face, front, rear } = forms[kinds[0]]
    const corner = (i, profile) => {
      const [x, y, z] = at(edge(i), ...profile)
      return { x, y, z }
    }
    for (let i = 0; i < count; i += 8) {
      const j = Math.min(i + 8, count)
      add(face, [corner(i, front), corner(j, front), corner(j, rear), corner(i, rear)])
    }
  }
}
