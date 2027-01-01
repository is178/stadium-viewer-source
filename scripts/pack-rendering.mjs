// 配布版だけで、人物の呼び名を通し番号にし、描画式の繰り返しを縮める。
// 元のファイル・制作メモ・辞書の作り方・ソースマップは配布しない。
import assert from 'node:assert/strict'
import { inflateRawSync } from 'node:zlib'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import { parse } from 'acorn'
import { models } from '../web/src/detail/figure-layout.js'

const names = new Map(models.flatMap((name, i) =>
  name.includes('-') || name === 'keeper' ? [[name, 'm' + i.toString(36)]] : []))
const shader = /\b(?:float|vec[234]|mat[234]|sampler2D|varying|gl_FragColor|gl_Position|smoothstep|fwidth|uSunCol|inversesqrt|mix|clamp|dFdx|dFdy|uEye)\b|kind =/
const syntax = source => parse(source, { ecmaVersion: 'latest', sourceType: 'module' })

function visit(node, enter, parent) {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const child of node) visit(child, enter, parent)
    return
  }
  if (!node.type || enter(node, parent) === false) return
  for (const child of Object.values(node)) visit(child, enter, node)
}

function apply(source, edits) {
  let last = source.length
  for (const [start, end, value] of edits.sort((a, b) => b[0] - a[0])) {
    assert(end <= last, '文字列の書き換えが重なった')
    source = source.slice(0, start) + value + source.slice(end)
    last = start
  }
  return source
}

// 画面側でも、式の一部を文字列で探して置き換える。そこで使う空白は残す。
// プリプロセッサ、URL、式をまたぐブロックコメントは行の境目を変えない。
function compact(text, preserveLines = false) {
  if (/\\[nrt]|https?:|\*\/|<\w+ class=/.test(text)) return text
  const plain = text.replace(/\/\/[^\n]*/g, '')
  if (/[^\x00-\x7f]/.test(plain)) return text
  const trim = line => line.replace(/[ \t\r]+/g, ' ')
    .replace(/ *([;:{}=<>!*\[\]\/&|?,()]) */g, '$1')
    .replace(/(^|[^+\-]) ([+\-]) (?=[^+\-])/g, '$1$2')
    .replace(/\bif\(/g, 'if (')
    .replace(/\bkind==/g, 'kind == ')
    .replace(/\bgl_FragColor=(?!=)/g, 'gl_FragColor =')
    .replace(/,(?=(?:float|vec[234]|mat[234]) [a-zA-Z]\w*[,)]|inout )/g, ', ')
  if (preserveLines || plain.includes('#')) return plain.split('\n').map(line => /^\s*#/.test(line) ? line : trim(line)).join('\n')
  return trim(plain.replace(/\n/g, ' '))
}

function prepare(source) {
  const edits = []
  visit(syntax(source), (node, parent) => {
    if (node.type === 'Literal' && typeof node.value === 'string') {
      if (names.has(node.value)) {
        edits.push([node.start, node.end, JSON.stringify(names.get(node.value))])
      } else if (node.value.length >= 18 && shader.test(node.value) && /[;{}]/.test(node.value)) {
        const small = compact(node.value)
        if (small.length < node.value.length) edits.push([node.start, node.end, JSON.stringify(small)])
      }
    }
    if (node.type !== 'TemplateLiteral' || parent.type === 'TaggedTemplateExpression') return
    if (!node.quasis.some(q => shader.test(q.value.raw))) return
    // #define の途中で式が切れると、その次の断片の改行も意味を持つ。
    const directive = node.quasis.slice(0, -1).some(q => /(?:^|\n)[ \t]*#[^\n]*$/.test(q.value.raw))
    for (const { start, end } of node.quasis) edits.push([start, end, compact(source.slice(start, end), directive)])
    return false
  })
  return apply(source, edits)
}

// GLSL の関数と局所変数の名前をビルド時に短くする。JS から渡す
// attribute / uniform と組み込み関数、式を文字列で参照する箇所は保持する。
function shortenShaders(files, symbols) {
  const pieces = new Map(), declared = new Map(), keep = new Set(), used = new Set()
  const word = /\b[A-Za-z_]\w*\b/g
  const declaration = /\b(?:float|bool|int|vec[234]|mat[234])\s+([a-z]\w{4,})\b/g
  for (const [path, source] of files) {
    if (path.endsWith('/data.js')) continue
    const ranges = []
    visit(syntax(source), (node, parent) => {
      const literal = node.type === 'Literal' && (typeof node.value === 'string' || node.regex)
      if (!literal && node.type !== 'TemplateElement') return
      const text = source.slice(node.start, node.end)
      const glsl = !node.regex && parent.key !== node && shader.test(text) && /[;{}]/.test(text)
      for (const k of text.match(word) ?? []) {
        used.add(k)
        if (!glsl) keep.add(k)
      }
      if (!glsl) return
      for (const [, k] of text.matchAll(declaration)) declared.set(k, 1 + (declared.get(k) ?? 0))
      for (const [, fields] of text.matchAll(/\b(?:attribute|uniform|varying|in|out)\s+(?:(?:lowp|mediump|highp)\s+)?\w+\s+([^;{}]+)/g)) {
        for (const name of fields.match(word) ?? []) keep.add(name)
      }
      ranges.push([node.start, node.end, text])
    })
    if (ranges.length) pieces.set(path, ranges)
  }
  const fixed = new Set('main position normal color tangent cameraPosition modelViewMatrix modelMatrix viewMatrix projectionMatrix normalMatrix length distance normalize cross reflect floor round fract smoothstep clamp texture inverse transpose discard'.split(' '))
  let i = 0
  for (const [name] of [...declared].sort((a,b) => b[1] - a[1])) {
    if (keep.has(name) || fixed.has(name) || /^[uvai][A-Z]/.test(name)) continue
    let code
    do code = 'q' + (i++).toString(36); while (used.has(code))
    symbols.set(name, code)
  }
  for (const [path, entries] of pieces) {
    const edits = entries.map(([start, end, text]) => [start, end, text.replace(word, k => symbols.get(k) ?? k)])
    files.set(path, apply(files.get(path), edits))
  }
}

// 共有する質感は、制作時の式の代わりに、語と演算子の番号列を配る。
// 頻出語は1文字、残りは2文字。48～126 の範囲なら、後段で削る // を含まない。
function readParts(dictionary, stream, limit) {
  const words = dictionary.split('\x1f')
  const parts = stream.split(' ').map(row => {
    const text = []
    for (let i = 0; i < row.length; i++) {
      const a = row.charCodeAt(i) - 48
      const id = a < limit ? a : limit + (a - limit) * 79 + row.charCodeAt(++i) - 48
      text.push(words[id])
    }
    return text.join('')
  })
  return (ids, ...values) => {
    if (!values.length) return parts[ids]
    let text = parts[ids[0]]
    for (let j = 0; j < values.length; j++) text += String(values[j]) + parts[ids[j + 1]]
    return text
  }
}

function materialPrograms() {
  const ids = new Map(), rows = [], count = new Map()
  function part(text) {
    if (ids.has(text)) return ids.get(text)
    const row = text.match(/[A-Za-z_]\w*|./gs) ?? []
    for (const word of row) count.set(word, 1 + (count.get(word) ?? 0))
    ids.set(text, rows.length)
    return rows.push(row) - 1
  }
  function call(parts, args) {
    if (!args.length) return 'readMaterial(' + part(parts[0]) + ')'
    return 'readMaterial(' + [JSON.stringify(parts.map(part)), ...args].join(',') + ')'
  }
  function reader() {
    const terms = [...count.keys()].sort((a, b) => count.get(b) - count.get(a))
    const limit = 79 - Math.ceil(terms.length / 79)
    assert(limit >= 0 && !terms.includes('\x1f'))
    const char = x => String.fromCharCode(x + 48)
    const codes = new Map(terms.map((word, i) => [word, i < limit ? char(i) :
      char(limit + Math.floor((i - limit) / 79)) + char((i - limit) % 79)]))
    const stream = rows.map(row => row.map(word => codes.get(word)).join('')).join(' ')
    const values = [terms.join('\x1f'), stream, limit]
    const read = readParts(...values)
    for (const [text, id] of ids) assert.equal(read(id), text)
    // 初期化時に一度だけ開く。別のリクエストやフレームごとの展開は発生しない。
    return 'const readMaterial = readParts(' + values.map(x => JSON.stringify(x)).join(',') + ')'
  }
  return { call, reader }
}

export function packRendering(root, symbols = new Map()) {
  const detail = resolve(root, 'src/detail')
  const target = resolve(detail, 'shade.js')
  const light = new Set(), files = new Map()
  // 軽い3Dの経路へ、作り込んだ3Dの辞書を読み込ませない。
  function follow(path) {
    if (light.has(path) || !path.startsWith(root + sep) || !path.endsWith('.js')) return
    light.add(path)
    for (const node of syntax(readFileSync(path, 'utf8')).body) {
      if (node.source?.value?.startsWith('.')) follow(resolve(dirname(path), node.source.value))
    }
  }
  for (const dir of ['src/detail', 'stadiums']) {
    const folder = resolve(root, dir)
    for (const file of readdirSync(folder, { recursive: true }).sort()) {
      if (!file.endsWith('.js') || /(^|\/)preview\.js$/.test(file)) continue
      const path = resolve(folder, file)
      if (/\/(light|index)\.js$/.test(file)) follow(path)
      files.set(path, prepare(readFileSync(path, 'utf8')))
    }
  }
  shortenShaders(files, symbols)
  assert(files.has(target) && !light.has(target))
  const shared = materialPrograms()
  for (const [path, source] of files) {
    if (light.has(path) || !shader.test(source)) continue
    // 共通の表と各会場の表を分けて、ほかの会場の式を読み込ませない。
    const local = !path.startsWith(detail + sep)
    const materials = local ? materialPrograms() : shared
    // GLSL の式を条件によって差し替える場所には、さらに式が入っている。
    // 内側を組み立ててから外側の呼び出しへ渡す。JS の式の順番は変えない。
    function compile(tree) {
      const edits = []
      visit(tree, (node, parent) => {
        if (node.type !== 'TemplateLiteral' && !(node.type === 'Literal' && typeof node.value === 'string')) return
        if (parent?.type === 'TaggedTemplateExpression' || parent?.type === 'ImportDeclaration' || parent?.key === node) return false
        const parts = node.quasis?.map(q => q.value.cooked) ?? [node.value]
        if (parts.some(s => s == null || /https?:/.test(s)) || !parts.some(s => shader.test(s))) return
        const clean = parts.map(s => s.replace(/\/\/[^\n]*/g, ''))
        const args = (node.expressions ?? []).map(expr => '(' + compile(expr) + ')')
        edits.push([node.start - tree.start, node.end - tree.start, materials.call(clean, args)])
        return false
      })
      return apply(source.slice(tree.start, tree.end), edits)
    }
    const code = compile(syntax(source))
    if (code === source) continue

    const link = relative(dirname(path), target).split(sep).join('/')
    const from = ' from ' + JSON.stringify(link.startsWith('.') ? link : './' + link) + '\n'
    const prelude = path === target ? '' : local
      ? 'import {readParts}' + from + materials.reader() + '\n'
      : 'import {readMaterial}' + from
    const result = prelude + code
    assert(!/\bsmoothstep\s*\(/.test(result), path + ' の描画式が変換されていない')
    files.set(path, result)
  }
  files.set(target, 'export ' + readParts.toString() + '\nexport ' + shared.reader() + '\n' + files.get(target))
  return files
}


// 別サイトへ配布フォルダを丸ごとコピーしても、座席ビューをそのまま起動しない。
// 実行先の確認は転載の抑止に限る。秘密を持たせず、閲覧履歴や席番号も送らない。
export function viewerOrigin(origin, aliases = []) {
  if (!origin) return "true"
  const origins = [new URL(origin).origin, ...aliases]
  return `${JSON.stringify(origins)}.includes(location.origin) ||
    (location.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))`
}

export function bindViewer(source, origin, aliases) {
  if (!origin) return source
  const url = new URL(origin)
  const body = syntax(source).body
  assert(!body.some(node => node.type.startsWith('Export')))
  const imports = body.filter(node => node.type === 'ImportDeclaration')
  const last = imports.at(-1).end
  assert(body.slice(0, imports.length).every(node => node.type === 'ImportDeclaration'))
  return source.slice(0, last) + `
if (${viewerOrigin(origin, aliases)}) {
  ${source.slice(last)}
} else {
  const link = document.createElement('a')
  link.href = ${JSON.stringify(url.origin)} + location.pathname
  link.textContent = '「この席、どう見える？」の公開サイトで見る'
  link.rel = 'noreferrer'
  document.body.replaceChildren(link)
}`
}

// 公開する人物モデルには数値の索引と符号列だけを許す。メッシュの全ストリームが
// ファイル末尾と一致することも確認し、索引の外に別のファイルを持たせない。
export function checkModelData(buffer) {
  const bytes = inflateRawSync(buffer, { info: true, maxOutputLength: 8 * 1024 * 1024 })
  assert.equal(bytes.engine.bytesWritten, buffer.length, '圧縮データの後ろに余分な内容がある')
  const raw = bytes.buffer
  const end = 4 + raw.readUInt32LE()
  const header = raw.subarray(4, end).toString()
  assert(!/["{}]/.test(header), '人物データに制作時のラベルが残っている')
  const [version, sizes, records] = JSON.parse(header)
  assert.equal(version, 1)
  assert(sizes.length === 18 && sizes.every(n => Number.isSafeInteger(n) && n >= 0))
  assert.equal(end + sizes.reduce((a, b) => a + b, 0), raw.length)
  assert.equal(records.filter(([group]) => group === 0).length, 17)
  assert.equal(records.filter(([group]) => group === 1).length, 4)
}

export function checkResources(files, js) {
  assert(!files.some(file => /(^|\/)(src|scripts|tools|private|\.git|node_modules)\/|\.(map|blend|py|mjs|obj|glb|gltf|ts)$/i.test(file)), '公開対象外の素材がある')
  if (js === undefined) return
  // 会場の寸法表やピッチの GLSL が未変換のまま入ったら公開を止める。
  assert(!/\b(?:ring_end_centre|ring_side_centre|roof_frame_drop|roof_edge_height_corner|fieldShade|flagShade|closeGrass|grainSize|patchUV)\b/.test(js), files[0] + ' に会場または芝の制作時の識別子が残っている')
  const productionName = [...names.keys()].find(name => name.includes('-') && js.includes(name))
  assert(!productionName, files[0] + ' に制作時の人物名 ' + productionName + ' が残っている')
  assert(!/sourceMappingURL|sourcesContent|\/Users\/|\/private\/|\/tools\/figures\/|\/\.git\//.test(js), files[0] + ' に制作元の情報がある')
}

// 3D のプログラムへの直アクセスと、別サイトからの読み込みをトップへ返す。
// Fetch Metadata を送らないブラウザーも使えるようにする。ヘッダーは認証には使えない。
// 画像、HTML、解析、人物、ライセンス、3D を使わない入口には手を加えない。
export function viewerRoutes(outputs) {
  const names = Object.entries(outputs)
    .filter(([, output]) => Object.keys(output.inputs).some(path => /^(?:stadiums\/[^/]+\/|src\/detail\/|src\/scene\.js$)/.test(path)))
    .map(([path]) => {
      const match = /^files\/([A-Z0-9]{8})\.js$/.exec(path)
      assert(match, path)
      return match[1]
    }).sort()
  assert(names.length > 0)
  const source = '/files/(' + names.join('|') + ')\\.js'
  const rules = [
    { has: [{ type: 'header', key: 'sec-fetch-site', value: 'cross-site|same-site|none' }] },
    { missing: [
      { type: 'header', key: 'sec-fetch-site' },
      { type: 'header', key: 'sec-fetch-dest', value: 'script' },
      { type: 'header', key: 'referer' },
      { type: 'header', key: 'origin' },
      { type: 'header', key: 'user-agent', value: 'Mozilla/5\\.0 .*' }
    ] }
  ]
  return {
    redirects: rules.map(test => ({ source, ...test, destination: '/', permanent: false })),
    headers: [
      { source, headers: [{ key: 'Vary', value: 'Sec-Fetch-Site' }] },
      ...rules.map(test => ({ source, ...test, headers: [{ key: 'Cache-Control', value: 'private, no-store' }] }))
    ]
  }
}
