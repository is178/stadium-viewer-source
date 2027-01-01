import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { facing, names, places, stadiums } from '../web/stadiums/index.js'
import { PITCH } from '../web/src/field.js'
import { seatOn } from '../web/src/map.js'
import { next, rowsOf, seatIn, toRight } from '../web/src/steps.js'
import { openTable, shelter, sunny } from '../web/src/sun.js'
import { seatText } from '../web/src/words.js'
import { bare } from './bare.mjs'

const web = name => new URL('../web/' + name, import.meta.url), [entrance, screen, style] = ['index.html', 'stadium.html', 'style.css'].map(name => readFileSync(web(name), 'utf8'))
const turned = JSON.parse(readFileSync(new URL('../tools/earth/turned.json', import.meta.url), 'utf8'))
const ids = process.argv.slice(2), failures = [], comers = screen.match(/stadium=\)\(([a-z|]+)\)/)?.[1].split('|') ?? []
// トップページの背景（scripts/hero.mjs）は、一覧の全部のスタジアムを回る。
const hero = JSON.parse(readFileSync(web('top/hero.json'), 'utf8')).stadiums.map(s => s.id)
if (hero.join() !== Object.keys(names).join()) failures.push(`トップページの背景（web/top/hero.json）が、一覧のスタジアムと違う。scripts/hero.mjs の seats に足して作り直す: ${hero}`)
// 移動の映像の地図（web/src/flight.js の MAPS）。[名前, 一辺（km）, 中心の緯度, 経度]。
const maps = [...readFileSync(web('src/flight.js'), 'utf8').matchAll(/^  (\w+): \[(\d+), ([\d.]+), ([\d.]+)\]/gm)].map(([, name, ...numbers]) => [name, ...numbers.map(Number)]), sides = [...new Set(maps.map(([, side]) => side))]
const km = ([lat, lon], [lat2, lon2]) => Math.hypot(lat - lat2, (lon - lon2) * Math.cos((lat + lat2) * Math.PI / 360)) * 111.2
const programs = dir => readdirSync(web(dir)).filter(name => /\.js$/.test(name)).map(name => [name, readFileSync(web(`${dir}/${name}`), 'utf8')])
const exact = dir => programs(dir).filter(([, text]) => /\bv[A-Z]\w*(\.\w+)? *[!=]= /.test(text)).map(([name]) => `web/${dir}/${name} が、画素へ渡した値を == で比べている。範囲で比べる（abs(vKind - 1.) < .5 など）`)
failures.push(...exact('src/detail'))
const finite = p => p.every(Number.isFinite), apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const inside = ([x, y], line) => line.reduce((odd, [ax, ay], i) => { const [bx, by] = line.at(i - 1); return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !odd : odd }, false)

for (const key of ids.length ? ids : Object.keys(stadiums)) {
  const { default: s } = await import(`../web/stadiums/${key}/index.js`), codes = s.blocks.map(b => b.code), known = new Set(codes), before = failures.length
  const check = (ok, text) => { if (!ok) failures.push(`${key}: ${text}`) }, unique = list => new Set(list).size === list.length

  check(s.id === key && !!s.name, 'id か名前が無い')
  check(/^[\p{L}\p{N}_]+$/u.test(s.tag ?? s.name), `ハッシュタグ #${s.tag ?? s.name} に、使えない記号がある（tag を書く）`)
  check(names[key] === s.name && entrance.replace(/<\/?(small|wbr|img)[^>]*>/g, '').includes(`href="./stadium.html?stadium=${key}"><b>${s.name}</b>`), `一覧（web/stadiums/index.js の names）かトップページ（web/index.html）に、${s.name} が無い`)
  check(entrance.includes(`href="./stadium.html?stadium=${key}"><img src="./top/${key}.webp"`) && existsSync(new URL(`../web/top/${key}.webp`, import.meta.url)), `トップページの一覧の絵 web/top/${key}.webp が無いか、別の会場の絵になっている（node scripts/cards.mjs ${key} で作る）`)
  check(places[key]?.length === 2 && places[key].every(Number.isFinite), '緯度と経度（web/stadiums/index.js の places）が無い')
  check(Number.isFinite(facing[key]), 'ピッチの向き（web/stadiums/index.js の facing）が無い')
  // 日なた・日かげと屋根の表。中身が3Dと合うかは、scripts/check-sky.mjs が見る。
  try {
    const table = openTable(s, JSON.parse(readFileSync(web(`sky/${key}.json`), 'utf8')))
    for (const block of codes) for (const row of rowsOf(s, block)) for (const t of [0, 0.5, 1]) check([0, 1, 2].includes(shelter(table, { block, row, t })) && typeof sunny(table, { block, row, t }, { azimuth: 200, altitude: 30 }) === 'boolean', `日ざしの表に、${block} ${row}列が無い`)
  } catch (error) { check(false, `日ざしの表（web/sky/${key}.json）が使えない（node scripts/sky.mjs ${key} で作る）: ${error.message}`) }
  // 地図は、端へ行くほど透ける。真ん中から一辺の4割の所で、半分の濃さになる。
  for (const side of places[key] ? sides : []) {
    const [name, , ...centre] = maps.filter(m => m[1] === side).sort((x, y) => km(x.slice(2), places[key]) - km(y.slice(2), places[key]))[0], off = km(centre, places[key])
    check(off < side * 0.4, `移動の映像の、一辺 ${side} km の地図に入らない（いちばん近い web/fly/${name}.webp の真ん中から ${off.toFixed(0)} km）。地図の絵を1枚足し、web/src/flight.js の MAPS に書く（作り方は tools/earth/README.md）`)
    check(side === 3600 || ['honshu', 'bay'].includes(name) || new RegExp(`\\b${key}: \\[[^\\]]*'${name}'`).test(entrance), `web/index.html の先読み（far）に、${key} の地図 ${name} が無い`)
  }
  check(comers.includes(key), 'web/stadium.html に直接書いてある、スタジアムの id の一覧に無い')
  check([key, key + '-pitch'].every(name => turned[name] === (s.eye({ ...s.first, t: 0.5 }).y > 0)), `移動の映像の絵の向きが、最初に開く席の側と合わない。web/stadiums/${key}/index.js の first を、tools/earth/turned.json に記録した絵の向きに合わせる（true なら目の位置の y が正、false なら 0 以下）`)
  for (const file of [`fly/${key}.webp`, `fly/${key}-pitch.webp`]) check(existsSync(web(file)), `web/${file} が無い（tools/earth/ で作る）`)
  failures.push(...exact(`stadiums/${key}`))
  const file = programs(`stadiums/${key}`).map(([, text]) => text.match(/data\/[\w-]+\.json/)?.[0]).find(Boolean), data = JSON.parse(readFileSync(new URL('../' + file, import.meta.url), 'utf8')), dims = Object.entries(data.dims)
  try { bare(data) } catch (error) { check(false, `${file} の ${error.message}`) }
  const guesses = dims.filter(([, v]) => v.basis === 'estimated').map(([what]) => what)
  check(unique(codes) && unique(s.blocks.map(b => b.slug)), 'ブロックの番号か、アドレスの名前が重なっている')
  for (const b of s.blocks) check(/^[a-z0-9-]+$/.test(b.slug) && !!b.name && b.stand in s.stands && [1, 2, 3, 4].includes(b.tier), `${b.code} の、アドレスの名前・名前・スタンド・階のどれかが違う`)
  for (const stand in s.stands) check(s.blocks.some(b => b.stand === stand), `${stand} にブロックが無い`)
  check(s.areas.length > 0 && unique(s.areas.map(a => a.name)) && s.areas.every(a => a.blocks.length && a.blocks.every(code => known.has(code))), '席種が重なっているか、無いブロックを指している')
  check(!data.ticket_areas.link && !s.areaLink, '外部の席割図へのリンクが残っている')
  check(['home', 'away'].every(side => Number.isInteger(s.kit?.[side])) && Object.values(s.kit).every(c => c >= 0 && c <= 0xffffff), '服の色（kit の home と away）が無い')
  for (const { block, row } of [s.first, s.cover ?? s.first]) check(known.has(block) && s.rows(block, 0.5).includes(row), `最初の席 ${block} ${row} が無い`)

  // 呼び名（シェアの文、席の札）だけで、どのブロックの席かが分かる。
  const called = new Map(), same = []
  for (const block of codes) for (const row of rowsOf(s, block)) for (const t of [0, 0.5, 1]) { const text = seatText(s, seatIn(s, { block, row, t })), other = called.get(text); if (other && other !== block) same.push(`${text}（${other} と ${block}）`); called.set(text, block) }
  check(!same.length, `別のブロックの席と同じ呼び名が ${same.length} ある。番号がブロックごとに1から始まるなら、そのブロックに restarts: true を書く: ${same[0]}`)

  let seats = 0, far = 0, moves = 0
  for (const { code, stand } of s.blocks) {
    check(s.rows(code, 0.5).includes(s.openRow(code)), `${code} を選んだときに座る ${s.openRow(code)} 列目が無い`)
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const rows = s.rows(code, t), eyes = rows.map(row => s.eye({ block: code, row, t })), [deepX, deepY] = ['x', 'y'].map(k => eyes.at(-1)[k] - eyes[0][k]), deep = Math.hypot(deepX, deepY)
      check(rows.length > 0 && rows.every((row, i) => Number.isInteger(row) && (!i || row > rows[i - 1])), `${code} t=${t} の列が、前から順に並んでいない: ${rows}`)
      eyes.forEach(({ x, y, z }, i) => {
        const name = `${code} ${rows[i]}列 t=${t}`; seats++; far = Math.max(far, Math.hypot(x, y, z))
        check(finite([x, y, z]) && z > 0 && z < 60 && (Math.abs(x) > PITCH.length / 2 || Math.abs(y) > PITCH.width / 2), `${name} の目の位置が、客席に無い: ${[x, y, z]}`)
        check(stand !== 'main' || y < 0, `${name} が、メインスタンドの側に無い`); check(stand !== 'back' || y > 0, `${name} が、バックスタンドの側に無い`)
        // 前の列より後ろで、低くない。目の位置は、通路や出入口をよけて横へ寄ることがあるので、最前列から最後の列へ向かう向きで比べる。
        if (i) check(z >= eyes[i - 1].z - 1e-6 && ((x - eyes[i - 1].x) * deepX + (y - eyes[i - 1].y) * deepY) / deep > -1, `${name} が、前の列より後ろに無い`)
        // 座席図の点と席が、行って戻って同じになる。
        const seat = { block: code, row: rows[i], t }, point = s.map.place(seat), back = s.map.at(point, true)
        check(finite(point) && s.map.size.every((half, k) => Math.abs(point[k]) <= half), `${name} が、座席図の外にある: ${point}`)
        check(back && s.eye(back) && apart(s.eye(back), eyes[i]) < 1.2, `${name} を座席図で押すと、${back?.block} ${back?.row}列 t=${back?.t?.toFixed(2)} になる`)
      })
    }
    // t は、座って右の端が 0、左の端が 1。width は、t の 0 から 1 までの長さ。ブロックの一部にしか席の無い列では、席の端から端より長い。
    for (const row of rowsOf(s, code)) {
      const right = s.eye({ block: code, row, t: 0 }), left = s.eye({ block: code, row, t: 1 }), wide = s.width(code, row)
      check(toRight(right, left) < 0, `${code} ${row}列は、t が 1 の端が左に無い`)
      check(wide > 0.4 && wide > apart(right, left) - 3, `${code} ${row}列の幅が ${wide?.toFixed(1)} m なのに、端から端は ${apart(right, left).toFixed(1)} m`)
      // 左右のボタンは、どの列のどこから押しても、押した側の席へ動く。1回は 2 m ほどで、width が違うと、その長さも違ってくる。
      for (const [go, way] of [['left', -1], ['right', 1]]) {
        const side = way < 0 ? '左' : '右', paces = []
        let from = seatIn(s, { block: code, row, t: way < 0 ? 0 : 1 }), to = next(s, from, go), n = 0
        for (; to && n < 200; n++) {
          const a = s.eye(from), b = s.eye(to)
          check(toRight(a, b) * way > 0, `${code} ${from.row}列 t=${from.t.toFixed(2)} から${side}へ押すと、逆の側の ${to.block} ${to.row}列へ動く`)
          if (to.block !== code) break
          if (to.row === from.row) paces.push(apart(a, b))
          from = to; to = next(s, from, go)
        }
        const pace = paces.sort((a, b) => a - b)[paces.length - 1 >> 1]; moves += n
        check(n < 200, `${code} ${row}列から${side}へ押し続けても、端に着かない`)
        check(paces.length < 4 || pace > 1 && pace < 3.5, `${code} ${row}列で${side}へ押すと、1回に ${pace?.toFixed(1)} m ずつ動く（2 m ほどのはず）`)
      }
    }
    for (const way of [1, -1]) {
      const other = s.beside(code, way)
      if (other === null) continue
      check(known.has(other) && s.beside(other, -way) === code, `${code} のとなりの ${other} から、戻れない`)
      const [a, b] = [code, other].map(block => s.eye({ block, row: s.openRow(block), t: 0.5 }))
      check(toRight(a, b) * way < 0, `${code} の${way > 0 ? '左' : '右'}どなりの ${other} が、逆の側にある`)
    }
  }

  // 最後の列から後ろへ押すと上の階の最前列へ、そこから前へ押すと、元の席の近くへ戻る。いちばん下の最前列と、そのスタンドのいちばん上の最後の列では、止まる。
  const tierOf = seat => s.blocks.find(b => b.code === seat.block).tier; let climbs = 0, off = 0
  for (const { code, tier, stand } of s.blocks) for (const t of [0.05, 0.5, 0.95]) {
    const rows = s.rows(code, t), last = { block: code, row: rows.at(-1), t }, up = next(s, last, 'back'), down = next(s, { block: code, row: rows[0], t }, 'front'), top = tier === Math.max(...s.blocks.filter(b => b.stand === stand).map(b => b.tier))
    if (top) check(up === null, `${code} t=${t} の最後の列で止まらない`)
    if (tier === 1) check(down === null, `${code} t=${t} の最前列で止まらない`)
    if (top) continue
    if (!up) { check(false, `${code} t=${t} の最後の列から、上の階へ行けない`); continue }
    const back = next(s, up, 'front'); climbs++
    check(tierOf(up) > tier && up.row === s.rows(up.block, up.t)[0] && back && tierOf(back) === tier && back.row === s.rows(back.block, back.t).at(-1), `${code} t=${t} から上の階へ行って戻ると、${up.block} ${up.row}列、${back?.block} ${back?.row}列になる`)
    if (back) off = Math.max(off, apart(s.eye(back), s.eye(last)))
  }
  check(off < 8, `上の階へ行って戻ると、元の席から ${off.toFixed(1)} m 離れる`)

  const { shapes, labels, size } = s.map
  check(shapes.length === codes.length && shapes.every(({ code, line, middle }) => known.has(code) && line.length > 2 && line.every(finite) && inside(middle, line)), '座席図の形が、ブロックと合わないか、番号を書く所が形の外にある')
  check(labels.every(({ text, at }) => text && finite(at) && at.every((v, i) => Math.abs(v) <= size[i])), '座席図の字が、図の外にある')
  check(s.map.at([0, 0]) === null && s.map.at([0, 0], true), 'ピッチの中央を押したときの答えが違う')
  // 色の付いた所は、どこを押しても、そばの席へ移る。席の無い通路を押したときも、止まらない。
  const dead = shapes.filter(({ line }) => { const [x, y] = [0, 1].map(i => line.map(p => p[i])), steps = v => Array.from({ length: Math.ceil(Math.max(...v) - Math.min(...v)) }, (_, i) => Math.min(...v) + i + 0.5)
    return steps(x).some(px => steps(y).some(py => { if (!inside([px, py], line)) return false; const seat = seatOn(s.map, [px, py]); return !seat || Math.hypot(...s.map.place(seat).map((v, i) => v - [px, py][i])) > 10 })) }).map(({ code }) => code)
  check(!dead.length, `座席図に、押してもそばの席へ移らない所がある: ${dead.slice(0, 5).join('、')}（${dead.length}ブロック）`)
  // スタンドの名前は、ピッチの縁と席に重ねない。字の高さは web/src/map.js と同じ。半角は2つで1字分。
  for (const { text, at: [x, y] } of s.map.labels) {
    const high = s.map.size[0] * 0.075, wide = high * text.replace(/[ -~]{2}/g, '_').length, spots = [-1, -0.5, 0, 0.5, 1].flatMap(i => [-1, 0, 1].map(j => [x + i * wide / 2, y + j * high * 0.44]))
    const on = spots.filter(p => Math.abs(p[0]) < PITCH.length / 2 && Math.abs(p[1]) < PITCH.width / 2).length
    check([0, spots.length].includes(on) && !s.map.shapes.some(({ line }) => spots.some(p => inside(p, line))), `座席図の「${text}」が、ピッチの縁か席に重なっている`)
  }
  check((s.far ?? 700) > far * 1.9, `向こう側まで描けない（far ${s.far}、いちばん遠い席は中央から ${far.toFixed(0)} m）`)

  // 軽い3D
  const group = (await s.light()).createLight(); let triangles = 0
  group.updateMatrixWorld(true)
  group.traverse(o => { const p = o.geometry?.attributes.position; if (!p) return; triangles += (o.geometry.index?.count ?? p.count) / 3; check(finite(Array.from(p.array)), '軽い3Dに、数でない点がある') })
  check(triangles > 500, `軽い3Dが ${triangles} 枚しかない`)
  if (s.detail) check(typeof (await s.detail()).createDetail === 'function', 'detail.js に createDetail が無い')
  if (failures.length === before) console.log(`${s.name}: ${codes.length} ブロック、${s.areas.length} 席種、${seats} か所の席、座席図、となりのつながり、左右の動き ${moves} 回、上の階への行き帰り ${climbs} 通り（ずれは ${off.toFixed(1)} m まで）、軽い3D ${Math.round(triangles)} 枚。寸法 ${dims.length} 個${guesses.length ? `のうち、推定のまま ${guesses.length} 個（${guesses.join('、')}）` : ''}`)
}
if (failures.length) { console.error(failures.slice(0, 30).join('\n')); console.error('FAIL', failures.length); process.exit(1) }
