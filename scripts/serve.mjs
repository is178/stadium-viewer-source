// 確かめるときだけ使う、手元の小さな配信。dir の中のファイルを返す。pages は、アドレスごとに直接返す文字列。公開版（dist）では、vercel.json に書いた守りと、端末に残す長さの設定も、公開先と同じように付ける。
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { extname, resolve, sep } from 'node:path'

const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.mp4': 'video/mp4' }
// 配布時の3D用の条件だけ再現する。カード用の外部転送は行わない。
export const matches = (path, request) => ({ source, has = [], missing = [] }) => {
  const test = ({ key, value }) => key in request && (!value || new RegExp('^(?:' + value + ')$').test(request[key]))
  return new RegExp('^' + source + '$').test(path) && has.every(test) && !missing.some(test)
}

// seen は、届いた要求を1つずつ受け取る。port は、書かなければ空いている番号。
export async function serve(dir, pages = {}, seen = () => {}, port = 0) {
  const base = resolve(dir), { headers: rules = [], redirects = [] } = await readFile(resolve(base, 'vercel.json'), 'utf8').then(JSON.parse, () => ({}))
  const viewer = redirects.filter(rule => rule.destination === '/' && (rule.has || rule.missing))

  const server = createServer(async (req, res) => {
    seen(req)
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      if (path in pages) { res.writeHead(200, { 'Content-Type': mime['.html'] }); return res.end(pages[path]) }
      // 公開先が配る、アクセス解析の部品。手元には無いので、空で返す。
      if (path === '/_vercel/insights/script.js') { res.writeHead(200, { 'Content-Type': mime['.js'] }); return res.end() }
      const match = matches(path, req.headers)
      const more = Object.fromEntries(rules.filter(match).flatMap(({ headers }) => headers.map(({ key, value }) => [key, value])))
      if (viewer.some(match)) { res.writeHead(307, { ...more, Location: '/' }); return res.end() }
      if (path.endsWith('/')) path += 'index.html'
      const file = resolve(base, '.' + path)
      if (!file.startsWith(base + sep) || path.startsWith('/.work/')) throw Error('outside')
      const body = await readFile(file), part = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '')
      // 動画は、一部ずつ読まれる。Safari は、これに答えないと再生しない。
      if (part) { const from = +part[1], to = Math.min(part[2] ? +part[2] : Infinity, body.length - 1); res.writeHead(206, { ...more, 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${from}-${to}/${body.length}` }); return res.end(body.subarray(from, to + 1)) }
      res.writeHead(200, { ...more, 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }); res.end(body)
    } catch { res.writeHead(404); res.end() }
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return { origin: 'http://127.0.0.1:' + server.address().port, close: () => server.close() }
}
