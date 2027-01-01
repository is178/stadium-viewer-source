// スタジアムの外に見える物。森の帯、練習場の照明の塔、北西の低い建物、送電の鉄塔。
import { stadium } from './geometry.js'
import { mix, pen } from './shape.js'
import { beam } from './roof.js'

const { woods, lights, annex, pylons } = stadium.around, rad = Math.PI / 180, ground = -0.6
const wave = a => 0.55 * Math.sin(a * 31) + 0.35 * Math.sin(a * 73 + 2) + 0.3 * Math.sin(a * 151 + 1) + 0.25 * Math.sin(a * 317 + 4)

export function buildAround(add) {
  const draw = pen(add)
  for (const part of [forest, floodlights, building, wires]) part(draw)
}

// 森の帯。[始まりの向き, 終わりの向き, 距離, 上の端の高さ, でこぼこの大きさ]。上の端を、丸い梢の並びにする。
function forest({ quad }) {
  for (const [from, to, far, top, rough] of woods) {
    const n = Math.round((to - from) * rad * far / 6), at = (i, z) => { const a = mix(from, to, i / n) * rad; return { x: far * Math.cos(a), y: far * Math.sin(a), z: z ?? top + rough * wave(a) } }
    for (let i = 0; i < n; i++) quad('woods', at(i, ground), at(i + 1, ground), at(i + 1), at(i))
  }
}
function floodlights({ quad, box }) {
  const bar = (...p) => beam((name, ...q) => quad(name, ...q.map(([x, y, z]) => ({ x, y, z }))), 'lightPole', ...p)
  for (const { at: [x, y], wide, head: [low, high], top, turn } of lights) {
    const [ux, uy] = [Math.cos(turn * rad), Math.sin(turn * rad)], move = (a, b, z) => ({ x: x + ux * a - uy * b, y: y + uy * a + ux * b, z })
    bar([x, y, ground], [x, y, low], 0.45); bar([x, y, high], [x, y, top], 0.06)
    for (let i = 0; i < 6; i++) box('lightHead', [-0.25, 0.25], [-wide / 2, wide / 2], [mix(low, high, (i + 0.15) / 6), mix(low, high, (i + 0.75) / 6)], move)
    for (const b of [-0.35, 0, 0.35]) box('lightPole', [0.1, 0.25], [b * wide - 0.08, b * wide + 0.08], [low, high], move)
  }
}
function building({ box }) {
  const { from: [x0, y0], to: [x1, y1], depth, bands, tall, attic: [a0, a1, atticTop], bridge } = annex, long = Math.hypot(x1 - x0, y1 - y0), [ux, uy] = [(x1 - x0) / long, (y1 - y0) / long], move = (a, b, z) => ({ x: x0 + ux * a + uy * b, y: y0 + uy * a - ux * b, z })
  box('annexGlass', [0, long], [0.6, depth], [ground, bands.at(-1)], move); for (const z of bands) box('annexBand', [-0.8, long + 0.8], [-0.4, depth], [z - tall, z], move)
  box('annexGlass', [a0, a1], [3, depth - 3], [bands.at(-1), atticTop], move)
  box('annexBand', [long, long + bridge.long], [2, 7], [bridge.z - 0.9, bridge.z], move); for (let a = long + 7; a < long + bridge.long; a += 9) box('annexBand', [a, a + 0.7], [2.5, 3.2], [ground, bridge.z - 0.9], move)
}
function wires({ quad }) {
  const bar = (...p) => beam((name, ...q) => quad(name, ...q.map(([x, y, z]) => ({ x, y, z }))), 'pylon', ...p)
  for (const { at: [x, y], top, body: [foot, tip], arms, frame } of pylons) {
    const half = z => mix(foot, tip, z / top), post = (i, j, z) => [x + i * half(z), y + j * half(z), z], corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    if (!frame) for (let k = 0; k < 6; k++) bar([x, y, top * k / 6], [x, y, top * (k + 1) / 6], half(top * (k + 0.5) / 6))
    else for (let z = 0; z < top - 0.1; z += frame) for (const [i, j] of corners) { const up = Math.min(top, z + frame); bar(post(i, j, z), post(i, j, up), 0.16); bar(post(i, j, z), post(-j, i, up), 0.09); bar(post(-j, i, z), post(i, j, up), 0.09); bar(post(i, j, up), post(-j, i, up), 0.09) }
    for (const [z, long] of arms) for (const way of [-1, 1]) { bar([x, y, z], [x + way * long, y, z + 0.5], 0.16); if (frame) bar([x, y, z + 1.8], [x + way * long, y, z + 0.5], 0.1) }
  }
}
