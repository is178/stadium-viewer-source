// 容量の検査（weigh.mjs）が、公開先へ送る量（圧縮後）で合否を決め、1枚ごとの上限はそのまま守るか。
//   node scripts/check-weigh.mjs
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { chmod, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { weigh } from './weigh.mjs'

const work = await mkdtemp(join(tmpdir(), 'weigh-')), KB = 1024
// 会場は2つ、ブロックは20ずつ。絵と動画は縮まない。ページは半分だけ縮む。日ざしの表は縮む。west で、西の会場だけ重さ（KB）を変える。
async function site(name, { apart = true, films = [100, 100], ...west } = {}) {
  const dir = join(work, name), shares = apart ? dir + '-og' : dir, put = async (at, file, data) => { await mkdir(dirname(join(at, file)), { recursive: true }); await writeFile(join(at, file), data) }
  for (const id of ['east', 'west']) {
    const size = { still: 20, og: 25, html: 10, sky: 50, ...id === 'west' ? west : {} }
    for (let n = 0; n < 20; n++) {
      await put(dir, `still/${id}/b${n}.webp`, randomBytes(size.still * KB)); await put(shares, `og/${id}/b${n}.jpg`, randomBytes(size.og * KB))
      await put(dir, `${id}/b${n}/index.html`, Buffer.concat([randomBytes(size.html * KB / 2), Buffer.alloc(size.html * KB / 2, 'a')]))
    }
    await put(dir, `sky/${id}.json`, '1'.repeat(size.sky * KB))
  }
  for (const [n, film] of ['wide', 'tall'].entries()) await put(dir, `top/hero-${film}.mp4`, randomBytes(films[n] * KB))
  await put(shares, 'vercel.json', '{}'); await put(dir, 'index.html', 'top')
  return { dir, shares }
}
async function look({ dir, shares }, limit = 1e8) {
  const { log, table } = console, lines = []; console.log = line => lines.push(line); console.table = () => {}
  try { return { heavy: await weigh(dir, limit, shares), text: lines.join('\n') } } finally { Object.assign(console, { log, table }) }
}
const names = ({ heavy }) => heavy.map(text => text.split('の送る量')[0])

try {
  // 縮まない分は、サイトが 1,200 KB（見本の絵 800、ページ 200、動画 200）、シェアの絵が 1,000 KB。圧縮前のサイトは 1,500 KB。
  const plain = await site('plain'), own = 1200 * KB, cards = 1000 * KB, roomy = await look(plain, 1.4e6)
  assert.deepEqual(roomy.heavy, [], '圧縮後は収まるのに、圧縮前の量で止めた')
  assert.match(roomy.text, /サイトの送る量 1\.2 MB（上限 1\.4）。圧縮前は 1\.5 MB/); assert.match(roomy.text, /圧縮前だと 1\.4 MB を超える/)
  // 送る量は、縮まない分より大きく、その 3% 増しより小さい。
  assert.deepEqual(names(await look(plain, own * 1.03)), []); assert.deepEqual(names(await look(plain, own)), ['サイト'])
  assert.deepEqual(names(await look(plain, cards * 1.03)), ['サイト']); assert.deepEqual(names(await look(plain, cards)), ['サイト', 'シェアの絵'])
  // 1か所にまとめて送る形（SITE_URL なしのビルド）では、合わせて数える。
  const whole = await site('whole', { apart: false })
  assert.deepEqual(names(await look(whole, own + cards)), ['サイト']); assert.deepEqual(names(await look(whole, (own + cards) * 1.03)), [])
  // 会場を足したときの見積もり。動画の 200 KB は会場の数で割り、絵とページの 1,000 KB はブロックの数で割る。
  assert.match((await look(plain, 4e6)).text, /サイト.*\n  会場を足すと、1会場ごとに 0\.1 MB と、100ブロックごとに 2\.6 MB 増える。平均の会場（20ブロック）なら、あと 4 会場ほど/)

  // 1枚ごとの上限は、圧縮前で数える。上限に近い会場は、落とさずに名前を出す。
  const over = await site('over', { og: 49, still: 34, html: 18, sky: 241, films: [842, 622] })
  assert.deepEqual((await look(over)).heavy, ['west の og が 49 KB（上限 48）', 'west の still が 34 KB（上限 33）', 'west の html が 18 KB（上限 17）', 'west の sky が 241 KB（上限 240）', 'hero-wide.mp4 が1会場あたり 421 KB（上限 420）', 'hero-tall.mp4 が1会場あたり 311 KB（上限 310）'])
  const close = await look(await site('close', { html: 16 }))
  assert.deepEqual(close.heavy, []); assert.match(close.text, /上限の9割を超えた物: west の html が 16 KB（上限 17）$/m); assert.doesNotMatch(roomy.text, /9割/)

  // 絵が欠けた会場と、透けの情報が残った絵は落とす。まとめられないファイルがあれば、少なく数えずに止まる。
  await rm(join(plain.shares, 'og/west'), { recursive: true }); assert.deepEqual((await look(plain)).heavy, ['west の og が NaN KB（上限 48）'])
  const clear = Buffer.alloc(20 * KB); clear.write('VP8X', 12); clear[20] = 16; await writeFile(join(whole.dir, 'still/east/b0.webp'), clear)
  assert.match((await look(whole)).heavy.join(), /^見本の絵 1 枚に、要らない透けの情報が入っている/)
  await chmod(join(whole.dir, 'east/b0/index.html'), 0); await assert.rejects(look(whole), /送る量を数えられない/)
} finally { await rm(work, { recursive: true, force: true }) }
console.log('容量の検査は、送る量（圧縮後）で合否を決め、1枚ごとの上限は圧縮前で守る')
