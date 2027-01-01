// 三ツ沢の作り込み版。形は shape.js・around.js と、列ごとの rows.js・chairs.js。面の描き方は paint.js、色は colours.js、光は shade.js、観客は crowd.js。ここで1つにまとめて、共通の組み立て（web/src/detail/assemble.js）へ渡す。
import { buildAround } from './around.js'
import { arms, createRims, PAN, panOf, pans, pipes } from './chairs.js'
import { colours } from './colours.js'
import { crowd } from './crowd.js'
import { buildBoards, gateCell, guides, ladder, signTexture, wires } from './fittings.js'
import { d, data, faces, front } from './geometry.js'
import * as paint from './paint.js'
import { flat, OWN, terrace } from './rows.js'
import { shade } from './shade.js'
import { buildShape } from './shape.js'
import * as trees from './trees.js'
import { assemble, linear } from '../../src/detail/assemble.js'
import { KIND, Mesher } from '../../src/detail/mesh.js'
import { albedo } from '../../src/detail/shade.js'
import { goals } from '../../src/detail/turf.js'

const f = x => x.toFixed(3)

// 面の名前ごとの描き方。書いていない名前は、模様の無い面。
const kinds = {
  ...Object.fromEntries(['lowTread', 'lowRiser', 'highTread', 'highRiser', 'mainTread', 'mainRiser', 'walk', 'walkEdge', 'gateFoot'].map(name => [name, OWN.slab])),
  rear: OWN.panel, rearLow: OWN.panel, booth: OWN.booth, boothWindow: OWN.booth, plate: OWN.sign, window: OWN.pane, glass: OWN.pane, door: OWN.mouth, mainDoor: OWN.mouth,
  ...Object.fromEntries(['rearCap', 'gate', 'gateCap', 'inner', 'mainInner', 'mainWhite', 'mainWhiteCap', 'mainSide', 'curb', 'tunnel', 'tunnelSide', 'under', 'underRear', 'pier', 'pathInner'].map(name => [name, KIND.concrete]))
}
// 列の床と蹴込みは、軽い3Dでは椅子の影をならした色なので、ここでは日の当たったコンクリートの色にする。
// 出入口の奥、放送の建物の壁、メインの前の壁の内側と、青い帯の下も、日かげをならした色ではなく、面そのものの色にする。
const bare = { low: colours.slab, high: colours.slab, main: colours.slabMain, door: colours.mouth, mainDoor: colours.mouthMain, booth: colours.boothWall, boothWindow: colours.boothWall, mainInner: colours.wallMain, pier: colours.pierWall, pathInner: colours.pierFloor }, bareOf = name => bare[/^(low|high|main)(Tread|Riser)$/.exec(name)?.[1] ?? name]
// 透ける物と、ここでは描かない物（床は paint が、椅子は chairs.js が、灯具は共通の部品が描く）。
const covers = ['benchGlass', 'shelter', 'benchSide'], drawn = new Set(['grass', 'track', 'path', 'blue', 'blueFront', 'blueLast', 'navy', 'navyFront', 'navyLast', 'lamp', 'clock', 'screen', 'leafTop', 'leaf', 'leafSide', 'leafLow'])

// 細い帯を、同じ太さの丸い管にする。太い物は false。
function round(mesh, p, colour) {
  const l = (i, j) => Math.hypot(...p[i].map((v, k) => v - p[j][k])), mid = (i, j) => p[i].map((v, k) => (v + p[j][k]) / 2), across = l(0, 1), up = l(1, 2)
  if (Math.min(across, up) > 0.12 || Math.max(across, up) < 0.3) return false
  mesh.tube(...(across > up ? [mid(0, 3), mid(1, 2)] : [mid(0, 1), mid(2, 3)]), Math.min(across, up) / 2, colour, OWN.tube, 6)
  return true
}

function build() {
  const stand = new Mesher(), rows = new Mesher(), glass = new Mesher(), roofs = new Mesher(), screens = new Mesher(), boards = new Mesher(), lamps = [], towers = data.layout.towers.at
  rows.line = []
  const white = albedo(colours.rail)
  for (const { name, p, step, text } of [...buildShape(), ...buildAround()]) {
    const [a, b] = p, l = Math.hypot(b.x - a.x, b.y - a.y) || 1, along = q => (q.x * (b.x - a.x) + q.y * (b.y - a.y)) / l, colour = albedo(bareOf(name) ?? colours[name])
    // 共通の描き方は、左の2割が時計。時計は画面の左の黒い板にあるので、四角をそこまで広げる。
    if (name === 'screen') { const [q, r, s, t] = p.map(flat), left = (a, b) => a.map((v, k) => b[k] + (v - b[k]) * 1.25); screens.quad(left(q, r), r, s, left(t, s), 0xffffff) }
    if (name === 'lamp') { const at = ['x', 'y', 'z'].map(k => p.reduce((t, q) => t + q[k], 0) / 4), near = towers.findIndex(([x, y]) => Math.hypot(at[0] - x, at[1] - y) < 6); lamps.push({ at, turn: near < 0 ? 0 : lamps.length % 6 - 2.5, group: near < 0 ? lamps.length : near }) }
    if (step) { terrace(rows, { p, step }, { colour, tag: albedo(step.f === faces.main ? colours.tagMain : colours.slab), plate: albedo(colours.tag), coat: albedo(colours.slabCoat) }); continue }
    if (drawn.has(name) || ['rail', 'steel', 'benchPost'].includes(name) && round(stand, p.map(flat), colour)) continue
    if (covers.includes(name)) { roofs.quad(...p.map(flat), colour, covers.indexOf(name)); continue }
    (name === 'mesh' ? glass : stand).quad(...p.map(flat), colour, kinds[name] ?? KIND.plain, text ? gateCell(Number(text.split(' ')[1])) : name === 'rear' || name === 'rearLow' ? [0, 0, l, 0, l, 1, 0, 1] : p.flatMap((q, i) => [along(q), i >> 1]))
    if (name === 'rear') wires(stand, p, white)
  }
  goals(stand); ladder(stand, white); pipes(stand, albedo(colours.pipe), ({ stand }) => albedo(stand === 'main' ? colours.armMain : colours.boardWhite)); guides(stand, albedo(colours.tag))
  buildBoards(boards)
  return { stand, rows, glass, roofs, screens, boards, lamps }
}

// 床。芝のまわりに、赤茶色の帯がある。芝は四隅が斜めに切れている。メインの前だけ、帯とスタンドの間がコンクリートの通路で、境に溝がある。
// 芝は、共通の芝を使わずにここで塗る。三ツ沢の5試合の写真では、共通の色の3分の1ほどの明るさで、真上から見るほど濃く、遠くを浅い角度で見るほど、葉の照りで明るい。縞は幅 5.25 m で、中央の線が境になり、刈った向きに見ると明るい。明るさは、時間帯ごとの写真に合わせた。
const { path, path_half, turf_over } = data.layout.pitchside, [x, y, cut] = [d.grass_length / 2, d.grass_width / 2 + turf_over, 3]
const ground = { size: [2 * Math.max(front.east, -front.west), 2 * Math.max(front.back, -front.main)], edge: 0, paint: `
c = vec3(${linear(albedo(colours.track)).map(f)}) * (.86 + .3 * mottle) * grain;
{ float walk = inside(p.y - ${f(path)}) * step(q.x, ${f(path_half)}); c = mix(c, vec3(${linear(albedo(colours.path)).map(f)}) * (.86 + .24 * mottle + .1 * (noise(p * 1.7) - .5)) * grain, walk); c *= 1. - .6 * band(p.y - ${f(path + 0.08)}, .13) * step(q.x, ${f(path_half)}); }
float green = inside(max(box(p, vec2(0.), vec2(${f(x)}, ${f(y)})), (q.x + q.y - ${f(x + y - cut)}) * .7071)), sun = step(.001, uSunCol.r), lamp = smoothstep(.1, .4, uFlood), dark = smoothstep(.4, 1.4, uFlood);
float body = mix(mix(.052, mix(.039, .034, dark), lamp), .034, sun), sheen = mix(mix(.01, mix(.036, .062, dark), lamp), .031, sun) * (1. - smoothstep(.1 - .02 * dark, .36 - .09 * dark, normalize(uEye - vP).z));
float mown = smoothstep(-.06, .06, sin(clamp(p.x, -52.4, 52.4) * ${f(Math.PI / 5.25)})) * 2. - 1.;
vec3 g = (body * vec3(.64, 1., .17 + .2 * dark) + sheen * vec3(.88, 1., .5)) * (1. + mix(.05 * (1. - dark), .115, sun)*mix(1.,.12,clamp(-uWarm,0.,1.))*mown * normalize(p - uEye.xy).y) * (.84 + .2 * mottle + .14 * fbm(p * vec2(.5, 1.7)));
float dormant=clamp(-uWarm,0.,1.);
   float comb=pore(p.yx*vec2(2.22,.096))-.5;
   g*=mix(vec3(1.),vec3(1.158,.913,1.237)*(1.+comb*.12),dormant);
   c = mix(c, g * (1. + (noise(p * 9.) - .5) * .5 * fine + (noise(p * 31.) - .5) * .5 * fine * fine), green); wet = mix(.35, .5, green);` }

// 椅子の色。メインは紺、ほかは青。
const pan = block => albedo(block.stand === 'main' ? colours.panMain : panOf(block) === PAN.slab ? colours.panSlab : colours.pan)

export async function createDetail(renderer, { kit }) {
  const { stand, rows, glass, roofs, screens, boards, lamps } = build(), rims = createRims(pan, paint.rims)
  const made = await assemble(renderer, { kit, shade: shade(), crowd: crowd(), ground, lamps, solids: [stand.geometry(), rows.geometry()], floors: [], glass: glass.geometry(), screens: screens.geometry(), flags: boards.geometry(),   // flags は、観客のいる日だけ見える
    head: paint.head, uniforms: { uSigns: { value: signTexture() } }, surface: { kinds: paint.kinds, gaps: ['vec3(.03, .055, .12)', 'vec3(.012, .02, .05)'] },
    layers: [{ geometry: pans(pan), paint: paint.pans }, ...rims.layers, { geometry: arms(({ stand }) => albedo(stand === 'main' ? colours.armMain : colours.arm)), paint: paint.arms, alphaToCoverage: true }, { geometry: trees.crowns(albedo(colours.crown)), paint: trees.paint, alphaToCoverage: true }, { geometry: roofs.geometry(), paint: paint.covers, transparent: true, depthWrite: false, order: 2 }] })
  return { ...made, setEye(eye, view) { made.setEye(eye, view); rims.setEye(eye, made.shading.uniforms.uNear.value) } }
}
