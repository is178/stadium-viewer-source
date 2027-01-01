import { KIND, Mesher } from './mesh.js'
import { person } from './people.js'

const black = 0x191e25, rubber = 0x101317, grey = 0x505761, ivory = 0xdad9c9

// 右目の前にファインダーを置く。人物、折り畳み椅子、一脚は一組で向きと床を合わせる。
export function pressLine(places, vest, floor = 0) {
  const mesh = new Mesher()
  const crew = places.map(({ x, y, f: [a, b] }, i) => {
    const at = (u, v, z) => [x - u * b + v * a, y + u * a + v * b, floor + z]
    station(mesh, at, (u, v, z) => [-u * b + v * a, u * a + v * b, z], i)
    return person('press-lean', x, y, [a, b], vest(i), black, black, floor, true)
  })
  const shadow = new Mesher(), local = (u, v, z) => [u, v, z]
  station(shadow, local, local, 0)
  return { crew, equipment: mesh.geometry(), shadow: shadow.geometry() }
}

function station(mesh, at, offset, i) {
  const box = (p, wide, deep, high, colour) => mesh.box(p, offset(wide / 2, 0, 0), offset(0, deep / 2, 0), [0, 0, high / 2], colour)
  const centre = .031, axis = 1.174, lens = t => at(centre, t, axis)
  box(at(centre, -.042, 1.147), .153, .093, .125, black)
  box(at(.091, -.021, 1.133), .044, .089, .127, rubber)
  box(at(centre, -.079, 1.196), .052, .056, .043, rubber)
  for (const [from, to, r, colour] of [
    [-.008, .09, .058, ivory], [.085, .12, .061, rubber], [.118, .226, .062, ivory],
    [.22, .27, .07, black], [.263, .354, .072, ivory], [.35, .458, .085, rubber], [.347, .357, .087, grey]
  ]) mesh.tube(lens(from), lens(to), r, colour, KIND.plain, 12)
  // 鏡筒の前面。外周を閉じ、奥にガラスを入れる。
  const disk = (t, r, colour) => {
    const edge = i => at(centre + r * Math.cos(i * Math.PI / 6), t, axis + r * Math.sin(i * Math.PI / 6))
    for (let j = 0; j < 12; j += 2) mesh.quad(lens(t), edge(j), edge(j + 1), edge(j + 2), colour)
  }
  disk(.42, .085, 0x111621); disk(.422, .067, 0x183047)
  box(at(centre, .196, 1.1), .05, .068, .055, grey)
  const pole = z => at(centre, .196, z)
  for (const [from, to, r, colour] of [[0, .04, .02, rubber], [.04, .5, .012, grey], [.49, 1.1, .017, black], [.48, .53, .02, rubber]]) mesh.tube(pole(from), pole(to), r, colour, KIND.steel, 6)
  box(at(0, -.255, .383), .382, .355, .034, i % 3 ? 0x242a36 : 0x394448)
  for (const side of [-1, 1]) {
    const u = .164 * side
    mesh.beam(at(u, -.44, .012), at(u, -.10, .38), .024, grey, KIND.steel)
    mesh.beam(at(u - side * .025, -.09, .012), at(u - side * .025, -.41, .38), .024, grey, KIND.steel)
    mesh.tube(at(u - side * .042, -.267, .2), at(u + side * .019, -.267, .2), .021, rubber)
  }
  for (const y of [-.44, -.09]) mesh.tube(at(-.181, y, .014), at(.181, y, .014), .014, black)
}
