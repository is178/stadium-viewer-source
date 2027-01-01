const hidden = new Set(['where', 'units', 'coords', 'representative_seats', 'photo_checked', 'measured_from', 'facility', 'called', 'parts'])
const labels = new Set([
  'names.official', 'names.shown', 'names.naming', 'names.short', 'names.also', 'name.value',
  'ticket_areas.items.name', 'ticket_areas.items.blocks', 'blocks.items.name', 'blocks.items.label', 'blocks.items.code',
  'openings.gates.name', 'openings.gates.sign', 'closed.name'
])
const section = /^(?:(?:[上下]層|プラチナ|北[前後]段|南)[\w-]+|[A-Z][上下]段|\d階[北南][A-Z]|(?:\w+ )?\dF[前後]?(?: long| short)?)$/
const numbers = value => typeof value === 'number' || value && typeof value === 'object' && Object.values(value).some(numbers)
const internalPath = /(?:\bprivate[\\/]|\bfile:[\\/]|\/Users\/|\/home\/|[a-z]:\\+Users\\+)/i

function annotation(key) {
  const words = key.replace(/([a-z])([A-Z])/g, '$1_$2')
  return /(?:^|[_-])(?:notes?|memos?|comments?|annotations?|sources?|references|research|evidence|basis|how|what|pm|seat_format)(?:$|[_-]|\d)/i.test(words)
    || /(?:^|[_-])reference(?:$|[_-])/i.test(key)
}

function publicString(path, text) {
  if (internalPath.test(text)) return false
  if (path === 'ticket_areas.link') {
    const url = URL.parse(text)
    return url?.protocol === 'https:' && !url.username && !url.password
  }
  if (path.startsWith('seats.')) return /^(?:[-\w]+|[-\d: /]+)$/.test(text)
  if (/[/\\]/.test(text)) return false
  if (labels.has(path) || /^stands\.(?:main|back|north|south|pitch|(?:main|back)_(?:north|south))$/.test(path) || /^tiers\.(?:\w+\.)?\d+$/.test(path)) return true
  if (path.startsWith('shell.')) {
    if (section.test(text)) return true
    if (path.endsWith('.letters.text')) return /^[A-Z ]+$/.test(text)
    if (/^[.#]+$/.test(text) || path.endsWith('.fill') && /^[a-z.]+$/.test(text)) return true
  }
  return path.includes('.') && /^(?:[-\w]*|#[a-f\d]{6})$/i.test(text)
}

export function bare(value, path = '') {
  if (Array.isArray(value)) return value.map(item => bare(item, path))
  if (typeof value === 'string' && !publicString(path, value)) throw Error(`${path} に公開用と確認できない文字列。制作メモは note に移す`)
  if (!value || typeof value !== 'object') return value
  const result = []
  for (const [key, item] of Object.entries(value)) {
    const field = path ? path + '.' + key : key
    if (key === 'from' && Array.isArray(item) && item.some(v => typeof v === 'string')) {
      if (item.some(v => typeof v !== 'string')) throw Error(`${field} に資料の参照と座標が混ざっている`)
      continue
    }
    if (hidden.has(key) || annotation(key)) {
      if (path.startsWith('shell') && (hidden.has(key) || numbers(item) && !/(?:^|_)pm$/.test(key))) throw Error(`${field} は公開版で外される名前。形の数値は別の名前にする`)
      continue
    }
    if (!/^[\w-]+$/.test(key) && !section.test(key)) throw Error('公開データの項目名に未確認の文字列がある')
    result.push([key, bare(item, field)])
  }
  return Object.fromEntries(result)
}

export function checkPublicText(file, text) {
  if (internalPath.test(text) || text.includes('sourceMappingURL')) throw Error(`${file} に作業用のパスが残っている`)
  for (const [, key, list] of text.matchAll(/[{,]\s*["']?([\w-]+)["']?\s*:\s*(\[\s*["'])?/g)) {
    if (file === 'vercel.json' && key === 'source') continue
    if (annotation(key) || key === 'from' && list) throw Error(`${file} に制作メモの欄 ${key} が残っている`)
  }
}
