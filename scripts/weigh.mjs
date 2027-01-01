// 公開版の重さを、会場ごとに量る。絵を軽くするときに質が落ちていないかは、書き出す側（cards.mjs と hero.mjs）が見る。ここは、要らない重さが混ざっていないかと、公開先へ1回で送れるかを見る。
//   node scripts/weigh.mjs [dist]   npm run build の最後にも動く。数え方が正しいかは scripts/check-weigh.mjs が見る
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile, readdir, stat } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { createGzip } from 'node:zlib'

// 1枚（sky は1会場、動画は1会場分）の上限（KB）。2026-12-26 の9会場でいちばん重い会場の、1割ほど上。超えたら、上限を上げる前に、何が重くしているかを見る。
const TOP = { og: 48, still: 33, html: 17, sky: 240, 'hero-wide.mp4': 420, 'hero-tall.mp4': 310 }
const files = async dir => { const all = await readdir(dir, { recursive: true, withFileTypes: true }).catch(() => []); return Promise.all(all.filter(entry => entry.isFile()).map(async entry => { const file = join(entry.parentPath, entry.name); return { file, size: (await stat(file)).size } })) }
const sum = list => list.reduce((total, { size }) => total + size, 0), mega = size => (size / 1e6).toFixed(1)
// 公開先へ送る量。公開の道具（vercel deploy --archive=tgz）と同じく、全部を tar で1つにして gzip で縮める。
async function packed(dir, list) {
  const tar = spawn('tar', ['--format', 'ustar', '-cf', '-', '-C', dir, '-T', '-'], { stdio: ['pipe', 'pipe', 'inherit'] }); let size = 0
  tar.stdin.end(list.map(({ file }) => relative(dir, file)).join('\n'))
  const [[code]] = await Promise.all([once(tar, 'close'), pipeline(tar.stdout, createGzip(), async parts => { for await (const part of parts) size += part.length })])
  if (code !== 0) throw Error(`${dir} を tar でまとめられず、送る量を数えられない（${code}）`)
  return size
}
// WebP の先頭に、透けの情報がある印があるか。
const clear = data => { const kind = data.toString('latin1', 12, 16); return kind === 'VP8X' ? !!(data[20] & 16) : kind === 'VP8L' && !!(data[24] & 16) }

// shares は、シェアの絵の置き場所。公開版では、別のプロジェクトに分ける（scripts/build-site.mjs）。
// limit は、1回に送る量（圧縮後）の上限。
// cardless は、公開先を決めないビルドで、シェアの絵が無くてもよいとき。
export async function weigh(dir, limit, shares = dir, cardless = false) {
  const own = await files(dir), apart = shares === dir ? [] : await files(shares), under = (name, list = own, at = dir) => list.filter(({ file }) => file.startsWith(join(at, name) + '/')), cards = name => apart.length ? under(name, apart, shares) : under(name)
  const ids = (await readdir(join(dir, 'still'))).sort(), heavy = [], near = [], table = {}
  for (const id of ids) {
    const row = {}, look = (key, size) => { row[key] = +(size / 1024).toFixed(1); if (!(row[key] <= TOP[key] * 0.9)) (row[key] <= TOP[key] ? near : heavy).push(`${id} の ${key} が ${row[key]} KB（上限 ${TOP[key]}）`) }
    for (const [key, list] of [['og', cards('og/' + id)], ['still', under('still/' + id)], ['html', under(id)]]) if (list.length || !(cardless && key === 'og')) look(key, sum(list) / list.length)
    look('sky', (await stat(join(dir, 'sky', id + '.json'))).size)
    table[id] = { ブロック: under('still/' + id).length, ...row, '合計 MB': +mega(sum([...cards('og/' + id), ...under('still/' + id), ...under(id)])) }
  }
  for (const name of ['hero-wide.mp4', 'hero-tall.mp4']) { const each = (await stat(join(dir, 'top', name))).size / 1024 / ids.length; if (each > TOP[name]) heavy.push(`${name} が1会場あたり ${each.toFixed(0)} KB（上限 ${TOP[name]}）`) }
  const glass = (await Promise.all(under('still').map(async ({ file }) => clear(await readFile(file)) && file))).filter(Boolean)
  if (glass.length) heavy.push(`見本の絵 ${glass.length} 枚に、要らない透けの情報が入っている: ${glass[0]}`)
  console.table(table)
  if (near.length) console.log('1つずつの上限の9割を超えた物: ' + near.join('、'))
  // 1回に送る物ごとに、送る量と、上限までの残りを出す。
  const blocks = ids.reduce((n, id) => n + table[id].ブロック, 0)
  for (const [name, list, at, grows] of [['サイト', own, dir, ['still', 'ページ', ...apart.length ? [] : ['og']]], ...apart.length ? [['シェアの絵', apart, shares, ['og']]] : []]) {
    const kindOf = file => { const [top, rest] = relative(at, file).split('/'); return ids.includes(top) ? 'ページ' : rest ? top : 'ほか' }
    const kinds = {}; for (const { file, size } of list) kinds[kindOf(file)] = (kinds[kindOf(file)] ?? 0) + size
    const raw = sum(list), sent = await packed(at, list), rest = await packed(at, list.filter(({ file }) => !grows.includes(kindOf(file))))
    const cap = Number.isFinite(limit) ? `上限 ${mega(limit)}` : '上限なし'
    console.log(`${name}の送る量 ${mega(sent)} MB（${cap}）。圧縮前は ${mega(raw)} MB（${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([kind, size]) => `${kind} ${mega(size)}`).join('、')}）`)
    if (Number.isFinite(limit)) console.log(`  会場を足すと、1会場ごとに ${mega(rest / ids.length)} MB と、100ブロックごとに ${mega((sent - rest) / blocks * 100)} MB 増える。平均の会場（${Math.round(blocks / ids.length)}ブロック）なら、あと ${Math.floor((limit - sent) / (sent / ids.length))} 会場ほど`)
    if (sent > limit) heavy.push(`${name}の送る量が ${mega(sent)} MB で、公開先へ1回に送れる ${mega(limit)} MB を超えた`)
    else if (raw > limit) console.log(`  圧縮前だと ${mega(limit)} MB を超える。公開先に大きさで断られたら、絵の置き場を分ける`)
  }
  return heavy
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = resolve(process.argv[2] ?? 'dist'), heavy = await weigh(dir, 100e6, (await stat(dir + '-og').catch(() => null)) ? dir + '-og' : dir)
  if (heavy.length) { console.error('重すぎる物がある: ' + heavy.join('、')); process.exitCode = 1 }
}
