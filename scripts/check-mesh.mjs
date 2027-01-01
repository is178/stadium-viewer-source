// 細かい部品（*-fine.js）の形に、数字でない点（NaN・無限大）と、会場から遠く離れた点が無いかを数える。1点でもあると、サイトの3Dの描画がそっくり止まる。大まかな面は scripts/check-view.mjs が見る。
//   node scripts/check-mesh.mjs [会場の名前]    書かなければ、pieces.js のある会場を全部調べる
import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const FAR = 1e4, folder = fileURLToPath(new URL('../web/stadiums/', import.meta.url)), only = process.argv[2]
// 丸い棒（pipes）は、端の点（at）と、軸の向き・長さ（axis）を別の配列に持つ。
const lists = m => m.pos ? [m.pos] : [m.at, m.axis]
const broken = meshes => meshes.flatMap(lists).reduce((sum, values) => values.reduce((n, v) => n + !(Math.abs(v) < FAR), sum), 0)
if (broken([{ pos: [1, NaN, Infinity] }, { at: [2e4, -3], axis: [undefined] }]) !== 4) throw Error('数え方が違う')

const ids = readdirSync(folder).filter(id => existsSync(`${folder}${id}/pieces.js`) && (!only || id === only)), faults = []
if (only && !ids.length) throw Error(`${only} の pieces.js が無い`)
const total = {}
for (const id of ids) {
  const own = await import(pathToFileURL(`${folder}${id}/pieces.js`)), { buildPieces } = own.pieces ?? own, blame = []
  const { made, ...meshes } = buildPieces.call(own.pieces)
  const all = Object.values(meshes), bad = broken(all)
  total[id] = all.flatMap(lists).reduce((n, { length }) => n + length, 0)
  if (!total[id]) faults.push(`${id}：座標を1つも数えられない`)
  // 壊れていたときだけ作り直し、どの部品で増えたかを名前で出す（毎回数え直すので遅い）。
  let before = 0
  if (bad) buildPieces.call(own.pieces, (name, some) => { const now = broken(Object.values(some)); if (now > before) blame.push(name); before = now })
  if (bad) faults.push(`${id}：${bad} 個 ${blame.join('、')}`)
}
console.log(faults.length ? 'FAIL 細かい部品に、数字でない座標か、遠すぎる座標がある\n  ' + faults.join('\n  ') : `PASS 細かい部品の座標は、全部数字。${Object.entries(total).map(([id, n]) => `${id} ${n}`).join('、')}`)
process.exit(faults.length ? 1 : 0)
