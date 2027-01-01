const step = 0.2   // どの椅子の幅より細かい（m）
export const flatDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const name = s => `${s.block}-${s.row}（t=${s.t.toFixed(2)}）`

export function seatsOf(stadium) {
  const out = []
  for (const { code: block, tier, stand } of stadium.blocks) {
    const all = [...new Set([0, 0.25, 0.5, 0.75, 1].flatMap(t => stadium.rows(block, t)))], n = Math.ceil(Math.max(...all.map(row => stadium.width(block, row))) / step), last = new Map()
    for (let i = 0; i <= n; i++) {
      const t = i / n
      for (const row of stadium.rows(block, t)) {
        const eye = stadium.eye({ block, row, t }), before = last.get(row)
        if (before && flatDistance(before, eye) < 0.01) continue
        last.set(row, eye); out.push({ block, tier, stand, row, t, eye })
      }
    }
  }
  return out
}

let failed = 0
const start = performance.now()
export const report = (what, wrong, note = '') => { console.log(`${wrong.length ? 'FAIL' : 'PASS'} ${what}${note && '。' + note}`); if (wrong.length) { failed++; console.log(`  ${wrong.length} 件：${wrong.slice(0, 6).join('、')}`) } }
export const finish = () => { console.log(`${((performance.now() - start) / 1000).toFixed(1)} 秒`); process.exit(failed ? 1 : 0) }
