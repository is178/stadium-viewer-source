// 3Dを描いて確かめる道具の、ブラウザの中での下ごしらえ。ページの <script type="module"> の頭に入れて使う。
//   web は描く版のフォルダ。直す前の写し（3つのスタジアムに分ける前の形も）を渡せば、同じ呼び方で前後を比べられる。
//   使えるようになる物：THREE、make()（描く関数 draw(canvas, eye, fov, aim, …) を作る）、eyeAt(ブロック, 列, t)（席の目の位置）
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { stadiums } from '../web/stadiums/index.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const now = (web, id) => `
const THREE = await import('/${web}/vendor/three.used.min.js'), { createScene } = await import('/${web}/src/scene.js')
const { default: stadium } = await import('/${web}/stadiums/${id}/index.js'), { createLight } = await stadium.light()
const make = () => createScene(stadium, createLight), eyeAt = (block, row, t = 0.5) => stadium.eye({ block, row, t })
`
const before = web => `
const THREE = await import('/${web}/vendor/three.used.min.js').catch(() => import('/${web}/vendor/three.module.min.js')), { createScene } = await import('/${web}/src/scene.js')
const g = await import('/${web}/src/geometry.js'), model = g.buildModel(g.stadium)
const make = () => { const draw = createScene(model); return Object.assign((canvas, eye, ...rest) => draw(canvas, { eye, targets: g.targetsFor(model, eye) }, ...rest), draw) }
const eyeAt = (block, row, t = 0.5) => g.seatEye(model, (g.nearestSeat ?? ((m, a) => a))(model, g.blockAddress(model, g.stadium.blocks.items.find(b => b.code === block), row - 1, t)))
`
export const stage = (web = 'web', id = Object.keys(stadiums)[0]) => existsSync(join(root, web, 'stadiums')) ? now(web, id) : before(web)
