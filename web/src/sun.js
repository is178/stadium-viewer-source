import { rowsOf } from './steps.js'

// ---- 太陽。日本の日付（'2027-03-06'）と時刻と、[緯度, 経度] から、真北から時計回りの方位と、見かけの高さ（度）。式は NOAA の Solar Calculator と同じ。
export function sunAt(date, minute, [lat, lon]) {
  const rad = Math.PI / 180, sin = a => Math.sin(a * rad), cos = a => Math.cos(a * rad), time = minute - 540   // 日本は、世界時より9時間早い
  const T = (Date.parse(date) / 864e5 + time / 1440 - 10957.5) / 36525   // 2000年1月1日の正午からの、世紀
  const L = 280.46646 + 36000.76983 * T, M = 357.52911 + 35999.05029 * T, e = 0.016708634 - 0.000042037 * T, node = 125.04 - 1934.136 * T
  const far = L + (1.914602 - 0.004817 * T) * sin(M) + 0.019993 * sin(2 * M) + 0.000289 * sin(3 * M) - 0.00569 - 0.00478 * sin(node), tilt = 23.439291 - 0.0130042 * T + 0.00256 * cos(node)
  const up = Math.asin(sin(tilt) * sin(far)) / rad, y = Math.tan(tilt / 2 * rad) ** 2
  const ahead = (y * sin(2 * L) - 2 * e * sin(M) + 4 * e * y * sin(M) * cos(2 * L) - y * y / 2 * sin(4 * L) - 1.25 * e * e * sin(2 * M)) * 4 / rad   // 均時差（分）
  const turn = (time + ahead) / 4 + lon - 180, high = Math.asin(sin(lat) * sin(up) + cos(lat) * cos(up) * cos(turn)) / rad
  return { azimuth: 180 + Math.atan2(sin(turn), cos(turn) * sin(lat) - Math.tan(up * rad) * cos(lat)) / rad, altitude: high + 0.017 / Math.tan((high + 10.3 / (high + 5.11)) * rad) }   // 空気で浮いて見える分を足す
}
// 日の入り。太陽の上の端が、地平線に隠れる時刻。
export function sunset(date, place) {
  let [day, night] = [720, 1200]
  while (night - day > 0.5) { const m = (day + night) / 2; if (sunAt(date, m, place).altitude > -0.25) day = m; else night = m }
  return Math.round(night)
}

// ---- 表。方位ごと、ブロックの中の位置（t）ごと、列ごとに、空が開いている高さの範囲（度）を持つ。範囲は、日本の太陽が通る高さ（bands）の中だけで、数は1度きざみ。
// 1つの方位と位置の全部の列を、1つの文字列にする。数は、同じ順番の前の数との差を1文字で書く。「-」は開いた所が無い列、「+」は範囲が1つ増えるごとの印。
const SIGNS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*,:;=?@[]^_{|}~'
export function pack(list, [low, high]) {
  const size = high - low + 1, last = []
  if (size > SIGNS.length) throw Error('範囲が広くて、1文字で書けない')
  return list.map(ranges => ranges.length ? '+'.repeat(ranges.length - 1) + ranges.flatMap(([a, b]) => [a - low, high - b]).map((v, i) => { const d = (v - (last[i] ?? 0) + size) % size; last[i] = v; return SIGNS[d] }).join('') : '-').join('')
}
function unpack(text, [low, high]) {
  const size = high - low + 1, last = [], out = []
  for (let k = 0; k < text.length;) {
    if (text[k] === '-') { out.push([]); k++; continue }
    let n = 1; while (text[k] === '+') { n++; k++ }
    const read = i => last[i] = (SIGNS.indexOf(text[k++]) + (last[i] ?? 0)) % size
    // 0 は、太陽の通る高さの端まで開いていること。
    out.push(Array.from({ length: n }, (_, i) => { const a = read(2 * i), b = read(2 * i + 1); return [a ? low + a : -99, b ? high - b : 199] }))
  }
  return out
}
// ブロックの中の、測る所。道具も、同じ所を測る。at は、日ざしを測る列（every 列ごと）。spots は、測る位置（およそ gap m ごと）。屋根は、全部の列で、倍の細かさの位置（under）で測る。
export function grid(stadium, block, { every, gap }) {
  const rows = rowsOf(stadium, block), n = Math.max(1, Math.round(Math.max(...rows.map(row => stadium.width(block, row))) / gap)), split = n => Array.from({ length: n + 1 }, (_, i) => i / n)
  return { rows, at: rows.map((_, i) => i).filter(i => i % every === 0 || i === rows.length - 1), spots: split(n), under: split(2 * n) }
}

// 座席図では一度に全列を塗る。光線が通らない範囲の梁はまとめて飛ばす。
function steelBoxes(surfaces) {
  const boxes = []
  function divide(list) {
    const box = { x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity, faces: list, next: 0 }
    boxes.push(box)
    for (const { x, y, z, ux, uy, uz, vx, vy, vz } of list) {
      box.x0 = Math.min(box.x0, x + Math.min(0, ux) + Math.min(0, vx))
      box.x1 = Math.max(box.x1, x + Math.max(0, ux) + Math.max(0, vx))
      box.y0 = Math.min(box.y0, y + Math.min(0, uy) + Math.min(0, vy))
      box.y1 = Math.max(box.y1, y + Math.max(0, uy) + Math.max(0, vy))
      box.z0 = Math.min(box.z0, z + Math.min(0, uz) + Math.min(0, vz))
      box.z1 = Math.max(box.z1, z + Math.max(0, uz) + Math.max(0, vz))
    }
    // 端の丸めで影を取り落とさないよう、箱だけ少し広げる。
    box.x0 -= 1e-8; box.x1 += 1e-8; box.y0 -= 1e-8; box.y1 += 1e-8; box.z0 -= 1e-8; box.z1 += 1e-8
    if (list.length > 12) {
      const middle = box.x1 - box.x0 > box.y1 - box.y0 ? p => 2 * p.x + p.ux + p.vx : p => 2 * p.y + p.uy + p.vy
      list.sort((a, b) => middle(a) - middle(b))
      const n = list.length >> 1
      box.faces = null
      divide(list.slice(0, n)); divide(list.slice(n))
    }
    box.next = boxes.length
  }
  if (surfaces.length) divide(surfaces)
  return boxes
}

// ガラス屋根の下の鉄骨。細い影は隣の席や時刻の間で消えるので、表で日なたになった所だけ、目から太陽へ線を引く。
// 平行四辺形の隅と、そこから延びる2辺を mm で持つ。古い表（steel.panels）では、両隣の点も絶対座標。
function frameShade(stadium, { angle, edges, panels }) {
  const surfaces = (edges ?? panels).map(row => {
    if (row.length !== 9 || !row.every(Number.isInteger)) throw Error('鉄骨の面の座標が不正')
    const [x, y, z, bx, by, bz, cx, cy, cz] = row.map((n, i) => (edges && i >= 3 ? n + row[i % 3] : n) / 1000)
    const ux = bx - x, uy = by - y, uz = bz - z, vx = cx - x, vy = cy - y, vz = cz - z
    return { x, y, z, ux, uy, uz, vx, vy, vz, nx: uy * vz - uz * vy, ny: uz * vx - ux * vz, nz: ux * vy - uy * vx }
  })
  const boxes = steelBoxes(surfaces)
  return (seat, azimuth, altitude) => {
    const { x, y, z } = stadium.eye(seat), a = (azimuth - angle) * Math.PI / 180, h = altitude * Math.PI / 180
    const dx = Math.cos(a) * Math.cos(h), dy = Math.sin(a) * Math.cos(h), dz = Math.sin(h)
    const ix = 1 / (dx || Number.EPSILON), iy = 1 / (dy || Number.EPSILON), iz = 1 / (dz || Number.EPSILON)
    for (let i = 0; i < boxes.length;) {
      const b = boxes[i++]
      const entry = Math.max(0, ((ix < 0 ? b.x1 : b.x0) - x) * ix, ((iy < 0 ? b.y1 : b.y0) - y) * iy, ((iz < 0 ? b.z1 : b.z0) - z) * iz)
      const exit = Math.min(((ix < 0 ? b.x0 : b.x1) - x) * ix, ((iy < 0 ? b.y0 : b.y1) - y) * iy, ((iz < 0 ? b.z0 : b.z1) - z) * iz)
      if (entry > exit) { i = b.next; continue }
      if (!b.faces) continue
      for (const p of b.faces) {
        const det = p.nx * dx + p.ny * dy + p.nz * dz
        if (Math.abs(det) < 1e-10) continue
        const rx = p.x - x, ry = p.y - y, rz = p.z - z
        if ((p.nx * rx + p.ny * ry + p.nz * rz) * det <= 0) continue
        const u = ry * dz - rz * dy, v = rz * dx - rx * dz, w = rx * dy - ry * dx
        const along = (u * p.vx + v * p.vy + w * p.vz) / det
        if (along < 0 || along > 1) continue
        const across = -(u * p.ux + v * p.uy + w * p.uz) / det
        if (across >= 0 && across <= 1) return true
      }
    }
    return false
  }
}

// 読んだ JSON を、引ける形にする。スタジアムの形と合わない表は、使わない。
export function openTable(stadium, { every, gap, from, step, bands, blocks, steel, frame = steel }) {
  const own = Object.fromEntries(stadium.blocks.map(({ code }) => {
    const where = grid(stadium, code, { every, gap }), { rows, spots, under } = where, { sky, roof } = blocks[code] ?? {}, columns = sky?.split(' ') ?? [], known = []
    if (columns.length !== bands.length * spots.length || roof.length !== rows.length * under.length) throw Error(`日ざしの表が、${code} の列と合わない`)
    return [code, { ...where, roof, column: k => known[k] ??= unpack(columns[k], bands[Math.floor(k / spots.length)]) }]
  }))
  return { from, step, turns: bands.length, own, seatT: stadium.seatT, shaded: frame && frameShade(stadium, frame) }
}

// 端までの角度（度）。空が開いている所では正。遠い端は、数えすぎないように LIMIT で止める（3Dと比べて、いちばん合う値）。
const LIMIT = 4
const inside = (ranges, high) => ranges.reduce((most, [a, b]) => Math.max(most, Math.min(LIMIT, high - a, b - high)), -LIMIT)
// 並んだ数の中の、値の前後の番号と、後ろの重み。
const between = (list, value) => { const i = Math.max(1, list.findIndex(v => v >= value)), j = value > list.at(-1) ? list.length - 1 : Math.min(i, list.length - 1), a = Math.max(0, j - 1); return [a, j, j === a ? 0 : Math.min(1, Math.max(0, (value - list[a]) / (list[j] - list[a])))] }
// 日なたか。測った列・位置・方位の間は、端までの角度を、近さで混ぜて決める。
export function sunny({ from, step, turns, own, seatT, shaded }, seat, { azimuth, altitude }) {
  if (altitude < -0.25) return false
  const { block, row } = seat, t = seatT?.(seat) ?? seat.t
  const { rows, at, spots, column } = own[block], [r0, r1, r] = between(at, rows.indexOf(row)), [s0, s1, s] = between(spots, t), turn = Math.min(turns - 1.001, Math.max(0, (azimuth - from) / step)), k = Math.floor(turn), a = turn - k
  let sum = 0
  for (const [i, wide] of [[k, 1 - a], [k + 1, a]]) for (const [j, near] of [[s0, 1 - s], [s1, s]]) { const list = column(i * spots.length + j); sum += wide * near * (inside(list[r0], altitude) * (1 - r) + inside(list[r1], altitude) * r) }
  return sum > 0 && !shaded?.({ block, row, t }, azimuth, altitude)
}
// 雨のとき。0 は屋根なし、1 は屋根の端（真上は屋根でも、30度かたむいた雨は入る）、2 は屋根の下。
export function shelter({ own, seatT }, seat) {
  const { block, row } = seat, t = seatT?.(seat) ?? seat.t
  const { rows, under, roof } = own[block], [a, b, k] = between(under, t)
  return Number(roof[(k < 0.5 ? a : b) * rows.length + rows.indexOf(row)])
}

// 試合の間（始まりから2時間）の移り変わり。[{ at: 時刻, state: 'sun'（日なた）| 'shade'（日かげ）| 'set'（日の入り後） }, …]。10分ごとに見て、1回だけの変わり目は数えない。札に書けるように、変わり目は2回までにして、それより多ければ、いちばん短い間を、その前の続きとみなす。
export function course(table, seat, date, kickoff, place) {
  const set = sunset(date, place), times = Array.from({ length: 13 }, (_, i) => kickoff + i * 10), lit = times.map(at => at < set && sunny(table, seat, sunAt(date, at, place)))
  if (kickoff >= set) return [{ at: kickoff, state: 'set' }]
  for (let i = 1; i < lit.length - 1; i++) if (lit[i] !== lit[i - 1] && lit[i] !== lit[i + 1]) lit[i] = lit[i - 1]
  const list = times.flatMap((at, i) => i && lit[i] === lit[i - 1] ? [] : i && !lit[i] && at >= set ? [{ at: set, state: 'set' }] : [{ at, state: lit[i] ? 'sun' : 'shade' }])
  while (list.length > 3) { const spans = list.slice(1, -1).map((c, i) => list[i + 2].at - c.at); list.splice(spans.indexOf(Math.min(...spans)) + 1, 2) }
  return list
}
