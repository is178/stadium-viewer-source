// 画面を開かずにできる検査を、全部同時に動かす（npm run check）。1つでも落ちたら、全体も落ちる。スタジアムごとの検査は、tools/<id>/ の check*.mjs を全部拾う。
import { spawn } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { stadiums } from '../web/stadiums/index.js'

const root = fileURLToPath(new URL('../', import.meta.url)), ids = Object.keys(stadiums), own = ids.flatMap(id => readdirSync(`${root}tools/${id}`).filter(name => /^check.*\.mjs$/.test(name)).map(name => `tools/${id}/${name}`))
const jobs = ['scripts/check-bare.mjs', 'scripts/check-mesh.mjs', 'scripts/check-rendering.mjs', 'scripts/check-detail-views.mjs', 'scripts/check-occlusion.mjs', 'scripts/check-surface.mjs', 'scripts/check-players.mjs', 'tools/figures/check-seating.mjs', 'tools/figures/check-crowd.mjs', 'tools/figures/check-labels.mjs', 'tools/figures/check-press.mjs', 'scripts/check-stadium.mjs', ...ids.flatMap(id => [`scripts/check-view.mjs ${id}`, `scripts/check-sky.mjs ${id}`]), ...own, 'tools/shared/check-crowd.mjs', 'scripts/vendor-three.mjs --check']
const failed = (await Promise.all(jobs.map(job => new Promise(done => {
  const run = spawn(process.execPath, job.split(' '), { cwd: root }); let text = ''
  for (const from of [run.stdout, run.stderr]) from.setEncoding('utf8').on('data', part => { text += part })
  run.on('close', (code, signal) => { const ok = code === 0; console.log(`--- ${job}${ok ? '' : ` が落ちた（${signal ?? code}）`}\n${text.trimEnd()}`); done(!ok && job) })   // 途中で止められると、code は null になる
})))).filter(Boolean)
console.log(failed.length ? '落ちた検査: ' + failed.join('、') : `${jobs.length} 本の検査が、全部通った`)
process.exit(failed.length ? 1 : 0)
