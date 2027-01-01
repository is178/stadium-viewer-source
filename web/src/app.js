import { facing, names, places, stadiums } from '../stadiums/index.js'
import { buildMap } from './map.js'
import { chooseRow, inArea, nearestRow, next, rowInArea, rowsOf, seatIn, tierOf } from './steps.js'
import { course, openTable, shelter, sunAt, sunny, sunset } from './sun.js'
import { areaWord, groups, heading, long, nameTag, rowText, rowWord, seatText, shared, title, toFloor } from './words.js'

const $ = (selector, root = document) => root.querySelector(selector)
const all = (selector, root = document) => [...root.querySelectorAll(selector)]

const html = document.documentElement, { home, stadium: pageStadium, block: pageBlock } = html.dataset, site = new URL(home ?? '.', location.href)
// 列・席の位置・試合の日時は、アドレスの # の後に置く。# の後は、配信元にもアクセス解析にも送られない。? の後に書いてある古いリンクと、手元の確かめ用のアドレスも読む。
const params = new URLSearchParams([location.hash.slice(1), location.search].flatMap(text => [...new URLSearchParams(text)]))
addEventListener('hashchange', () => location.reload())   // 同じページのまま、別の席のリンクを開いたとき
const id = [pageStadium, params.get('stadium')].find(id => Object.hasOwn(stadiums, id)) ?? Object.keys(stadiums)[0]
const { default: stadium } = await stadiums[id]().catch(error => { broken(error); return new Promise(() => {}) })   // broken は stadium.html にある
const { blocks, areas } = stadium, byCode = Object.assign(Object.create(null), Object.fromEntries(blocks.map(b => [b.code, b])))
// 見え方ごとの、横の画角（度）。双眼鏡は、絵の中の大きさが、肉眼のちょうど m 倍になる画角（画角を m で割ると、4%大きくなる）。
const half = 40 / 2 * Math.PI / 180, scope = m => Math.atan(Math.tan(half) / m) * 2 / Math.PI * 180
const zooms = { wide: 69, eye: 40, 6: scope(6), 8: scope(8), 10: scope(10), 12: scope(12) }
const within = (n, min, max) => Math.min(max, Math.max(min, n))
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

// ---- 席。{block, row, t}。block はブロックの番号、row は列の番号、t はブロックの幅の中での位置（0〜1。席に座って右が 0 の側）。
const measure = seat => ({ ...seat, id: seat.block + '-' + seat.row, eye: stadium.eye(seat) })
// アドレスに書く細かさにそろえた席。丸めるのをここだけにしておくと、共有したアドレスで、いつも同じ席が開く。
const tidy = ({ block, row, t }) => { t = +t.toFixed(6); return { block, row: nearestRow(stadium, { block, row, t }), t } }

// ---- アドレス
const number = (key, def) => params.has(key) && Number.isFinite(Number(params.get(key))) ? Number(params.get(key)) : def
const oneOf = (key, options, def) => options.find(o => String(o) === params.get(key)) ?? def
function seatFromUrl(suffix, block) {
  block = byCode[params.get('block' + suffix)]?.code ?? block
  return tidy(seatIn(stadium, { block, row: Math.round(number('row' + suffix, block === stadium.first.block ? stadium.first.row : stadium.openRow(block))), t: within(number('t' + suffix, 0.5), 0, 1) }))
}
// 2席くらべの2つ目は、書いてなければ、向かい側の席。
const seats = [seatFromUrl('', byCode[pageBlock]?.code ?? stadium.first.block), seatFromUrl('2', stadium.map.at(stadium.map.place({ ...stadium.first, t: 0.5 }).map(v => -v), true).block)]
const aims = ['', '2'].map(s => ({ yaw: number('yaw' + s, 0), pitch: number('pitch' + s, 0) }))
let variant = oneOf('variant', ['a', 'b', 'c'], 'b'), zoom = oneOf('zoom', Object.keys(zooms), 'wide'), area = oneOf('area', areas.map(a => a.name), ''), active = 0
// 3Dの条件。書かなければ detail.js の初期値になる。light=1 は、軽い3Dで描く（検査で使う）。
const looks = ['time', 'crowd', 'cover', 'light'].filter(key => params.has(key))
const look = Object.fromEntries(looks.map(key => [key, key === 'time' ? params.get(key) : Number(params.get(key))]))

// ---- 日ざし。試合の日（'2027-03-06'。選ぶまでは空）と、始まる時刻（0時からの分）。日を選ぶと、眺めと座席図が、その時刻の太陽に合う。
const place = places[id], clock = minute => `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`, digits = minute => clock(minute).replace(':', '')
const kickoffs = Array.from({ length: 23 }, (_, i) => 540 + i * 30), realDay = text => /^20\d\d-\d\d-\d\d$/.test(text) && new Date(text).toJSON()?.startsWith(text) ? text : ''
let day = realDay(params.get('date')), kickoff = kickoffs.find(minute => digits(minute) === params.get('kickoff')) ?? 840, table
// 3Dの時間帯。日が低くなったら夕方に、沈んだら、照明の点いた暮れと夜にする。太陽の方位は、ピッチの向きに直して渡す（detail/shade.js）。
function lookNow() {
  if (!day) return look
  const { azimuth, altitude } = sunAt(day, kickoff, place), way = azimuth - facing[id]
  return { ...look, ...altitude > 3 ? { time: 'day', sun: [way, altitude] } : altitude > -0.25 ? { time: 'evening', sun: [way, 6] } : altitude > -6 ? { time: 'dusk', sun: [way, 1] } : { time: 'night' } }
}

const stadiumUrl = id => new URL(home === undefined ? 'stadium.html?stadium=' + id : id + '/', site)
function pageUrl(block) {
  const url = stadiumUrl(stadium.id)
  if (home !== undefined) return new URL(byCode[block].slug + '/', url)
  url.searchParams.set('block', block)
  return url
}
function seatUrl(i = 0, more = {}) {
  const { block, row, t } = seats[i], { yaw, pitch } = aims[i], url = pageUrl(block), q = new URLSearchParams()
  q.set('row', row)
  if (t !== 0.5) q.set('t', t)
  if (zoom !== 'wide') q.set('zoom', zoom)
  if (yaw) q.set('yaw', +yaw.toFixed(3))
  if (pitch) q.set('pitch', +pitch.toFixed(3))
  for (const key of looks) q.set(key, params.get(key))
  if (day) { q.set('date', day); q.set('kickoff', digits(kickoff)) }
  for (const key in more) q.set(key, more[key])
  url.hash = q
  return url
}
// 屋根と日ざしの札は、見出しのすぐ下に置く。会場の名前の長さと画面の幅で、見出しの行の数が変わる。
function below() { html.style.setProperty('--head', $('header').offsetHeight + 12 + 'px') }
function name(block) {
  document.title = title(stadium, block)
  all('h1 span')[0].innerHTML = nameTag(stadium); all('h1 span')[1].textContent = heading(stadium, block)[1]
  below()
}
if (home === undefined) { $('h1').classList.toggle('long', long(stadium)); name(byCode[params.get('block')]) }
let saving
function saveUrl() {
  name(byCode[seats[0].block])
  clearTimeout(saving)
  // 続けて動かしても、URL の書き換えは1回にまとめる（回数を制限しているブラウザがある）。
  saving = setTimeout(() => {
    const two = seats[1]
    history.replaceState(null, '', seatUrl(0, {
      ...variant !== 'b' && { variant }, ...params.has('nav') && { nav: 1 }, ...area && { area },
      ...variant === 'c' && { block2: two.block, row2: two.row, t2: two.t }
    }))
  }, 250)
}

// ---- 画面
const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const moves = [['left', '左へ', 'M15 4 7 12l8 8'], ['front', '前へ', 'M4 15l8-8 8 8'], ['back', '後ろへ', 'M4 9l8 8 8-8'], ['right', '右へ', 'M9 4l8 8-8 8']]
const button = ([go, name, d]) => `<button data-go="${go}">${arrow(d)}${name}</button>`
const options = groups(stadium).map(([place, list]) => `<optgroup label="${place}">${list.map(b => `<option value="${b.code}">${b.label ?? b.code}</option>`).join('')}</optgroup>`).join('')
$('.views').insertAdjacentHTML('beforeend', [0, 1].map(i => `<section class="view" data-view="${i}" aria-label="席からの眺め">
  <div class="frame"><canvas id="${['primary', 'secondary'][i]}" tabindex="0" aria-label="席からの眺め。ドラッグで見回す"></canvas>
  </div>
  <p class="sky" hidden><b></b><span></span></p><button class="ahead" hidden>正面に戻す</button>
  <div class="bar"><div class="zoom" role="group" aria-label="見え方"><button data-zoom="wide">広角</button><button data-zoom="eye">肉眼</button>
      <span>${'<svg viewBox="0 0 32 24" aria-hidden="true"><circle cx="8" cy="16" r="6"/><circle cx="24" cy="16" r="6"/><path d="M3 12 7 3h5v13M29 12 25 3h-5v13M12 8h8"/></svg>'}双眼鏡</span>${[6, 8, 10, 12].map(m => `<button data-zoom="${m}">${m}倍</button>`).join('')}</div>
  <div class="move" role="group" aria-label="席を動かす">${button(moves[0])}${button(moves[1])}
    <div class="seat"><label><b class="code"></b><span></span><select class="code" aria-label="ブロック">${options}</select></label><label><b class="row"></b>${rowWord(stadium)}<span></span><select class="row" aria-label="${rowWord(stadium)}"></select></label></div>
    ${button(moves[2])}${button(moves[3])}</div></div>
</section>`).join(''))
const nodes = all('.view'), canvases = nodes.map(n => $('canvas', n)), opening = $('#opening')
$('.frame').append(opening)
const press = (key, value) => all('[data-' + key + ']').forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === String(value)))
const chosenArea = () => areas.find(a => a.name === area)
if (area && !inArea(chosenArea(), seats[0])) area = ''
let views = [], showMap
const blind = () => document.body.classList.contains('no3d')   // 3Dを描けない端末。検索エンジンが見に来るときもここに入る

// 3Dができるまでと、3Dを描けない端末では、ブロックごとの見本の絵を出す。見本は、そのブロックを開いたときの席から、広角で描いてある。ほかの席や見え方なら、ぼかしを強くする。
function sample() {
  const { block, row, t } = seats[0], { slug, name } = byCode[block], img = $('img', opening), src = new URL(`still/${stadium.id}/${slug}.webp`, site).href
  if (img.src !== src) img.src = src
  img.alt = blind() ? shared(stadium, name) : ''
  opening.toggleAttribute('data-rough', t !== 0.5 || row !== (block === stadium.first.block ? stadium.first.row : stadium.openRow(block)) || zoom !== 'wide')
  img.style.transform = blind() ? '' : `scale(${Math.tan(zooms.wide / 360 * Math.PI) / Math.tan(zooms[zoom] / 360 * Math.PI)})`
}

// 席の屋根と、試合の間（2時間）の日ざし。表（web/sky/<id>.json）は、最初の眺めが出てから読む。読めなくても、席は見られる。
let reading
const readTable = () => reading ??= fetch(new URL(`sky/${id}.json`, site)).then(r => { if (!r.ok) throw Error(r.url + ' ' + r.status); return r.json() }).then(json => { table = openTable(stadium, json) }).catch(error => { console.warn(error); reading = null; missed = true }).then(tell)
const roofs = [['屋根なし'], ['屋根あり', '風が強いと濡れる'], ['屋根あり']], states = { sun: '日なた', shade: '日かげ', set: '日の入り後' }
function sunText(seat) {
  const list = course(table, seat, day, kickoff, place)
  return list.length > 1 ? list.map(({ at, state }) => clock(at) + ' ' + states[state]) : [(list[0].state === 'set' ? '' : '試合中ずっと') + states[list[0].state]]
}
let missed = false, painted, saying
function tell() {
  const up = day && kickoff < sunset(day, place)
  nodes.forEach((node, i) => {
    const box = $('.sky', node); box.hidden = !table; if (!table) return
    const [name, more] = roofs[shelter(table, seats[i])]
    $('b', box).innerHTML = name + (more ? `<small>${more}</small>` : ''); $('span', box).innerHTML = day ? sunText(seats[i]).map(text => `<span>${text}</span>`).join('<i aria-hidden="true">→</i>') : ''
  })
  $('#sunPick').toggleAttribute('data-empty', !day); $('#kickoff').hidden = $('#noDay').hidden = !day
  const note = $('#sunNote'); note.hidden = day && (!table && !missed || table && !up)
  note.innerHTML = !day ? '試合の日時を選ぶと、日なたの席と日かげの席が分かります。' : table ? `<i class="sunny"></i>日なた<i class="shady"></i>日かげ<span>${clock(kickoff)}に晴れていたら</span>` : '日ざしを読み込めませんでした。'
  // 座席図は、日時が変わったときだけ塗り直す。
  const want = up && table ? day + kickoff : ''
  if (painted !== want) { painted = want; const sun = want && sunAt(day, kickoff, place); showMap.paintSun(want && (seat => sunny(table, seat, sun))) }
}
// 読み上げでは、動かし終わってから1回だけ伝える。
function say() {
  clearTimeout(saying)
  if (table) saying = setTimeout(() => { const i = active; $('#said').textContent = [seatText(stadium, seats[i]), ...roofs[shelter(table, seats[i])], ...day ? sunText(seats[i]) : []].join('、') }, 700)
}
// 3Dの光を、選んだ日時に合わせる。座席図の塗り替えを先に見せ、続けて選び直されたら、間は飛ばして、最後の物に合わせる。
let made, lit = JSON.stringify(lookNow()), lighting = false
async function relight() {
  if (!full || lighting) return
  lighting = true
  while (JSON.stringify(lookNow()) !== lit) {
    await new Promise(next => setTimeout(next, 50))
    const want = lookNow(); await made.ready(want)
    lit = JSON.stringify(want); document.body.dataset.time = want.time ?? 'day'; shown().forEach(i => paint(i))
  }
  lighting = false
}

function sit(i, change, home) {
  const seat = tidy({ ...seats[i], ...change })
  // しぼった席種の外へ動いたら、しぼり込みを外す。
  if (area && !inArea(chosenArea(), seat)) area = ''
  if (home) crossed[i] = { from: seats[i], to: seat, home }
  else if (stadium.along) crossed[i] = null
  seats[i] = seat; active = i
  document.body.dataset.moved = ''
  changed()
}

// 階をまたいだ直後や、通路で椅子の間隔が変わる列を左右に動いた直後は、逆のボタンで元の席へ戻す。
const crossed = [], opposite = { left: 'right', right: 'left' }
function nextTo(i, go) {
  const c = crossed[i], { block, row, t } = seats[i]
  return c && go === c.home && block === c.to.block && row === c.to.row && t === c.to.t ? c.from : next(stadium, seats[i], go)
}
// となりの席へ。押し続けている間は、階をまたがずに止まる。動けたら true。
function move(i, go, held) {
  const from = seats[i], seat = nextTo(i, go), over = seat && tierOf(stadium, seat) !== tierOf(stadium, from)
  if (!seat || held && over) return false
  const home = over ? (go === 'front' ? 'back' : 'front') : stadium.along && opposite[go]
  sit(i, seat, home)
  return true
}

// 番号用の細い書体に無い字（「階」や「テーブル」）は、ふつうの書体で小さく書く。
const sign = text => String(text).replace(/[^\w〜]+/g, '<small>$&</small>')

function update() {
  views = seats.map(measure)
  document.body.dataset.layout = variant
  document.body.dataset.nav = params.has('nav') ? '1' : '0'
  arranged(); press('zoom', zoom)
  nodes.forEach((node, i) => {
    const { block, row } = seats[i], { label = block, restarts } = byCode[block], rows = rowsOf(stadium, block), number = stadium.seatNumber?.(seats[i]), instead = number !== undefined && !restarts
    // 「W13 16列」。席の番号があれば、ブロックの代わりに「12列 232番」。番号がブロックごとに始まり直す所は「104 12列 9番」。
    $('.seat', node).toggleAttribute('data-numbered', instead)
    const size = `${restarts ? block : ''}${stadium.rowName?.(row) ?? row}${number ?? label}`.length   // 狭い画面で、名前が両わきのボタンに重ならないように、印を省き（6字から）、字を小さくする（8字から）
    $('.seat', node).toggleAttribute('data-long', size > 5); if (size > 5) $('.seat', node).dataset.long = size > 7 ? 2 : 1
    $('b.code', node).innerHTML = sign(instead ? number : restarts ? block : label)
    $('b.code + span', node).textContent = instead ? '番' : ''
    $('b.row + span', node).innerHTML = restarts ? `<b>${sign(number)}</b>番` : ''
    $('select.code', node).value = block
    $('b.row', node).innerHTML = sign(stadium.rowName?.(row) ?? row)
    const pick = $('select.row', node), list = rows.join()
    if (pick.dataset.list !== list) { pick.dataset.list = list; pick.innerHTML = rows.map(r => `<option value="${r}">${rowText(stadium, r)}</option>`).join('') }
    pick.value = row
    // 階の端の列では、前後のボタンが、となりの階へ行くボタンになる。
    for (const b of all('[data-go]', node)) { const to = nextTo(i, b.dataset.go), there = to && byCode[to.block]; b.disabled = !to; b.lastChild.data = to && there.tier !== byCode[block].tier ? toFloor(stadium, there) : moves.find(([go]) => go === b.dataset.go)[1] }
    node.toggleAttribute('data-scope', zooms[zoom] < 10)
  })
  if (!full) sample()
  tell()
  $('#area').value = area
  $('#areaNote').hidden = !area
  aimed()
}
// 見る人が選び直したとき。開いただけなら update だけを使い、アドレスと題は、そのページのままにする。
function changed() { update(); saveUrl(); say() }

// 見る向きが変わったときの表示と、描き直し。
function aimed() {
  nodes.forEach((node, i) => { $('.ahead', node).hidden = !aims[i].yaw && !aims[i].pitch })
  const { eye } = views[active]
  showMap(variant === 'c' ? seats : [seats[0]], variant === 'c' ? active : 0, chosenArea(), Math.atan2(-eye.y, -eye.x) - aims[active].yaw, zooms[zoom])
  shown().forEach(show)
  window.__seatView = { ...views[0], area, variant, zoom, fov: zooms[zoom], aim: aims[0], active, other: variant === 'c' ? views[1] : null }
  fit()   // 「正面に戻す」が、広げた図の裏に出ることがある
}

// ---- 描く。目の位置と画角は、いまの席と見え方へ、すべるように近づける。遠い席や、となりの階へは、床や屋根を突き抜けないように、前の眺めと重ねて替える。
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, cams = [{}, {}], shown = () => variant === 'c' ? [0, 1] : [0]
let draw, sceneReady, full = false
function show(i) {
  const cam = cams[i], { eye } = views[i], fov = zooms[zoom], tier = tierOf(stadium, seats[i])
  if (calm || !full || cam.tier !== tier || distance(cam.eye, eye) > 12) { if (full && cam.eye && !calm) fade(canvases[i]); Object.assign(cam, { eye, fov, tier, busy: 0 }); return paint(i) }
  if (!cam.busy) { cam.busy = performance.now(); requestAnimationFrame(now => glide(i, now)) }
}
// いまの眺めの写しを上に残して、消していく。続けて移るときは、1枚だけ残す。
function fade(canvas) {
  if ($('.old', canvas.parentNode)) return
  const old = Object.assign(document.createElement('canvas'), { className: 'old', width: canvas.width, height: canvas.height })
  old.getContext('2d').drawImage(canvas, 0, 0); canvas.after(old)
  old.animate({ opacity: [1, 0] }, { duration: 320, easing: 'ease-out' }).onfinish = () => old.remove()
}
function glide(i, now) {
  const cam = cams[i], { eye } = views[i], fov = zooms[zoom], k = 1 - Math.exp(-Math.max(8, now - cam.busy) / 75)
  if (!cam.busy) return
  cam.busy = now
  if (distance(cam.eye, eye) < 0.02 && Math.abs(Math.log(cam.fov / fov)) < 0.01) { Object.assign(cam, { eye, fov, busy: 0 }); return paint(i) }
  cam.eye = Object.fromEntries(['x', 'y', 'z'].map(a => [a, cam.eye[a] + (eye[a] - cam.eye[a]) * k])); cam.fov *= (fov / cam.fov) ** k
  paint(i, true)
  requestAnimationFrame(next => glide(i, next))
}
function paint(i, fast = false) {
  const cam = cams[i], { eye, fov } = cam, aim = aims[i], canvas = canvases[i]
  if (!draw || !eye) return
  let still = null
  if (!fast) {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    still = [eye.x, eye.y, eye.z, fov, aim.yaw, aim.pitch, lit, w, h, window.devicePixelRatio]
    if (cam.still && still.every((v, j) => Object.is(v, cam.still[j]))) return
  }
  cam.still = null
  draw(canvas, eye, fov, aim, { fast })
  cam.still = still
}

function lookAround(canvas, i) {
  let from = null, frame, rest
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); from = { x: e.clientX, y: e.clientY, ...aims[i] }; if (active !== i) { active = i; aimed() } })
  canvas.addEventListener('pointermove', e => {
    if (!from) return
    const k = zooms[zoom] * Math.PI / 180 / canvas.clientWidth
    aims[i] = { yaw: from.yaw + (e.clientX - from.x) * k, pitch: within(from.pitch + (e.clientY - from.y) * k, -1.5, 1.5) }
    document.body.dataset.turned = ''
    cancelAnimationFrame(frame); clearTimeout(rest)
    frame = requestAnimationFrame(() => { paint(i, full); rest = setTimeout(() => paint(i), 120) })
  })
  canvas.addEventListener('lostpointercapture', () => { if (!from) return; const turned = from.yaw !== aims[i].yaw || from.pitch !== aims[i].pitch; from = null; if (turned) { aimed(); saveUrl() } })
}

// 押し続けると、続けて動く。act(押し続けているか) は、動けたら true。
function hold(node, act) {
  let wait, repeat
  const stop = () => { clearTimeout(wait); clearInterval(repeat) }
  node.addEventListener('pointerdown', e => { if (e.button) return; act(false); stop(); wait = setTimeout(() => { repeat = setInterval(() => act(true) || stop(), 120) }, 350) })
  for (const end of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) node.addEventListener(end, stop)
  node.addEventListener('click', e => { if (!e.detail) act(false) })   // キーボードの Enter と Space
  node.addEventListener('contextmenu', e => e.preventDefault())
}

const arranged = () => press('variant', variant === 'c' ? 'c' : spread() ? 'b' : 'a')
// 広げた図の大きさ。欄と注が取る高さは、日や席種を選ぶと変わるので、測って残りを図に渡す。図の下に隠れた物へは、キーで移らせない。
let opened = false
function fit() {
  const open = spread(), box = $('.mapBox')
  if (!open && !opened) return
  opened = open
  if (open) html.style.setProperty('--rest', box.scrollHeight - $('.map').offsetHeight + parseFloat(getComputedStyle(box).bottom) + 10 + 'px')
  const over = open && box.getBoundingClientRect()
  // 真ん中が画面の外にある物も、キーで移ると図の裏まで送られてくるので、同じにする。見える所まで送れば、また押せる。
  for (const n of all('.move button,.seat label,.zoom button,.ahead,#share,h1,footer a,nav button')) { const r = over && n.getBoundingClientRect(), x = r && r.x + r.width / 2, y = r && r.y + r.height / 2; n.inert = !!r && (y <= 0 || y >= innerHeight || x > over.left - 1 && x < over.right + 1 && y > over.top - 1 && y < over.bottom + 1) }   // 1px は、画素に丸めた分
  // 眺めは、少しでも見えていれば、引いて見回せる。まるごと隠れたときだけ、キーを止める。
  for (const c of canvases) { const r = over && c.getBoundingClientRect(), top = r && Math.max(0, r.top), bottom = r && Math.min(innerHeight, r.bottom); c.inert = !!r && (bottom <= top || r.left >= over.left - 1 && r.right <= over.right + 1 && top >= over.top - 1 && bottom <= over.bottom + 1) }
}

// 座席図を、広げるか、小さくしまう。押した人の手元に、次に押す所を渡す。しまっている間は、中の印に、キーも読み上げも届かせない。
const spread = () => document.body.hasAttribute('data-map')
function unfold(open, by) {
  document.body.toggleAttribute('data-map', open); $('#mapOpen').setAttribute('aria-expanded', open); $('.map').inert = !open
  arranged(); fit()
  if (!by) return
  const to = $(open ? '#mapClose' : '#mapOpen'); to.focus({ preventScroll: true })
  if (!open) to.scrollIntoView({ block: 'nearest', inline: 'nearest' })   // 開いている間に送られて、しまった図が画面の外にあるとき
}

function controls() {
  $('#mapOpen').onclick = () => unfold(true, true); $('.map').inert = true
  addEventListener('scroll', fit, { passive: true })
  $('.mapBox').onanimationend = fit   // 開く動きの間は、図が少しずれた所にある
  // 2席くらべでは、キーで選んだ印の席が、矢印キーで動く。
  all('.me').forEach((mark, i) => mark.addEventListener('focus', () => { if (active !== i) { active = i; aimed() } }))
  $('#mapClose').onclick = () => unfold(false, true)
  addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && spread() && !$('dialog[open]') && !html.dataset.from) unfold(false, true) })
  const selectBlock = (i, block) => sit(i, { block, row: stadium.rowOnSelect?.[block] ?? seats[i].row, t: 0.5 })
  const other = $('#stadiumPick select')
  other.innerHTML = Object.entries(names).map(([key, name]) => `<option value="${key}">${name}</option>`).join('')
  other.value = stadium.id
  other.onfocus = () => { if (full && canFly()) import('./flight.js').then(m => m.load(art)).catch(() => {}) }   // 選んでいる間に、映像の絵を読んでおく
  // 戻ってきたときに同じ物をまた選べるように、欄は今のスタジアムに直してから移る。
  other.onchange = async () => {
    const next = other.value, to = stadiumUrl(next); other.value = stadium.id
    // 途中で飛ばされたら、移った先でも映像を流さない（stadium.html が #direct を見る）。
    if (full && canFly() && !blind()) {
      const reel = await flight()
      if (!reel || await reel.lift(draw, sight(), frame, art, [stadium.id, next]).catch(console.warn)) to.hash = 'direct'
    }
    location.assign(to)
  }
  $('#areaPick').firstChild.data = areaWord(stadium)
  $('#area').innerHTML = '<option value="">すべて</option>' + areas.map(a => `<option>${a.name}</option>`).join('')
  $('#area').onchange = e => {
    area = e.target.value
    const chosen = chosenArea(), seat = seats[0]
    if (!chosen || inArea(chosen, seat)) return changed()
    const block = chosen.blocks.includes(seat.block) ? seat.block : chosen.blocks[0]
    if (!chosen.rows) return selectBlock(0, block)
    sit(0, chooseRow(stadium, seat, rowInArea(chosen, seat.row, block), block))
  }
  $('#day').value = day
  $('#kickoff').innerHTML = kickoffs.map(minute => `<option value="${minute}">${clock(minute)}</option>`).join(''); $('#kickoff').value = kickoff
  const relit = () => { missed = false; changed(); relight(); if (day) readTable() }
  $('#day').onchange = e => { const next = realDay(e.target.value); if (next !== day) { day = next; relit() } }   // 打ち込んでいる途中の、ありえない年は、まだ選んでいないのと同じに扱う
  $('#kickoff').onchange = e => { kickoff = Number(e.target.value); relit() }
  $('#noDay').onclick = () => { $('#day').value = day = ''; relit(); $('#day').focus({ preventScroll: true }) }
  for (const b of all('[data-variant]')) b.onclick = () => { variant = b.dataset.variant; active = 0; unfold(variant === 'b'); changed() }
  for (const b of all('[data-zoom]')) b.onclick = () => { zoom = b.dataset.zoom; changed() }
  nodes.forEach((node, i) => {
    $('select.code', node).onchange = e => selectBlock(i, e.target.value)
    $('select.row', node).onchange = e => sit(i, chooseRow(stadium, seats[i], Number(e.target.value)))
    for (const b of all('[data-go]', node)) hold(b, held => move(i, b.dataset.go, held))
    $('.ahead', node).onclick = () => { aims[i] = { yaw: 0, pitch: 0 }; aimed(); saveUrl() }
    lookAround(canvases[i], i)
  })
  addEventListener('keydown', e => {
    const go = { ArrowUp: 'front', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]
    if (!go || e.defaultPrevented || (html.dataset.from && !$('#flight').inert) || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('select,input,dialog')) return   // 移動の映像の間は、飛ばすだけにする
    e.preventDefault(); move(active, go, e.repeat)
  })
  let request = 0
  $('#share').onclick = async () => {
    const turn = ++request, i = active, seat = seats[i]
    const category = inArea(chosenArea(), seat) ? area : '', exact = seatUrl(i, category && { area: category })
    const code = rowsOf(stadium, seat.block).length > 1 ? seat.block : undefined
    const url = (code ? pageUrl(code) : stadiumUrl(stadium.id)).href
    const detail = {
      url: exact.href, category, text: seatText(stadium, seat), when: day && `${day.replaceAll('-', '/')} ${clock(kickoff)}`,
      seat, eye: views[i].eye, fov: zooms[zoom], aim: { ...aims[i] }, look: lookNow()
    }
    const { openShare, blockView } = await import('./share.js').catch(again)
    if (turn !== request) return
    openShare({ stadium, sceneReady, overview: { url, ...blockView(stadium, code, category), look: {} }, detail })
  }
}

// ---- 部品が読めなかったとき。開いている間に新しい版が公開されると、前の版の部品は無くなる。同じ席のアドレスで開き直せば、新しい版になる。
function again() { location.reload(); return new Promise(() => {}) }

// ---- 開いてから、3Dができるまで。席を選ぶ所は先に使えるようにして、眺めには見本の絵を出しておく。ほかのページから移ってきたときは、その間に移動の映像を流す。
const sight = () => ({ eye: views[0].eye, fov: zooms[zoom], aim: aims[0] }), frame = () => $('.frame').getBoundingClientRect(), art = name => new URL(`fly/${name}.webp`, site).href
const flight = (skip = new Promise(done => setTimeout(done, flightWait()))) => Promise.race([import('./flight.js'), skip]).catch(console.warn)
async function scene() {
  const reel = html.dataset.from && await flight(flightSkipped), { from } = html.dataset
  if (from && !reel) { delete html.dataset.from; $('#flight').replaceChildren() }
  const trip = reel && from && reel.fly({ from, to: stadium.id, art, frame })
  if (!look.light) stadium.detail?.().catch(() => {})   // 先に読み込み始めておく。読めなかったときのことは、下の ready で分かる
  const [{ createScene }] = await Promise.all([import('./scene.js'), trip?.started])
  // WebGL が使えない端末でも、席は選べる。
  try { made = createScene(stadium) } catch (error) { console.warn(error); document.body.classList.add('no3d'); trip?.stop(); return update() }
  const whole = !look.light && await made.ready?.(JSON.parse(lit = JSON.stringify(lookNow())), sight().eye, trip?.covered).then(() => true, console.warn)
  if (!whole) made.light((await stadium.light()).createLight)
  made.onRestore(() => {
    for (const cam of cams) cam.still = null
    shown().forEach(i => paint(i))
  })
  draw = made; full = !!whole
  document.body.dataset.scene = full ? 'full' : 'light'
  document.body.dataset.time = JSON.parse(lit).time ?? 'day'
  shown().forEach(i => paint(i)); relight()
  return trip
}

try {
  showMap = buildMap($('.map'), stadium, (seat, i) => sit(i, seat), block => pageUrl(block).href)
  controls()
  update()
  document.body.dataset.ready = ''
  const resize = new ResizeObserver(() => { below(); fit(); shown().forEach(i => paint(i)) })
  canvases.forEach((c, i) => {
    resize.observe(c.parentNode)   // 3Dを描けない端末では canvas が消えるので、枠を見る
    c.addEventListener('contextrestored', () => { cams[i].still = null; paint(i) })
  })
  if (day) readTable()
  sceneReady = scene().then(async trip => {
    readTable()
    await trip?.land(draw, sight())
    $('#loading').hidden = true
    return draw
  }).catch(broken)
} catch (error) { broken(error) }
