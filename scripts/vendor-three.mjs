// three.js から、このサイトが使う部分だけを取り出して web/vendor/three.used.min.js を作る。
//   node scripts/vendor-three.mjs          作り直す（先に npm install。three と esbuild が要る）
//   node scripts/vendor-three.mjs --check  web/src と web/stadiums が使う名前が、全部入っているかを見る
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const web = fileURLToPath(new URL('../web/', import.meta.url)), out = join(web, 'vendor/three.used.min.js')
const sources = ['src', 'stadiums'].flatMap(dir => readdirSync(join(web, dir), { recursive: true }).filter(name => name.endsWith('.js')).map(name => join(web, dir, name)))
const used = [...new Set(sources.flatMap(file => [...readFileSync(file, 'utf8').matchAll(/\bTHREE\.(\w+)/g)].map(m => m[1])))].sort()

if (!process.argv.includes('--check')) {
  const { build } = await import('esbuild')
  await build({
    stdin: { contents: `export { ${used.join(', ')} } from 'three'`, resolveDir: fileURLToPath(new URL('.', import.meta.url)) },
    bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'inline', outfile: out
  })
}
const three = await import(out), missing = used.filter(name => !(name in three)), unused = Object.keys(three).filter(name => !used.includes(name))
if (missing.length) throw Error('web/vendor/three.used.min.js に無い部品: ' + missing.join(', ') + '。node scripts/vendor-three.mjs で作り直す')
console.log(`three.used.min.js: 使う${used.length}個の部品が全部ある` + (unused.length ? `（もう使っていない部品: ${unused.join(', ')}）` : ''))
