// 会場ごとの設計表はビルド時だけ使う。配信時は寸法に名前を添えた
// オブジェクトの列を、形の番号、数値、文字の3列に分ける。再生は初回の1回だけ。
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from 'acorn'

function walk(node, fn) {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) return node.forEach(n => walk(n, fn))
  if (!node.type) return
  fn(node)
  for (const n of Object.values(node)) walk(n, fn)
}

function nameAt(i) {
  const digits = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
  let name = ''
  do { name = digits[i % digits.length] + name; i = Math.floor(i / digits.length) - 1 } while (i >= 0)
  return '$' + name
}

// ブラウザーやライブラリとの境界、表から引く名前、動的に作る名前は維持する。
// 会場の値とその使い手を同じ辞書で変換する。辞書は出力しない。
export function stadiumFields(root, data) {
  const shared = new Set()
  const keys = new Map(), direct = new Set(), keep = new Set(), suffix = new Set(), prefix = new Set()
  function collect(value) {
    if (typeof value === 'string') { keep.add(value); return }
    if (value == null || typeof value !== 'object') return
    if (Array.isArray(value)) return value.forEach(collect)
    for (const [key, item] of Object.entries(value)) {
      if (/^[a-z]\w{3,}$/.test(key)) keys.set(key, 1 + (keys.get(key) ?? 0))
      collect(item)
    }
  }
  for (const venue of data.values()) collect(venue)
  for (const dir of ['src','stadiums','vendor']) {
    const folder = resolve(root, dir)
    for (const file of readdirSync(folder, { recursive: true }).sort()) {
      if (!file.endsWith('.js') || file.endsWith('/data.js') || file.endsWith('/preview.js')) continue
      // 画面側の処理や WebGL の変数と共有する名前は会場内だけの名前ではない。
      const external = dir !== 'stadiums'
      const source = readFileSync(resolve(folder, file), 'utf8')
      if (dir === 'src') for (const name of source.match(/\w+/g) ?? []) {
        if (keys.has(name)) shared.add(name)
      }
      for (const [, fields] of source.matchAll(/\b(?:uniform|attribute|varying)\s+(?:(?:highp|mediump|lowp)\s+)?\w+\s+([^;{}]+);/g)) {
        for (const term of fields.match(/\w+/g) ?? []) keep.add(term)
      }
      const tree = parse(source, { ecmaVersion: 'latest', sourceType: 'module' })
      const namespaces = new Set(tree.body.flatMap(n => n.type === 'ImportDeclaration' ? n.specifiers.filter(s => s.type === 'ImportNamespaceSpecifier').map(s => s.local.name) : []))
      walk(tree, n => {
        const key = n.type === 'Property' ? n.key : n.type === 'MemberExpression' ? n.property : null
        if (key && !n.computed && key.type === 'Identifier') (external || namespaces.has(n.object?.name) ? keep : direct).add(key.name)
        if (n.type === 'MemberExpression' && n.computed && n.property.type === 'BinaryExpression' && n.property.operator === '+') {
          const { left, right } = n.property
          if (typeof left.value === 'string') prefix.add(left.value)
          if (typeof right.value === 'string') suffix.add(right.value)
        }
        if (n.type === 'Literal' && typeof n.value === 'string') {
          keep.add(n.value)
          if (/^_[a-z0-9_]+$/.test(n.value)) suffix.add(n.value)
          if (/^[a-z0-9_]+_$/.test(n.value)) prefix.add(n.value)
        }
        // d[`${end}_x`] のように固定部分が短い寸法名も残す。
        if (n.type === 'MemberExpression' && n.computed && n.property.type === 'TemplateLiteral' &&
            (n.object.name === 'd' || n.object.property?.name === 'd')) {
          const parts = n.property.quasis
          const start = parts[0].value.cooked, end = parts.at(-1).value.cooked
          for (const key of keys.keys()) if (key.startsWith(start) && key.endsWith(end)) keep.add(key)
        }
        if (n.type === 'TemplateLiteral' && n.expressions.length) {
          const a = n.quasis[0].value.cooked, b = n.quasis.at(-1).value.cooked
          if (a && /^\w{3,}$/.test(a)) prefix.add(a)
          if (b && /^\w{3,}$/.test(b)) suffix.add(b)
        }
      })
    }
  }
  // DOM、Canvas、Three.js が受け取るオプション。通信・解析、URLのキーにも触れない。
  for (const key of 'name type lineWidth size count form method color visible value position style side opacity width height depth repeat offset transparent shadow camera matrix elements normal uv index length fill scale target time format image body src axis rotation data encoding buffer material layers frustumCulled'.split(' ')) keep.add(key)
  const aliases = new Map()
  let i = 0
  for (const [key] of [...keys].sort((a,b) => b[1] - a[1])) {
    if (!direct.has(key) || keep.has(key) || [...suffix].some(s => key.endsWith(s)) || [...prefix].some(s => key.startsWith(s))) continue
    let next
    do next = nameAt(i++); while (direct.has(next) || keep.has(next))
    aliases.set(key, next)
  }
  assert(aliases.size > 0)
  for (const key of ['colours', 'range', 'uFlood', 'value']) assert(!aliases.has(key), key)
  return { aliases, shared, options: { mangleProps: new RegExp('^(?:' + [...aliases.keys()].join('|') + ')$'), mangleCache: Object.fromEntries(aliases) } }
}

// 各会場で常に同じ寸法は参照する式に代入する。列名を組み立てる処理や
// 分割代入など、動的な参照が残る値だけは表に残してから符号化する。
export function bakeDimensions(files, path, data, shared) {
  const folder = path.slice(0, path.lastIndexOf('/') + 1)
  const keys = Object.keys(data.dims), needed = new Set(shared), bound = new Set()
  const mark = text => { for (const w of text.match(/\w+/g) ?? []) if (Object.hasOwn(data.dims,w)) needed.add(w) }
  for (const [file, source] of files) {
    if (!file.startsWith(folder) || file === path || file.endsWith('/preview.js')) continue
    const edits = []
    walk(parse(source, { ecmaVersion: 'latest', sourceType: 'module' }), node => {
      if (node.type !== 'MemberExpression') return
      const name = n => source.slice(n.start, n.end)
      const base = name(node.object)
      if (node.computed && (base === 'd' || base === 'model.d')) {
        const expr = node.property
        if (expr.type === 'TemplateLiteral') {
          const a = expr.quasis[0].value.cooked, b = expr.quasis.at(-1).value.cooked
          for (const k of keys) if (k.startsWith(a) && k.endsWith(b)) needed.add(k)
        } else if (expr.type === 'BinaryExpression' && expr.operator === '+') {
          for (const k of keys) if (k.startsWith(expr.left.value ?? '') && k.endsWith(expr.right.value ?? '')) needed.add(k)
        }
      }
      if (node.computed) return
      const key = base === 'd' || base === 'model.d' ? node.property.name
        : node.property.name === 'value' ? /^(?:stadium|data)\.dims\.(\w+)$/.exec(base)?.[1] : null
      if (!key?.includes('_') || !Object.hasOwn(data.dims, key)) return
      const { value } = data.dims[key]
      if (!Number.isFinite(value)) return
      bound.add(key)
      edits.push([node.start, node.end, '(' + JSON.stringify(value) + ')'])
    })
    let text = source
    for (const [a, b, value] of edits.reverse()) text = text.slice(0,a) + value + text.slice(b)
    mark(text)
    files.set(file, text)
  }
  const { dims, ...rest } = data
  mark(JSON.stringify(rest))
  return { ...rest, dims: Object.fromEntries(Object.entries(dims).filter(([k]) => !bound.has(k) || needed.has(k))) }
}


// 0 = 数値、1 = 文字列、2以降 = 項目の組、負 = 配列長のビット反転。
function unpack(columns, order, values, labels) {
  const fields = new TextDecoder().decode(Uint8Array.from(atob(columns), c => c.charCodeAt(0))).split('|').map(k => k ? k.split('.') : [])
  let i = 0, v = 0, s = 0
  function next() {
    const code = order[i++]
    if (code === 0) return values[v++]
    if (code === 1) return labels[s++]
    if (code < 0) {
      const row = []
      for (let j = 0; j < ~code; j++) row.push(next())
      return row
    }
    const obj = {}
    for (const key of fields[code - 2]) obj[key] = next()
    return obj
  }
  return next()
}

export function packStadium(venue, aliases, guard = '') {
  const shapes = new Map(), order = [], values = [], labels = []
  function emit(item) {
    if (item == null || typeof item !== 'object') {
      if (typeof item === 'string') { order.push(1); labels.push(item) }
      else { order.push(0); values.push(item) }
    } else if (Array.isArray(item)) {
      order.push(~item.length)
      for (const value of item) emit(value)
    } else {
      const keys = Object.keys(item).map(k => aliases.get(k) ?? k)
      assert(!keys.some(k => !k || /[.|]/.test(k) || k === '__proto__'))
      assert.equal(keys.length, new Set(keys).size)
      const shape = keys.join('.')
      if (!shapes.has(shape)) shapes.set(shape, shapes.size + 2)
      order.push(shapes.get(shape))
      for (const value of Object.values(item)) emit(value)
    }
  }
  emit(venue)
  const columns = Buffer.from([...shapes.keys()].join('|')).toString('base64')
  const undo = new Map([...aliases].map(([k,v]) => [v,k]))
  function check(item) {
    if (item == null || typeof item !== 'object') return item
    if (Array.isArray(item)) return item.map(check)
    return Object.fromEntries(Object.entries(item).map(([k,v]) => [undo.get(k) ?? k, check(v)]))
  }
  const packed = [columns, order, values, labels].map(x => JSON.stringify(x))
  assert.deepEqual(check(unpack(...packed.map(x => JSON.parse(x)))), JSON.parse(JSON.stringify(venue)))
  return guard + '\nexport default (' + unpack.toString() + ')(' + packed.join(',') + ')\n'
}
