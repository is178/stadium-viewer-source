// 作り込んだ3Dを、部品のファイルから組み立てる。スタジアムの detail.js は、これに渡す物を書くだけにする。
import * as THREE from '../../vendor/three.used.min.js'
import { assemble, linear } from './assemble.js'
import { EXTRA, extras, extrasHead, printTexture } from './extras.js'
import { lampGlow } from './glow.js'
import { KIND, Mesher } from './mesh.js'
import { pipes as round } from './pipes.js'
import { fence } from './rails.js'
import { scoreOnly } from './signs.js'
import { goals } from './turf.js'

// 時間帯ごとの明るさの、出発点。写真と比べて、スタジアムの times で上書きする。
const usual = {
  day: { expose: 1.1, sky: 1.15, light: { haze: [0.24, 0.4, 0.66, 0.00006] } },
  cloudy: { expose: 1.4, sky: 0.235, light: { haze: [0.4, 0.46, 0.55, 0.00003], cloud: [0.63, 0.71, 0.84, 1.6] } },
  evening: { expose: 1.6, sky: 1.9, light: { haze: [0.12, 0.14, 0.17, 0.00005] } },
  dusk: { expose: 1.25, sky: 2.2, light: { haze: [0.045, 0.06, 0.085, 0.00008] } },
  night: { expose: 1.9, sky: 0.13, stands: 0.32, stripe: 0.07, light: { flood: 1, haze: [0.06, 0.07, 0.065, 0.0001], top: [0.0008, 0.001, 0.002], low: [0.0016, 0.0021, 0.0036] } }
}
// 描く式を分ける、種類の組。部品ごと（stands 50〜69、rooms 70〜89、roof 90〜109、rails 130〜139）に分けるので、1つの部品の種類は、ほかの部品の面を重くしない。mesh.js の chunks は、組を7つまでしか分けられない。
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i), split = [[KIND.step, KIND.concrete], [EXTRA.aisle], [KIND.steel], range(50, 69), range(70, 89), range(90, 109), range(130, 139)]

// shapes は build.js の gather()、pieces は pieces.js の collect() の返り値。ground は芝と床（turf.js）で、rooms-fine.js が floor を書き出したら、そちらを使う。
// chairs は遠い椅子（far-chairs.js の farChairs）、lamps は灯具の並び、hidden は灯が隠れる割合の GLSL（glow.js）、poles はゴールの網の柱（turf.js の goals）。
// kinds は、部品のほかにスタジアムが足す面の種類、extra(mesh) は、部品のほかに足す形（長い腰掛けなど）。times は時間帯ごとの明るさ、always はどの時間帯にも足す look。
// clockScreens は映像部分に時計を含める画面の名前。隣に時計の板を建てた画面は含めない。
// pipe は、丸い棒の光の足し方（pipes.js の head・gain・mirror）。
// ほかの項目（shade、crowd、floors、surface、head、uniforms、layers、look）は、assemble.js へそのまま渡す。
export async function compose(renderer, { kit, shapes, pieces, ground, chairs, lamps, hidden, poles, cornerCloth, glare, clockScreens = [], kinds = [], extra, times = {}, always = { sides: ['home', 0.4] }, surface = {}, head = '', uniforms = {}, layers = [], pipe, look, ...rest }) {
  const mesh = new Mesher(), screens = new Mesher(), { looks } = pieces, { mesh: small, bars, glass, pipes } = pieces.buildPieces(), team = { value: new THREE.Vector3() }
  shapes.build((name, corners, uv = [0, 0, 1, 0, 1, 1, 0, 1]) => {
    if (shapes.ground.has(name)) return
    const p = corners.map(({ x, y, z }) => [x, y, z])
    if (shapes.screens.has(name)) return screens.quad(...p, 0xffffff, 0, clockScreens.includes(name) ? uv : scoreOnly)
    if (!looks[name]) throw Error('looks に無い面：' + name)
    const pane = looks[name][1] === EXTRA.pane; (pane ? glass : mesh).quad(...p, ...looks[name], uv)
  }, true)
  goals(mesh, poles, cornerCloth); extra?.(mesh)
  const info = glass.info
  for (let i = 0; i < info.length; i += 3) info[i] = EXTRA.pane
  const made = m => m.idx.length ? m.geometry() : undefined
  const detail = await assemble(renderer, {
    ...rest, kit, ground: pieces.floor ?? ground, lamps: [], solids: [mesh, small].filter(m => m.idx.length).map(m => m.geometry()), glass: made(glass), screens: made(screens),
    surface: { gaps: ['vec3(.075, .08, .09)', 'vec3(.05, .055, .06)'], split, team: 'uTeam', ...surface, kinds: [...kinds, ...pieces.kinds, extras].join('\nelse ') },
    head: `uniform vec3 uTeam;\n${extrasHead}\n${head}\n${pieces.head}`, uniforms: { ...uniforms, uTeam: team, uPrint: { value: printTexture() } },
    layers: [chairs, ...bars.idx.length ? [fence(bars.geometry())] : [], ...pipes.idx.length ? [round(pipes.geometry(), pipe)] : [], ...layers, lampGlow(lamps, hidden, glare)],
    look(now) { team.value.fromArray(linear(now.home ?? kit.home)); look?.(now) }
  })
  const own = Object.fromEntries(Object.keys(usual).map(time => [time, { ...usual[time], ...times[time], light: { ...usual[time].light, ...times[time]?.light } }]))
  return { ...detail, setLook(now = {}) { const base = own[now.time ?? 'day']; detail.setLook({ ...always, ...base, ...now, light: { ...base?.light, ...now.light } }) } }
}
