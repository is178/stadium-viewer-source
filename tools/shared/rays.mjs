// スタジアムの動かない面（tools/<id>/solid.mjs が出す）を集めて、光線を当てる。
//   solid.mjs は add(名前, [点 {x, y, z}, …], 透けるか) を面の数だけ呼ぶ関数を書き出す。隠れてよい席は known に、{ at: 席 => 真偽, why } で書く。直さずに残す穴は holes に、{ most: 数の上限, why } で書く。客席が隅で途切れていて、席から外が見えるスタジアムは、openCorners を true にする。日ざしの表で影を数えない、席の間に立つ細い柱は、名前を slim に並べる。雨を止めない屋根の骨組み（トラス、手すり、すのこの通路）は、名前を frame に並べる。屋根の札では、屋根に数えない。日ざしの表を何列おきに測るかは every（書かなければ 2）、横に何 m おきかは gap（同 9）、太陽の向きを何度おきかは step（同 10。240 を割り切る数）。屋根の骨組みの細い影が多くて、check-sky.mjs の 98% に届かない会場だけ細かくする。表は圧縮して 60 KB まで。面の名前ごとの根拠は parts（data/<id>.json の parts をそのまま書き出す）で、{ basis: 'photo' か 'drawing' か 'estimated', from: [写真の番号], note } の形。
export async function solids(id, { separate } = {}) {
  const { default: build, known = [], holes, openCorners = false, slim = [], frame = [], sunPanel, every = 2, gap = 9, step = 10, parts } = await import(`../${id}/solid.mjs`), list = [], tags = [], names = [], broken = new Set()
  await build((name, points, clear = false) => {
    if (!names.includes(name)) names.push(name)
    if (points.some(p => ![p.x, p.y, p.z].every(Number.isFinite) || Math.abs(p.x) > 1e4 || Math.abs(p.y) > 1e4)) return broken.add(name)
    // 日ざしの表を作るときだけ、細い影を別に保存する。雨の判定と、実物の形に線を当てる検査には全ての面を残す。
    if (separate && !clear && sunPanel?.(name, points)) {
      separate(name, points)
      clear = true
    }
    for (let i = 2; i < points.length; i++) {
      const [p, q, r] = [points[0], points[i - 1], points[i]]
      list.push(p.x, p.y, p.z, q.x - p.x, q.y - p.y, q.z - p.z, r.x - p.x, r.y - p.y, r.z - p.z); tags.push(names.indexOf(name) * 8 + frame.includes(name) * 4 + slim.includes(name) * 2 + clear)
    }
  })
  const three = Float64Array.from(list), count = tags.length, half = 200, wide = half * 2, start = new Int32Array(wide * wide + 1)
  // 1 m の升ごとに、かかる三角形を並べる。1回目に数え、2回目に入れる。
  const over = (k, visit) => {
    const xs = [0, three[k + 3], three[k + 6]], ys = [0, three[k + 4], three[k + 7]], clamp = v => Math.max(0, Math.min(wide - 1, Math.floor(v) + half))
    const [x0, x1, y0, y1] = [clamp(three[k] + Math.min(...xs)), clamp(three[k] + Math.max(...xs)), clamp(three[k + 1] + Math.min(...ys)), clamp(three[k + 1] + Math.max(...ys))]
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) visit(x * wide + y)
  }
  for (let i = 0; i < count; i++) over(i * 9, c => { start[c + 1]++ })
  for (let c = 0; c < wide * wide; c++) start[c + 1] += start[c]
  const items = new Int32Array(start[wide * wide]), next = start.slice(), low = new Float32Array(count), high = new Float32Array(count)
  for (let i = 0; i < count; i++) { const z = three[i * 9 + 2], a = three[i * 9 + 5], b = three[i * 9 + 8]; low[i] = z + Math.min(0, a, b) - 0.01; high[i] = z + Math.max(0, a, b) + 0.01 }
  for (let i = 0; i < count; i++) over(i * 9, c => { items[next[c]++] = i })

  // 升の外まで続く地面や遠くの景色は、数が少ないので、升を抜けた後に1枚ずつ当てる。
  const wideOnes = Array.from({ length: count }, (_, i) => i).filter(i => [0, 3, 6].some(j => Math.abs(three[i * 9] + (j && three[i * 9 + j])) > half || Math.abs(three[i * 9 + 1] + (j && three[i * 9 + j + 1])) > half))

  // o から向き d（長さ1）へ、near までに当たるか。any を渡すと、1つでも当たれば止める。1 は透ける面を、3 は透ける面と slim の柱を、4 は frame の骨組みを通り抜ける。hit.far は当たるまでの距離、hit.name は面の名前。
  const hit = { far: 0, name: '' }
  function meet(id, o, dx, dy, dz, best) {
    const k = id * 9, ex = three[k + 3], ey = three[k + 4], ez = three[k + 5], fx = three[k + 6], fy = three[k + 7], fz = three[k + 8]
    const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz
    if (det < 1e-9 && det > -1e-9) return best
    const qx = o.x - three[k], qy = o.y - three[k + 1], qz = o.z - three[k + 2], u = (qx * px + qy * py + qz * pz) / det
    if (u < 0 || u > 1) return best
    const rx = qy * ez - qz * ey, ry = qz * ex - qx * ez, rz = qx * ey - qy * ex, v = (dx * rx + dy * ry + dz * rz) / det
    if (v < 0 || u + v > 1) return best
    const far = (fx * rx + fy * ry + fz * rz) / det
    return far > 0.05 && far < best ? far : best
  }
  function cast(o, dx, dy, dz, near, any) {
    let best = near, found = -1, x = Math.floor(o.x), y = Math.floor(o.y), t = 0
    const sx = Math.sign(dx), sy = Math.sign(dy), stepX = Math.abs(1 / dx), stepY = Math.abs(1 / dy)
    // 向きの成分が 0 なら、となりの升へは進まない。書かないと、座標がちょうど整数の席で 0×∞ になり、線が屋根をすり抜ける。
    let tx = sx ? (sx > 0 ? x + 1 - o.x : o.x - x) * stepX : Infinity, ty = sy ? (sy > 0 ? y + 1 - o.y : o.y - y) * stepY : Infinity
    while (t < best && x >= -half && x < half && y >= -half && y < half) {
      const c = (x + half) * wide + y + half, z0 = o.z + dz * t, z1 = o.z + dz * Math.min(tx, ty, best), under = z0 < z1 ? z0 : z1, above = z0 < z1 ? z1 : z0
      for (let i = start[c]; i < start[c + 1]; i++) {
        const id = items[i]
        if (low[id] > above || high[id] < under || tags[id] & any) continue
        const far = meet(id, o, dx, dy, dz, best)
        if (far < best) { best = far; found = id; if (any) { hit.far = far; hit.name = names[tags[id] >> 3]; return true } }
      }
      if (tx < ty) { t = tx; tx += stepX; x += sx } else { t = ty; ty += stepY; y += sy }
    }
    if (found < 0 && t < near) for (const id of wideOnes) { if (tags[id] & any) continue; const far = meet(id, o, dx, dy, dz, best); if (far < best) { best = far; found = id } }
    hit.far = best; hit.name = found < 0 ? '' : names[tags[found] >> 3]
    return found >= 0
  }
  return { cast, hit, names, known, holes, openCorners, every, gap, step, parts, broken: [...broken], count, three, tags }
}
