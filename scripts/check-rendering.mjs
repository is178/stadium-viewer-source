// 配布物に入る人物と、描画用に短くしたプログラムの境目を確かめる。
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { matches } from './serve.mjs'
import { bindViewer, checkModelData, checkResources, packRendering, viewerRoutes } from './pack-rendering.mjs'
import { decodeFigures } from '../web/src/detail/figures.js'
import { bakeDimensions, packStadium, stadiumFields } from './pack-stadium.mjs'
import { bare } from './bare.mjs'
import { models } from '../web/src/detail/figure-layout.js'
import { stadiums } from '../web/stadiums/index.js'

const root = fileURLToPath(new URL('../web', import.meta.url))
const bytes = await readFile(root + '/assets/figures.bin')
checkModelData(bytes)
assert.throws(() => checkModelData(Buffer.concat([bytes, Buffer.of(0)])))
assert.throws(() => checkResources(['files/test.js.map']))
assert.throws(() => checkResources(['files/test.js'], '//# sourceMappingURL=site.js.map'))
assert.throws(() => checkResources(['files/test.js'], models[2]))
const { people, players, heads, dressed } = await decodeFigures(bytes)
assert.equal(dressed.length, 21)
const cast = [...people, ...players]
assert.deepEqual(cast.map(p => p.name), models.slice(0, 21))
let high = 0, low = 0
for (const [i, person] of cast.entries()) {
  assert.equal(person.lods.length, i < 17 ? 2 : 1)
  assert.equal(person.lods[0], dressed[i].g)
  high += person.lods[0].index.count / 3
  if (i < 17) low += person.lods[1].index.count / 3
}
for (const g of [...cast.flatMap(p => p.lods), ...heads]) {
  for (const a of Object.values(g.attributes)) {
    assert.equal(a.count, g.attributes.position.count)
    assert(a.array.every(Number.isFinite))
  }
  assert(g.index.array.every(i => i < g.attributes.position.count))
}
// 表示を軽くする改修で、距離別の上限を越えていないか。
assert(high > 0 && high <= 102160)
assert(low > 0 && low <= 5741)

assert.throws(() => checkResources(['files/design.js'], 'd.ring_end_centre'))
assert.throws(() => checkResources(['files/pitch.js'], 'float fieldShade(vec2 p)'))
const symbols = new Map(), files = packRendering(root, symbols)
for (const key of ['fieldShade', 'flagShade', 'closeGrass', 'patchUV']) assert(symbols.has(key))
assert.equal(symbols.size, new Set(symbols.values()).size)
// 寸法の名前は、式に直に書ける物は消え、残る物も短い名前に変わる。
let baked = 0, kept = 0
for (const id of Object.keys(stadiums)) {
  const file = (await readFile(`${root}/stadiums/${id}/index.js`, 'utf8') + await readFile(`${root}/stadiums/${id}/geometry.js`, 'utf8')).match(/data\/[\w-]+\.json/)[0]
  const data = bare(JSON.parse(await readFile(new URL('../' + file, import.meta.url)))), fields = stadiumFields(root, new Map([[id, data]]))
  for (const field of ['colours', 'range', 'uniforms', 'value']) assert(!fields.aliases.has(field))
  const reduced = bakeDimensions(files, `${root}/stadiums/${id}/data.js`, data, fields.shared), packed = packStadium(reduced, fields.aliases)
  for (const name of Object.keys(data.dims)) {
    if (name in reduced.dims) kept++; else baked++
    if (fields.aliases.has(name) || !(name in reduced.dims)) assert(!new RegExp(`\\b${name}\\b`).test(packed), id + ' ' + name)
  }
}
assert(baked > 0 && kept > 0)

for (const [path, text] of files) {
  if (path.endsWith('/light.js')) assert(!/readMaterial|readParts/.test(text))
  if (/\/detail\/(?:turf|surface|sky|crowd|far-chairs)\.js$/.test(path)) {
    assert(text.includes('readMaterial('), path)
    assert(!/\bsmoothstep\s*\(/.test(text), path)
  }
  for (const id of models.filter(name => name.includes('-'))) assert(!text.includes(id), path + ' ' + id)
}

// 1本の式の途中に値を差し込んでも、プリプロセッサの行や外から渡す変数は保つ。
const sample = await mkdtemp(join(tmpdir(), 'stadium-render-'))
try {
  for (const name of ['src/detail', 'stadiums/ground', 'vendor']) await mkdir(join(sample, name), { recursive: true })
  const shaderFile = join(sample, 'src/detail/shade.js')
  await writeFile(shaderFile, [
    'const n = 3',
    'export const lights = `#define LAMPS ${n}\\nuniform float first, sharedLight;\\nfloat testLight(){return sharedLight;}`',
    'export const face = "float colourOf(){float sharedLight=.3;return sharedLight;}"'
  ].join('\n').replaceAll('\\n', '\n'))
  const compiled = packRendering(sample).get(shaderFile)
  const sampleModule = await import('data:text/javascript;base64,' + Buffer.from(compiled).toString('base64'))
  assert.match(sampleModule.lights, /^#define LAMPS 3\nuniform float first,\s*sharedLight;/)
  assert.match(sampleModule.face, /\bsharedLight\b/)

  const directory = join(sample, 'stadiums/ground')
  const geometry = join(directory, 'geometry.js')
  await writeFile(join(sample, 'src/common.js'), 'export const height = d => d.upper_height')
  await writeFile(geometry, 'export const read = (d, end) => [d.upper_height, d.west_x, d[`${end}_x`], d.fixed_height, d.sectionDepth]')
  const dataFile = join(directory, 'data.js')
  const dims = { upper_height: { value: 1 }, west_x: { value: 2 }, fixed_height: { value: 3 }, sectionDepth: { value: 4 } }
  const names = stadiumFields(sample, new Map([['ground', { dims }]]))
  const prepared = packRendering(sample)
  const result = bakeDimensions(prepared, dataFile, { dims }, names.shared)
  assert.deepEqual(Object.keys(result.dims), ['upper_height', 'west_x', 'sectionDepth'])
  assert(!names.aliases.has('west_x'))
  assert.match(prepared.get(geometry), /\(3\)/)
} finally {
  await rm(sample, { recursive: true, force: true })
}


// 会場の部品だけを対象にし、検索・シェア・通常のスクリプト取得は通す。
const resources = {
  'files/ABCD2345.js': 'stadiums/sample/data.js',
  'files/BCDE3456.js': 'src/detail/turf.js',
  'files/CDEF4567.js': 'src/scene.js',
  'files/DEFG5678.js': 'src/app.js',
  'files/EFGH6789.js': 'vendor/three.used.min.js'
}
const routes = viewerRoutes(Object.fromEntries(Object.entries(resources).map(([k, path]) => [k, { inputs: { [path]: {} } }])))
const target = '/files/ABCD2345.js'
for (const [where, headers, denied] of [
  [target, {}, true],
  ['/files/BCDE3456.js', { 'sec-fetch-site': 'cross-site', 'sec-fetch-dest': 'script' }, true],
  ['/files/CDEF4567.js', { 'sec-fetch-site': 'none' }, true],
  [target, { 'sec-fetch-site': 'same-origin' }, false],
  [target, { 'sec-fetch-dest': 'script' }, false],
  [target, { 'user-agent': 'Mozilla/5.0 (iPhone)' }, false],
  [target, { referer: 'https://stadium.example/' }, false],
  ...['/', '/toyota/', '/files/DEFG5678.js', '/files/EFGH6789.js', '/files/three-LICENSE.txt',
    '/files/people-12345678.bin', '/og/toyota/index.jpg', '/sky/toyota.json'].map(path => [path, {}, false])
]) {
  const match = matches(where, headers)
  const redirect = routes.redirects.find(match)
  assert.equal(redirect?.destination, denied ? '/' : undefined)
  if (denied) {
    assert.equal(redirect.permanent, false)
    assert(routes.headers.filter(match).some(rule => rule.headers.some(h => h.key === 'Cache-Control' && h.value.includes('no-store'))))
  }
}


const code = "import {x} from './a.js'\nreached(x)"
const url = 'https://stadium.example'
const entry = bindViewer(code, url).slice(code.indexOf('\n') + 1)
for (const where of [url, 'http://localhost:5173', 'http://127.0.0.1:8001', url + '.example.org', 'https://elsewhere.example']) {
  const location = new URL(where + '/toyota/?seat=1#view')
  let ok = false, link
  const document = { createElement: () => ({}), body: { replaceChildren: a => { link = a } } }
  runInNewContext(entry, { location, document, x: 7, reached: n => { ok = n === 7 } })
  const own = where === url || where.startsWith('http:')
  assert.equal(ok, own)
  assert.equal(link?.href, own ? undefined : url + '/toyota/')
}
console.log('会場の設計表と描画式、観客17体・選手4体の形と索引、制作用の名前、別サイトにコピーしたときの起動を検査した。')
