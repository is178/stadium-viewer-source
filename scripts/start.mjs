// サイトを手元で開く。node scripts/start.mjs [--dist] [--port=8000]   --dist は、node scripts/build-site.mjs で作った物を開く
import { fileURLToPath } from 'node:url'
import { serve } from './serve.mjs'

const root = fileURLToPath(new URL('../', import.meta.url)), dist = process.argv.includes('--dist'), port = Number(process.argv.find(a => a.startsWith('--port='))?.slice(7) ?? 8000)
const { origin } = await serve(dist ? root + 'dist' : root, {}, () => {}, port)
console.log(`${origin}${dist ? '/' : '/web/'} を開く。止めるときは Ctrl+C`)
