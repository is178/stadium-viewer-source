// 座席図。形は、スタジアムの map から。点は、真上から見てメインスタンドを下に置いた図の [右, 下]（m）。
import { PITCH } from './field.js'
import { inArea, rowsOf } from './steps.js'

const round = n => n.toFixed(1)
const inside = ([x, y], line) => line.reduce((odd, [ax, ay], i) => { const [bx, by] = line.at(i - 1); return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !odd : odd }, false)
// 図の点 p を、席に直す。ブロックの形の中なら、席の無い通路を押しても、いちばん近い席になる。形の外で、席から離れた所（ピッチなど）は null。loose なら、どこを押しても、いちばん近い席。
export const seatOn = ({ shapes, at }, p, loose) => at(p, loose) ?? (shapes.some(s => inside(p, s.line)) ? at(p, true) : null)
// 幅 2 × dx、高さ 2 × dy の番号が、ブロックの中に収まる所。真ん中に入らなければ、縁の方へずらした所から、いちばん近い所を選ぶ。どこにも入らなければ undefined。
function spot({ middle, line }, dx, dy) {
  const fits = ([x, y]) => [-1, 1].every(i => [-1, 1].every(j => inside([x + i * dx, y + j * dy], line))) && !line.some(p => Math.abs(p[0] - x) < dx && Math.abs(p[1] - y) < dy)
  const off = p => Math.hypot(p[0] - middle[0], p[1] - middle[1])
  return fits(middle) ? middle : line.flatMap(p => [0.2, 0.35, 0.5].map(k => middle.map((v, i) => v + (p[i] - v) * k))).sort((a, b) => off(a) - off(b)).find(fits)
}

// box の中に図と、自分の席の印を作る。印はドラッグで動かせて、図はどこを押してもその席へ移れる。
// pick(席, 番号) は、席 {block, row, t} が選ばれたときに呼ぶ。番号は、2席を比べるときの何番目の印か。link(ブロック) は、そのブロックのページのアドレス。
export function buildMap(box, stadium, pick, link) {
  const { blocks, map: { size: [w, h], shapes, labels, text = 10, place } } = stadium
  const share = (at, half) => ((at + half) / (2 * half) * 100).toFixed(2) + '%', shape = Object.fromEntries(shapes.map(s => [s.code, s]))
  const pen = document.createElement('canvas').getContext('2d'); pen.font = '700 100px ' + getComputedStyle(box).getPropertyValue('--sign')   // 番号の幅は、端末の書体で変わる。スマホの 1.1 倍の字と、縁の線の太さも足して比べる
  const positions = new Map()
  const code = b => {
    const name = b.label ?? b.code, p = spot(shape[b.code], pen.measureText(name).width / 200 * 1.1 * text + 0.5, 0.4 * text + 0.5)
    const [px, py] = p ?? shape[b.code].middle
    if (p) positions.set(b.code, p)
    return `<a class="code tier${b.tier}" data-code="${b.code}" href="${link(b.code)}" tabindex="-1" style="left:${share(px, w)};top:${share(py, h)}${p ? '' : ';font-size:0'}">${name}</a>`
  }
  const { length, width, area } = PITCH, x = length / 2, y = width / 2
  box.style.aspectRatio = w / h; box.style.setProperty('--ratio', w / h); box.style.setProperty('--text', text / w / 2)
  box.innerHTML = `<canvas aria-hidden="true"></canvas><svg id="map" viewBox="${[-w, -h, 2 * w, 2 * h].map(round)}" role="img" aria-label="座席図">
    ${shapes.map(s => `<polygon data-block="${s.code}" class="tier${s.tier}" points="${s.line.map(p => p.map(round)).join(' ')}"/>`).join('')}
    <g class="field"><rect x="${-x}" y="${-y}" width="${length}" height="${width}"/><path d="M0,${-y}V${y}"/><circle r="${PITCH.circle}"/>
      ${[-x, x - area.depth].map(px => `<rect x="${px}" y="${-area.width / 2}" width="${area.depth}" height="${area.width}"/>`).join('')}</g>
    <path id="outside" fill="var(--panel)" opacity=".78" pointer-events="none"/><path id="ring"/><path id="cone"/><g font-size="${round(w * 0.075)}">${labels.map(l => `<text x="${round(l.at[0])}" y="${round(l.at[1])}">${l.text}</text>`).join('')}</g>
    </svg>${blocks.map(code).join('')}${[0, 1].map(i => `<button class="me" data-me="${i}" aria-label="自分の席。ドラッグか矢印キーで動かす"></button>`).join('')}`
  const svg = box.querySelector('svg'), marks = box.querySelectorAll('.me')

  const seatAt = (e, loose) => { const r = svg.getBoundingClientRect(); return seatOn(stadium.map, [(e.clientX - r.left) / r.width * 2 * w - w, (e.clientY - r.top) / r.height * 2 * h - h], loose) }
  let active = 0
  const drag = (node, begin) => {
    let on = null
    node.addEventListener('pointerdown', e => { if ((on = begin(e)) === null) return; node.setPointerCapture(e.pointerId); node.dataset.held = ''; e.preventDefault() })
    node.addEventListener('pointermove', e => { if (on === null) return; const seat = seatAt(e, true); if (seat) pick(seat, on) })
    node.addEventListener('lostpointercapture', () => { on = null; delete node.dataset.held })
  }
  marks.forEach((mark, i) => {
    drag(mark, () => i)
    // 印の下に隠れた、すぐとなりのブロックも、押せば選べる。
    mark.addEventListener('click', e => { const seat = seatAt(e); if (seat) pick(seat, i) })
  })
  // マウスなら、図のどこからでもドラッグできる。指では、図の上でもページを送れるように、押した所へ移るだけにする。
  // 何で押したかは、押し始めの合図で見る。click の pointerType は、指で押しても「mouse」になることがある（Safari と同じ系統の WebKit で確かめた）。
  let by = ''
  drag(svg, e => { by = e.pointerType; const seat = by === 'mouse' && e.button === 0 && seatAt(e); if (!seat) return null; pick(seat, active); return active })
  svg.addEventListener('click', e => { const seat = by !== 'mouse' && seatAt(e); by = ''; if (seat) pick(seat, active) })

  // 日なたと日かげ。lit(席) が true の所を、日なたの色で塗る。lit を渡さなければ、いつもの色に戻す。1列ごとに、続いている所を太い線で引くので、ブロックの中の境目も見える。
  let strips
  function paintSun(lit) {
    box.toggleAttribute('data-sun', !!lit)
    if (!lit) return
    const sheet = box.querySelector('canvas'), pen = sheet.getContext('2d'), colour = name => getComputedStyle(box).getPropertyValue(name), ts = Array.from({ length: 9 }, (_, i) => i / 8), k = 600 / w, off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
    // 列ごとの、図の上の折れ線。両端は、ブロックの形からはみ出すまで延ばす（はみ出した分は、形で切り抜く）。
    strips ??= blocks.map(({ code: block }) => {
      const lines = rowsOf(stadium, block).map(row => ({ row, at: ts.map(t => place({ block, row, t })) })), gaps = lines.slice(1).map((line, i) => Math.min(...[0, 4, 8].map(j => off(line.at[j], lines[i].at[j]))) / (line.row - lines[i].row)).sort((a, b) => a - b)
      for (const { at } of lines) for (const [end, next] of [[0, 1], [8, 7]]) { const long = off(at[end], at[next]) || 1; at[end] = at[end].map((v, i) => v + (v - at[next][i]) / long * 3) }
      return { block, lines, wide: gaps[gaps.length >> 1] ?? 3 }
    })
    sheet.width = 1200; sheet.height = 1200 * h / w; pen.setTransform(k, 0, 0, k, w * k, h * k); pen.lineJoin = 'round'
    const tones = [colour('--shady'), colour('--sunny')]
    for (const { block, lines, wide } of strips) {
      const area = new Path2D(); shape[block].line.forEach(p => area.lineTo(...p)); area.closePath()
      pen.save(); pen.clip(area); pen.fillStyle = tones[0]; pen.fill(area)
      const draw = ({ row, at }, thick) => {
        const on = ts.map(t => +lit({ block, row, t })); let from = 0, begin = at[0]; pen.lineWidth = thick
        const run = (to, end) => { pen.beginPath(); pen.moveTo(...begin); for (let i = from; i < to; i++) if (i) pen.lineTo(...at[i]); pen.lineTo(...end); pen.strokeStyle = tones[on[to - 1]]; pen.stroke() }
        for (let i = 1; i < 9; i++) if (on[i] !== on[i - 1]) {
          let [a, b] = [0, 1]; while (b - a > 0.1) { const m = (a + b) / 2; if (+lit({ block, row, t: ts[i - 1] + m / 8 }) === on[i]) b = m; else a = m }
          const edge = at[i].map((v, j) => at[i - 1][j] + (v - at[i - 1][j]) * a); run(i, edge); from = i; begin = edge
        }
        run(9, at[8])
      }
      // 最前列と最後の列は、形の縁まで届くように、先に太く引いておく。
      for (const line of [lines[0], lines.at(-1)]) draw(line, wide * 4)
      for (const line of lines) draw(line, wide * 1.25)
      pen.restore()
    }
  }

  let lastArea
  const muted = new Set()
  // heading はラジアン、fov は度。
  return Object.assign(function show(seats, now, only, heading, fov) {
    active = now
    marks.forEach((mark, i) => {
      mark.hidden = !seats[i]
      if (!seats[i]) return
      const [px, py] = place(seats[i])
      mark.style.left = share(px, w); mark.style.top = share(py, h)
      mark.toggleAttribute('data-active', i === now)
    })
    if (only !== lastArea) {
      lastArea = only
      const outside = stadium.map.outside?.(only, inArea) ?? []
      muted.clear()
      for (const [code, point] of positions) if (outside.some(line => inside(point, line))) muted.add(code)
      svg.querySelector('#outside').setAttribute('d', outside.map(line => `M${line.map(p => p.map(round)).join('L')}Z`).join(''))
    }
    for (const region of box.querySelectorAll('[data-block],a.code')) {   // 番号の字の色も、下のブロックに合わせる
      const block = region.dataset.block ?? region.dataset.code
      region.classList.toggle('chosen', seats.some(s => s?.block === block))
      region.classList.toggle('other', !!only && !only.blocks.includes(block) || muted.has(region.dataset.code))
    }
    const [px, py] = place(seats[now]), tip = a => `${round(px - 62 * Math.cos(a))},${round(py - 62 * Math.sin(a))}`, half = Math.max(fov, 5) * Math.PI / 360
    svg.querySelector('#cone').setAttribute('d', `M${round(px)},${round(py)}L${tip(heading - half)}L${tip(heading + half)}Z`)
    svg.querySelector('#ring').setAttribute('d', seats.filter(Boolean).map(s => `M${shape[s.block].line.map(p => p.map(round)).join('L')}Z`).join(''))   // 日なたの色が見えるように、選んだブロックは縁だけを赤くする
  }, { paintSun })
}
