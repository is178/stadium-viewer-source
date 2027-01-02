// スタジアムへ移るときの映像。日本（ほかのスタジアムから移るときは、いまの席から上がった雲の中）から降りて雲に入り、3Dができたら、雲を抜けて、ピッチから席まで止まらずに降りる。
// 3Dを組み立てる数秒は、ページのプログラムが止まる。絵の場所と濃さを、先に全部決めてブラウザに渡しておけば、その間も映像は止まらない。だから映像は、絵を重ねて拡大するだけで作る。
// 式を初めて描く準備は、1つ約0.1秒ずつ GPU もふさぎ、その間は、渡しておいた映像も止まる。白い雲の中なら目立たないので、準備が済むまで雲の中をゆっくり進み、スタジアムがはっきり見える間には重ねない。
import { places } from '../stadiums/index.js'
import { PITCH } from './field.js'

const MAPS = {
  nagasakibay: [130, 32.759034, 129.864947],
  hizen: [700, 32.759034, 129.864947],
  bizen: [130, 34.680666, 133.919649],
  suruga: [130, 34.984678, 138.481243],
  japan: [3600, 35.55, 139.65],
  honshu: [700, 35.55, 139.65],
  tokai: [700, 35.0846, 137.1708],
  kinki: [700, 34.82, 135.40],
  chugoku: [700, 34.4010, 132.4536],
  kyushu: [700, 33.585897, 130.460792],
  bay: [130, 35.55, 139.65],
  kashimanada: [130, 35.9917, 140.6403],
  mikawa: [130, 35.0846, 137.1708],
  aki: [130, 34.4010, 132.4536],
  kansai: [130, 34.82, 135.40],
  hakata: [130, 33.585897, 130.460792]
}
const CENTRE = MAPS.japan.slice(1), SIDE = { town: 0.64, pitch: 0.212 }   // SIDE は、スタジアムの絵の一辺の長さ（km）
const html = document.documentElement, box = document.querySelector('#flight'), rad = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
// 日本の絵の中心からの距離（km）。[東, 北]。どの地図も、この中心の真上から見た図（正射図法）なので、平行に動かすだけで重なる。
const from0 = ([lat, lon]) => { const [a, a0, o] = [lat * rad, CENTRE[0] * rad, (lon - CENTRE[1]) * rad]; return [6371 * Math.cos(a) * Math.sin(o), 6371 * (Math.sin(a) * Math.cos(a0) - Math.cos(a) * Math.sin(a0) * Math.cos(o))] }
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
// ある場所へ降りるときに通る地図。大きい順。
const mapsTo = place => { const off = name => apart(from0(MAPS[name].slice(1)), from0(place)); return [3600, 700, 130].map(side => Object.keys(MAPS).filter(name => MAPS[name][0] === side).sort((x, y) => off(x) - off(y))[0]) }
// 地図と3Dをつなぐときのピッチの大きさ（1 m が何 px か）。
const hover = () => Math.max(110, Math.min(innerWidth, innerHeight) * 0.28) / (2 * PITCH.circle)
const wait = ms => new Promise(done => setTimeout(done, ms)), frames = async n => { while (n--) await new Promise(requestAnimationFrame) }

// 画面に触れるか、キーを押すか、画面の幅や眺めの枠が変わったら、act を呼ぶ。
function whenTouched(act, frame) {
  const width = innerWidth, initial = frame()
  const resize = () => {
    const now = frame()
    if (innerWidth !== width || now.top !== initial.top || now.height !== initial.height) act()
  }
  const on = { pointerdown: act, keydown: act, resize }
  for (const type in on) addEventListener(type, on[type])
  return () => { for (const type in on) removeEventListener(type, on[type]) }
}

// 折れ線 [[時刻, 値], …] を、行きすぎの無いなめらかな線で結ぶ。
function curve(points) {
  const n = points.length, slope = points.slice(1).map(([t, v], i) => (v - points[i][1]) / (t - points[i][0]))
  const m = points.map((_, i) => { const [a, b] = [slope[i - 1], slope[i]]; return a === undefined || b === undefined || a * b <= 0 ? 0 : 2 * a * b / (a + b) })
  return t => {
    const i = Math.min(n - 2, Math.max(0, points.findIndex(p => p[0] > t) - 1 + (t >= points[n - 1][0] ? n : 0))), [t0, v0] = points[i], [t1, v1] = points[i + 1], h = t1 - t0, k = Math.min(1, Math.max(0, (t - t0) / h))
    return v0 * (1 + 2 * k) * (1 - k) ** 2 + m[i] * h * k * (1 - k) ** 2 + v1 * k * k * (3 - 2 * k) - m[i + 1] * h * k * k * (1 - k)
  }
}

const VEIL = [1.6, 130]   // 会場の間をつなぐ雲の、大きさ（画面の長い方を 1 とする）と向き。style.css の .cloud も、これに合わせる
const JOIN = 170, DOWN = 1100   // 絵を3Dに重ね替える長さと、ピッチの真上から席までの長さ（ミリ秒）

let releaseLanding
export function fly({ from, to, art, frame }) {
  const M = Math.max(innerWidth, innerHeight), end = hover() * 1000, k = km => M / km, still = box.querySelector('.japan'), space = from === 'top', size = () => still.getBoundingClientRect()
  const { left, top, width, height } = frame(), goal = [left + width / 2, top + height / 2], first = still && size(), start = first ? [first.left + first.width / 2, first.top + first.height / 2] : goal
  // a から b へ動く。トップページからは、近くへ降りるなら初めから b の上に居て、遠くなら日本の絵の中心から動く。
  const b = from0(places[to]), near = 0.4 * MAPS.bay[0], a = !space ? from0(places[from] ?? places[to]) : apart(b, [0, 0]) < near ? b : [0, 0], [high, wide] = apart(a, b) < near ? [1500, 1000] : [900, 650]   // 遠くへ動くときは、日本の絵の端が見えない高さまで
  // 映像の時刻と、画面の長い方に入る長さ（km）。sky から、降りる側の雲に入る。
  const sky = 1400, long = sky + 1650, down = [[0, k(100)], [300, k(24)], [600, k(1.35)], [1050, k(0.44)], [1650, end]].map(([t, v]) => [t + sky, v])
  const way = space ? [[0, 0], [950, k(640)], ...down] : [[0, k(10)], [250, k(100)], [560, k(wide)], [800, k(high)], [1040, k(wide)], ...down]
  // 映像の時刻を進める速さ。地図はゆっくり、雲を抜けてからは速く。3Dを待つ間は、地図も町も見えない雲の中（inside）へ近づくほど遅くする。
  const inside = sky + 500, pace = t => mix(1.7, 2.1, smooth(sky + 200, sky + 600, t))
  // 実際の時刻 now から先の、[実際の時刻, 映像の時刻] の並び。
  function clock(now, t, speed, hold) {
    const list = [[now, t]], limit = now + 30000
    while (t < long && now < limit) {
      const step = hold && inside - t < 5 ? 1000 : 20
      speed = Math.min(pace(t), speed + step * 0.013, hold ? (inside - t) / Math.max(200, step) : 9)
      list.push([now += step, t = Math.min(long, t + speed * step)])
    }
    return list
  }

  // 絵。spot は中心の場所（km）、show(大きさ, 時刻) は濃さ。大きさは、画面の長い方を 1 とした、絵の一辺。grow(時刻) があれば、地面と関係なく、その大きさにする。
  let drift
  const layers = [], add = (name, side, spot, show, { src = name, turn = 0, grow } = {}) => layers.push({ name, side, spot, show, src, turn, grow })
  const finer = { 3600: 700, 700: 130 }, lands = [...new Set([places[from] ?? places[to], places[to]].flatMap(mapsTo))].sort((x, y) => MAPS[y][0] - MAPS[x][0])
  for (const name of lands) { const [side, ...at] = MAPS[name]; add(name, side, from0(at), (q, t, zoom) => (name === 'japan' ? 1 : smooth(0.35, 0.85, q)) * (finer[side] ? 1 - smooth(3, 3.6, finer[side] * zoom / M) : 1) * smooth(9, 11, M / zoom)) }
  // 雲の層。真ん中の切れ間をくぐって降りる。q は、層の大きさの始めと終わり。
  const deck = (t0, t1, [q0, q1], turn, thick = 1) => add('cloud', 0, [0, 0], (q, t) => thick * smooth(t0, mix(t0, t1, 0.35), t) * (1 - smooth(mix(t0, t1, 0.62), t1, t)), { turn, grow: t => q0 * (q1 / q0) ** Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) })
  add('white', 0, [0, 0], (q, t) => smooth(sky + 130, sky + 340, t) + (space ? 0 : 1 - smooth(60, 380, t)))
  deck(sky + 40, sky + 700, [0.8, 6], 20)
  add('town', SIDE.town, b, (q, t, zoom) => 1 - smooth(1.1, 1.7, M / zoom), { src: to })
  add('pitch', SIDE.pitch, b, q => smooth(0.48, 0.93, q), { src: to + '-pitch' })
  if (!space) add('cloud', 0, [0, 0], (q, t) => 1 - smooth(80, 420, t), { turn: VEIL[1], grow: t => drift * 0.5 ** (t / 420) })   // 出発した側の雲を、上へ抜ける
  deck(sky + 270, sky + 1000, [0.6, 6], 130)
  deck(sky + 720, sky + 1330, [1.3, 6], 285, 0.8)
  add('pin', 0, b, (q, t, zoom) => smooth(24, 60, M / zoom))

  const nodes = layers.map(({ name, src }) => {
    const kept = ['japan', 'pin'].includes(name) && box.querySelector('.' + name)
    if (kept) return kept
    if (name === 'white' || name === 'pin') return hidden(Object.assign(document.createElement('i'), { className: name }))
    const node = Object.assign(new Image(), { className: 'layer', src: art(src), alt: '' }), side = 1100 / Math.min(devicePixelRatio, 2)
    Object.assign(node.style, { width: side + 'px', height: side + 'px', margin: -side / 2 + 'px' })
    return hidden(node)
  })
  // ページが始めから出している絵（日本と印、または雲）は、動き出すまで見せておく。
  const waiting = [...box.children].filter(n => !nodes.includes(n))
  if (still) still.after(...nodes.slice(1)); else box.append(...nodes)
  if (!space) Object.assign(nodes.at(-1).style, { left: start[0] + 'px', top: start[1] + 'px' })

  let over = false, halt, plan, playing = [], hide
  const halted = new Promise(done => { halt = done }), covered = new Promise(done => { hide = done }), clockNow = () => document.timeline.currentTime
  const ready = Promise.all(nodes.map(n => n.decode?.())).then(() => true, () => false)
  let zoom
  // plan の時刻どおりに、全部の絵を動かす。いま動いている分とは、同じ時刻の同じ場所から入れ替わる。
  function play() {
    const [from] = plan[0], duration = plan.at(-1)[0] - from, old = playing
    playing = layers.map(({ name, side, spot, show, turn, grow }, i) => {
      const node = nodes[i], base = node === still ? still.offsetWidth : parseFloat(node.style.width) || 1, origin = node === still || name === 'pin' ? start : [0, 0]
      const list = plan.map(([now, t]) => {
        const z = Math.exp(zoom(t)), move = space ? smooth(300, 1100, t) : smooth(350, 1300, t), at = [mix(a[0], b[0], move), mix(a[1], b[1], move)], on = smooth(0, long * 0.55, t), here = start.map((v, j) => mix(v, goal[j], on))
        // 地図は、降りながら少し回る。スタジアムは、雲の下で、まっすぐに向きが決まる。
        const land = !['town', 'pitch'].includes(name), spin = land ? -16 * smooth(0, long, t) : 14 * (1 - smooth(sky, long - 200, t)), [c, s] = [Math.cos(spin * rad), Math.sin(spin * rad)], [x, y] = grow ? [0, 0] : [(spot[0] - at[0]) * z, (at[1] - spot[1]) * z]
        // 雲は、待っている間も流れて見えるように、実際の時刻でも少しずつ広がる。
        const q = grow ? grow(t) * (1 + (now - began) * 7e-5) : side * z / M, seen = Math.min(1, Math.max(0, +show(q, t, z)))
        return { offset: (now - from) / duration, opacity: seen, ...name === 'pin' ? { transform: `translate(${(here[0] - origin[0]).toFixed(2)}px,${(here[1] - origin[1]).toFixed(2)}px)` } : name !== 'white' && { transform: `translate(${(here[0] - origin[0] + x * c - y * s).toFixed(2)}px,${(here[1] - origin[1] + x * s + y * c).toFixed(2)}px) rotate(${((grow && t < 420 && !space ? 0 : spin) + turn).toFixed(2)}deg) scale(${(seen ? q * M / base : Math.min(q * M / base, 20)).toFixed(5)})` } }
      })
      const run = node.animate(list, { duration, fill: 'both' }); run.startTime = from; return run
    })
    for (const run of old) run.cancel()
  }
  let began
  // 一覧ですぐタップすると、地図を頼む前にページの読み込みで時間を使う。絵の期限は、必要な絵をすべて頼んでから数える。
  const started = Promise.race([ready, wait(flightLimit), halted]).then(async ok => {
    if (!ok) nodes.forEach(n => n !== still && n.removeAttribute('src'))
    if (!ok || over) { stop(); return false }
    // それまでの間も、style.css の near で少し動いている。その続きから始める。
    if (space) way[0][1] = size().width / MAPS.japan[0]
    else drift = waiting.at(-1).offsetWidth / M * (parseFloat(getComputedStyle(waiting.at(-1)).scale) || 1)
    zoom = curve(way.map(([t, v]) => [t, Math.log(v)]))
    began = clockNow(); plan = clock(began, 0, 0, true); play()
    for (const n of waiting) n.remove()
    wait(plan.find(([, t]) => t > sky + 330)[0] - began).then(hide)
    // 待ちが長いときだけ、読み込み中の輪を出す。
    const wheel = box.appendChild(hidden(ring(goal, end / 1000)))
    wheel.animate({ opacity: [0, 1] }, { delay: 7000, duration: 250, fill: 'both' })
    await Promise.race([frames(3), halted])
    return !over
  })

  // 席に着くまでは、いつでも飛ばせる。ページの側で映像を片付けたあと（data-from が無い）なら、何もしない。
  const quiet = whenTouched(stop, frame)
  releaseLanding = release
  addEventListener('pagehide', leave)
  function leave() { if (releaseLanding === release) clear() }
  function release() { if (!over) cancel(); removeEventListener('pagehide', leave); releaseLanding = null }
  function cancel() { over = true; quiet(); halt(); hide() }
  function stop() { finish(220) }
  function finish(duration) {
    if (over) return
    cancel()
    if (!html.dataset.from) return leave()
    if (html.dataset.from !== 'here') { box.style.background = getComputedStyle(box).background; html.dataset.from = 'here' }
    box.inert = true
    return box.animate({ opacity: [1, 0] }, { duration, fill: 'forwards' }).finished.then(leave, leave)
  }

  async function land(draw, view) {
    if (over) return
    const fast = devicePixelRatio <= 1 || innerWidth * innerHeight * 4 > 1920 * 1080
    const around = frame(), canvas = box.appendChild(hidden(document.createElement('canvas'))), shot = descent(draw, canvas, view, around, fast)
    shot(0)
    // 雲を抜けて、ピッチへ寄る。寄り切る前から3Dに重ね替え、止まらずに席へ降りる。
    const now = clockNow(), t = value(plan, now), speed = (value(plan, now + 20) - t) / 20
    plan = clock(now, t, speed, false); play()
    box.querySelector('.ring')?.remove()
    const meet = plan.at(-1)[0] - JOIN, close = 450, near = at => Math.min(1, Math.exp(zoom(value(plan, at))) / end)
    await Promise.race([until(meet), halted])
    if (over) return
    const blend = canvas.animate({ opacity: [0, 1] }, { duration: JOIN, fill: 'forwards' })
    box.animate({ clipPath: ['inset(0)', shut(around)] }, { delay: DOWN - close, duration: close, easing: 'cubic-bezier(.45,0,.15,1)', fill: 'forwards' })
    blend.finished.then(() => {
      if (over) return
      for (const n of nodes) n.remove()
      html.dataset.from = 'here'
      box.style.setProperty('--skip', 0)
    }, () => {})
    await Promise.race([along(DOWN, k => over || shot(smooth(0, 1, k), near(clockNow()))), halted])
    await finish(105)
  }
  // covered は、画面が雲で隠れたとき（飛ばしたら、すぐ）。
  return { started, covered, land, stop }
}

// 映像の絵を、先に読んでおく。ids は、出るスタジアムと、行くスタジアム。
export function load(art, ids = []) { for (const name of new Set([...ids.slice(-1).flatMap(id => [id, id + '-pitch']), ...(ids.length ? ids.map(id => places[id]) : [CENTRE]).flatMap(mapsTo), 'cloud'])) new Image().src = art(name) }

// いまの席から、ピッチの上へ上がり、雲に入る。終わったら、次のスタジアムのページが、同じ雲の中から始める。途中で飛ばされたら、そこで切り上げて true を返す。
export async function lift(draw, view, frame, art, ids) {
  load(art, ids)
  html.dataset.from = 'here'; clear(true)
  const around = frame(), canvas = box.appendChild(document.createElement('canvas')), shot = descent(draw, canvas, view, around), rise = 900, all = 1100
  let cut = false, quiet; const touched = new Promise(done => { quiet = whenTouched(() => { cut = true; done() }, frame) })
  const white = box.appendChild(hidden(Object.assign(document.createElement('i'), { className: 'white' }))), cloud = box.appendChild(hidden(Object.assign(new Image(), { className: 'cloud', src: art('cloud'), alt: '' })))
  cloud.style.animationDelay = all + 'ms'
  shot(1)
  canvas.animate({ clipPath: [shut(around), 'inset(0)'] }, { duration: 420, easing: 'cubic-bezier(.4,0,.2,1)' })
  cloud.animate({ opacity: [0, 1], transform: [3.4, 1].map(q => `rotate(${VEIL[1]}deg) scale(${q})`) }, { delay: 540, duration: all - 540, easing: 'cubic-bezier(.2,.5,.4,1)', fill: 'both' })
  white.animate({ opacity: [0, 1] }, { delay: 680, duration: all - 680, easing: 'ease-in-out', fill: 'both' })
  // 真上で止まらず、そのまま高く離れていく。
  await Promise.race([along(all, k => { const u = Math.min(1, k * all / rise); return cut || shot(1 - u * u * (2 - u), Math.exp(-0.9 * Math.max(0, k * all / rise - 1))) }), touched]); quiet()
  // 次のページを待つ間は、輪を回す。戻るボタンで帰ってきたとき、画面に触れたとき、10秒たっても開かないとき（通信が切れたなど）は、元の席に戻す。
  const wheel = box.appendChild(hidden(ring([around.left + around.width / 2, around.top + around.height / 2], hover()))); wheel.animate({ opacity: [0, 1] }, { delay: 500, duration: 250, fill: 'both' })
  const back = () => { clearTimeout(late); removeEventListener('pageshow', back); still(); clear() }, late = setTimeout(back, 10000), still = whenTouched(back, frame)
  addEventListener('pageshow', back)
  return cut
}

const hidden = node => { node.style.opacity = 0; return node }
function clear(stay) { releaseLanding?.(); box.replaceChildren(); box.inert = false; box.removeAttribute('style'); for (const a of box.getAnimations()) a.cancel(); if (!stay) delete html.dataset.from }
const shut = ({ left, top, right, bottom }) => `inset(${top}px ${innerWidth - right}px ${innerHeight - bottom}px ${left}px)`
// カメラの通り道。shot(0) はピッチの真上から、shot(1) は席から描く。枠の中の画角のまま、高さで大きさを合わせる。席へは、後ろへ引きながら降りる。真上では、絵とそろうように、ピッチをまっすぐに置く（席の側が上になることもある）。
function descent(draw, canvas, { eye, fov, aim }, around, fast = true) {
  const high = around.width / 2 / Math.tan(fov * rad / 2) / hover(), low = Math.max(eye.z * 0.9 + 12, high * 0.62), off = Math.atan2(eye.x, -eye.y), level = off - Math.round(off / Math.PI) * Math.PI
  return (s, zoom = 1) => {
    const a = (1 - s) ** 2, b = 2 * s * (1 - s), c = s * s, out = Math.max(1e-4, b * 0.55 + c)
    const lens = zoom === 1 || s === 1 ? fov : 2 * Math.atan(Math.tan(fov * rad / 2) / mix(zoom, 1, s)) / rad
    draw(canvas, { x: eye.x * out, y: eye.y * out, z: a * high + b * low + c * eye.z }, lens, { yaw: aim.yaw * s + level * (1 - smooth(0, 0.6, s)), pitch: aim.pitch * s }, { fast, around })
  }
}
// 折れ線 [[時刻, 値], …] の、ある時刻の値。
function value(list, t) { let i = list.findIndex(p => p[0] > t); if (i < 0) return list.at(-1)[1]; if (!i) return list[0][1]; const [[t0, v0], [t1, v1]] = [list[i - 1], list[i]]; return mix(v0, v1, (t - t0) / (t1 - t0)) }
async function until(t) { while (document.timeline.currentTime < t) await new Promise(requestAnimationFrame) }
async function along(ms, paint) { const t0 = performance.now(); for (let k = 0; k < 1;) { const now = await new Promise(requestAnimationFrame); k = Math.min(1, Math.max(0, (now - t0) / ms)); if (paint(k)) break } }
// 読み込み中の輪。ピッチの真上では、センターサークルに重なる。
function ring([x, y], px) {
  const node = document.querySelector('#opening .ring').cloneNode(true), size = 2 * PITCH.circle * px
  Object.assign(node.style, { left: x + 'px', top: y + 'px', width: size + 'px', height: size + 'px', margin: -size / 2 + 'px' })
  return node
}
