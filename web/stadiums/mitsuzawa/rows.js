// 作り込んだ3Dの、列ごとに繰り返す床と蹴込み、縦の通路の段。描き方は paint.js、椅子は chairs.js。
// 席の並びは geometry.js、床と蹴込みの範囲は shape.js の段（step）から取るので、軽い3Dと同じ場所に乗る。
import { blocks, d, data, faceOf, faces, letter, locate, pitchOf, place, rowS, rowZ, slots, tierOf, tiers } from './geometry.js'
import { rowCell, wideCell } from './fittings.js'

export const flat = ({ x, y, z }) => [x, y, z]
// 昼の日の来る向き（shade.js の day の、上から見た向き）。
const SUNNY = [-0.64, 0.77]
// このスタジアムだけの面の種類。数の意味は paint.js にある。
export const OWN = { tread: 50, riser: 51, slab: 52, pipe: 53, tube: 54, panel: 55, sign: 56, booth: 57, pane: 58, mouth: 59, coat: 60, block: 61, cap: 62 }

// 列の床の奥の端（椅子の中心から）。次の列の蹴込みが、ここに立つ。
export const rear = d.row_depth - d.tread_front

// 椅子のかたまり。1つの列を、縦の通路や出入口の切れ目と、32 席ごとに分ける。line は通し番号、left と right は座って左右の端（u）。
export const benches = []
for (const block of blocks) for (let row = block.rows[0]; row <= block.rows[1]; row++) {
  const f = faceOf(block), t = tierOf(block), pitch = pitchOf(block, row); let last = null
  for (const seat of slots(block, row)) if (!seat.cut) {
    if (!last || last.list.length === 32 || last.list.at(-1).u - seat.u > pitch * 1.1) benches.push(last = { block, row, f, t, pitch, s: rowS(t, row), z: rowZ(t, row) + f.lift, line: benches.length, list: [] })
    last.list.push(seat)
  }
}
const lines = new Map(), key = (f, t, row) => `${f.x},${f.y},${f.out[0]},${t.setback},${row}`
for (const run of benches) { run.left = run.list[0].u + run.pitch / 2; run.right = run.list.at(-1).u - run.pitch / 2; const k = key(run.f, run.t, run.row); lines.get(k)?.push(run) ?? lines.set(k, [run]) }
for (const list of lines.values()) list.sort((a, b) => a.right - b.right)

// 列の床か蹴込みの1枚を、椅子のかたまりごとに分けて足す。横の数は、かたまりの左の端から数えた席の数。通路は、近いほうのかたまりの続きとして描く。
// 縦の数は、床では椅子の中心から外へ何 m か、蹴込みでは手前の床からの高さ。line の小数に、かたまりの席の数を入れておく。
// 色は、colour がコンクリート、tag が段の前の面の札、plate がメインの段の上の札と、塗った通路の段の札、coat が塗ってある通路。
export function terrace(mesh, { p, step: { f, t, row, low } }, { colour, tag, plate, coat }) {
  const riser = low !== undefined, runs = lines.get(key(f, t, riser ? row - 1 : row)) ?? [], [a, b, c, e] = p.map(q => ({ ...locate(f, q), z: q.z }))
  const inside = runs.filter(r => r.left > Math.min(a.u, e.u) && r.right < Math.max(b.u, c.u)), y = q => riser ? q.z - low : q.s - rowS(t, row)
  if (!inside.length) { mesh.lineNow = 0; mesh.quad(...p.map(flat), colour, riser ? OWN.riser : OWN.tread, [a, b, c, e].flatMap(q => [-50, y(q)])); return }
  inside.forEach((run, i) => {
    const [prev, next] = [inside[i - 1], inside[i + 1]], cut = [prev && (prev.left + run.right) / 2, next && (run.left + next.right) / 2]
    const ends = [{ ...a, u: cut[0] ?? a.u }, { ...b, u: cut[1] ?? b.u }, { ...c, u: cut[1] ?? c.u }, { ...e, u: cut[0] ?? e.u }]
    mesh.lineNow = run.line + run.list.length / 64
    mesh.quad(...ends.map(q => flat(place(f, q.u, q.s, q.z))), colour, riser ? OWN.riser : OWN.tread, ends.flatMap(q => [(run.left - q.u) / run.pitch, y(q)]))
    if (riser || row === t.last) return
    // 縦の通路の段。床の奥の半分に置いてある。
    if (next && next.right - run.left > 0.3) stair(run.left, next.right, run, next)
    if (!next && b.u - run.left > 0.6) stair(run.left, Math.min(b.u, run.left + 0.95), run)
    if (!prev && run.right - a.u > 0.6) stair(Math.max(a.u, run.right - 0.95), run.right, null, run)
  })
  // right と left は、座って右と左のどなりの、椅子のかたまり。
  function stair(u0, u1, right, left) {
    const [s0, s1] = [rowS(t, row) + rear - d.row_depth / 2, rowS(t, row) + rear], z = a.z, top = z + d.step_height, q = (u, s, h) => flat(place(f, u, s, h)), [l, r] = [u0 + 0.03, u1 - 0.03]
    const coated = f === faces.back && t === tiers.bowl2 && l < data.layout.coated.u[1] && r > data.layout.coated.u[0], face = (...list) => mesh.quad(...list, coated ? coat : colour, coated ? OWN.coat : OWN.slab, [0, 0, r - l, 0, r - l, 1, 0, 1]), beside = right && left && [right.list[0].n, left.list.at(-1).n]
    mesh.lineNow = 0
    if (coated) { const [front, end] = [rowS(t, row) - d.tread_front, s1 - 0.004]; face(q(l, front, z + 0.004), q(r, front, z + 0.004), q(r, s0, z + 0.004), q(l, s0, z + 0.004)); face(q(l, end, top), q(r, end, top), q(r, end, z + t.riser), q(l, end, z + t.riser)) }
    if (coated) { face(q(l, s0, z), q(r, s0, z), q(r, s0, top), q(l, s0, top)); face(q(l, s0, top), q(r, s0, top), q(r, s1, top), q(l, s1, top)); for (const u of [l, r]) face(q(u, s0, z), q(u, s1, z), q(u, s1, top), q(u, s0, top)) }
    else {
      // となりの椅子の影が落ちる。影を落とすのは、日の来る側（SUNNY）のかたまりだけ。横の数は、かたまりの左の端から数えた席の数、縦は床からの高さか、椅子の中心から外へ何 m か。line の整数は、1 が上の面、2 が前の面、3 と 4 が、かたまりの左と右の端に向いた横の面。小数は椅子の数。
      const sun = -f.out[1] * SUNNY[0] + f.out[0] * SUNNY[1] > 0 ? left : right, n = sun?.list.length ?? 0, along = u => sun ? (sun.left - u) / sun.pitch : -50, y = [s0 - rowS(t, row), s1 - rowS(t, row)], put = (code, corners, uv) => { mesh.lineNow = code + n / 64; mesh.quad(...corners, colour, OWN.block, uv) }
      put(1, [q(l, s0, top), q(r, s0, top), q(r, s1, top), q(l, s1, top)], [along(l), y[0], along(r), y[0], along(r), y[1], along(l), y[1]])
      put(2, [q(l, s0, z), q(r, s0, z), q(r, s0, top), q(l, s0, top)], [along(l), 0, along(r), 0, along(r), top - z, along(l), top - z])
      for (const [u, code] of [[l, 3], [r, 4]]) put((u === l ? right : left) === sun ? code : 5, [q(u, s0, z), q(u, s1, z), q(u, s1, top), q(u, s0, top)], [y[0], 0, y[1], 0, y[1], top - z, y[0], top - z])
      mesh.lineNow = 0
    }
    // その列の字。下から上がる人に見える前の面の、メインでは左、ほかでは右に寄っている。5列か6列ごとに、両どなりの席の番号も並ぶ幅の広い札になる。
    const main = f === faces.main, wide = beside && (!main ? 'KQ' : t === tiers.main1 ? 'FL' : 'DJ').includes(letter(row)), mid = l + (r - l) * (wide ? 0.5 : main ? 0.4 : 0.72), h = 0.125, w = wide ? h * 4 : h, y = (z + top) / 2, at = (i, j) => q(mid + i * w / 2, s0 - 0.006, y + j * h / 2)
    mesh.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), coated ? plate : tag, OWN.sign, wide ? wideCell(`${beside[0]} ← ${letter(row)} → ${beside[1]}`) : rowCell(row))
    // メインの前段では、段の上の、前の左の角（座った人から見て）にも、黒い札がある。
    if (t === tiers.main1) { const on = (i, j) => q(r - 0.02 - 0.11 * i, s0 + 0.01 + 0.1 * j, top + 0.003); mesh.quad(on(0, 1), on(1, 1), on(1, 0), on(0, 0), plate, OWN.sign, rowCell(row)) }
  }
}
