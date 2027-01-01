// 日なた・日かげと屋根の表（web/sky/<id>.json。scripts/sky.mjs が作る）が、3Dの面と合っているかを確かめる。3Dの形を変えて表を作り直していないと、ここで落ちる。
//   node scripts/check-sky.mjs id [--list]（--list は、答えが違った席を全部並べる）
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { facing, places, stadiums } from '../web/stadiums/index.js'
import { course, openTable, shelter, sunAt, sunny, sunset } from '../web/src/sun.js'
import { solids } from '../tools/shared/rays.mjs'
import { finish, name, report, seatsOf } from '../tools/shared/seats.mjs'

const [id] = process.argv.slice(2), { default: stadium } = await stadiums[id](), rad = Math.PI / 180, clock = minute => `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`, turned = (a, b) => Math.abs((a - b + 540) % 360 - 180)
const text = readFileSync(new URL(`../web/sky/${id}.json`, import.meta.url), 'utf8'), size = gzipSync(text).length / 1024, table = openTable(stadium, JSON.parse(text)), place = places[id]
report('表の重さが、圧縮して 60 KB まで', size > 60 ? [`${size.toFixed(1)} KB`] : [], `${size.toFixed(1)} KB`)

const tokyo = [35.6581, 139.7414], off = []
for (const [date, rise, east, noon, high, fall, west] of [['2026-03-07', 364, 96.0, 712, 49.0, 1061, 264.2], ['2026-06-01', 267, 61.9, 699, 76.4, 1131, 298.3], ['2026-06-21', 265, 60.0, 703, 77.8, 1140, 300.0], ['2026-12-22', 407, 118.6, 699, 30.9, 992, 241.4]]) {
  const near = (what, a, b, most) => { if (!(turned(a, b) <= most)) off.push(`${date} の${what} ${a.toFixed(2)}（${b} のはず）`) }, [dawn, mid, dusk] = [rise, noon, fall].map(minute => sunAt(date, minute, tokyo))
  near('日の出の方位', dawn.azimuth, east, 0.5); near('日の出の高さ', dawn.altitude, -0.25, 0.5); near('南中の高さ', mid.altitude, high, 0.5); if (high < 60) near('南中の方位', mid.azimuth, 180, 0.5)
  near('日の入りの方位', dusk.azimuth, west, 0.5); near('日の入りの高さ', dusk.altitude, -0.25, 0.5); near('日の入りの時刻', sunset(date, tokyo), fall, 1)
}
report('太陽の場所が、基準値から 0.5 度以内', off)

// 2. でたらめに選んだ席と日時で、目からまっすぐ太陽へ線を引いた答えと比べる。表を作る道具と違い、線は1本だけなので、細い手すりや柱に当たった分は、違う答えに数わる。solid.mjs が slim に挙げた席の間の柱だけは、表と同じく通り抜けさせて、その影に入った回数を別に出す。
const { cast, hit } = await solids(id), seats = seatsOf(stadium); let seed = 20261224
const random = n => { seed = seed * 48271 % 2147483647; return Math.floor(seed / 2147483647 * n) }, line = (eye, turn, high, far, any) => cast(eye, Math.cos(turn) * Math.cos(high * rad), Math.sin(turn) * Math.cos(high * rad), Math.sin(high * rad), far, any)
const pitched = azimuth => (azimuth - facing[id]) * rad, direct = (eye, { azimuth, altitude }, any = 3) => !line(eye, pitched(azimuth), altitude, 1e4, any)
// 太陽の見かけの半径は 0.27 度。境目がそれより近い所は、日が半分だけ当たっていて、日なたとも日かげとも言えるので、違う答えに数えない。
const tries = 5000, wrong = []; let lit = 0, half = 0, posts = 0
for (let n = 0; n < tries;) {
  const seat = seats[random(seats.length)], date = new Date(Date.UTC(2027, 0, 1 + random(365))).toISOString().slice(0, 10), minute = 240 + random(960), sun = sunAt(date, minute, place)
  if (sun.altitude < 5) continue
  const real = direct(seat.eye, sun), by = real ? '' : hit.name; n++; lit += real; posts += real && !direct(seat.eye, sun, 1)
  if (sunny(table, seat, sun) === real) continue
  // 日なたと日かげの境目まで、あと何度か。まわりの8つの向きで、答えが変わる所を探す。
  let gap = 0.25; const flips = r => [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].some(([a, b]) => direct(seat.eye, { azimuth: sun.azimuth + a * r / Math.cos(sun.altitude * rad), altitude: Math.min(89, sun.altitude + b * r) }) !== real)
  while (gap < 10 && !flips(gap)) gap += 0.25
  if (gap === 0.25) { half++; continue }
  wrong.push({ gap, text: `${name(seat)} ${date} ${clock(minute)}（方位 ${sun.azimuth.toFixed(0)}度 高さ ${sun.altitude.toFixed(0)}度）は${real ? '日なた' : `日かげ（${by}）`}のはず。境目まで ${gap.toFixed(2)} 度` })
}
wrong.sort((a, b) => b.gap - a.gap)
const share = (bad, all) => (100 - bad / all * 100).toFixed(2) + '%', most = n => process.argv.includes('--list') ? n : 3
report('日なたか日かげかが、じかに引いた線と 98% 以上合う', wrong.length > tries * 0.02 ? [share(wrong.length, tries)] : [], `${tries} 回のうち ${share(wrong.length, tries)}（日なたは ${(lit / tries * 100).toFixed(0)}%）。境目から2度より離れて違う物は ${wrong.filter(w => w.gap > 2).length} 回。境目の上で、数えなかった物は ${half} 回${posts ? `。表で数えない、席の間の柱の影に入っていたのは ${posts} 回` : ''}`)
for (const w of wrong.slice(0, most(wrong.length))) console.log('  ' + w.text)

// 3. 画面に出る「14:00 日なた → 15:10 日かげ」。試合の間のでたらめな時刻で、じかに引いた線と比べる。10分ごとに見て、短い変わり目を省いた分と、日の低い夕方の分だけ、上より甘くする。日かげの席は、日が沈んでも「日かげ」のままにしてある。
const games = 3000, misread = []; let nights = 0
for (let n = 0; n < games; n++) {
  const seat = seats[random(seats.length)], date = new Date(Date.UTC(2027, 0, 1 + random(365))).toISOString().slice(0, 10), kickoff = 540 + random(23) * 30, minute = kickoff + random(121), list = course(table, seat, date, kickoff, place)
  const said = list.findLast(c => c.at <= minute).state, real = minute >= sunset(date, place) ? 'set' : direct(seat.eye, sunAt(date, minute, place)) ? 'sun' : 'shade'; nights += real === 'set'
  if (list[0].at !== kickoff || list.some((c, i) => i && (c.at <= list[i - 1].at || c.state === list[i - 1].state)) || (real === 'sun') !== (said === 'sun') || said === 'set' && real !== 'set') misread.push(`${name(seat)} ${date} ${clock(minute)}（${clock(kickoff)}開始）は ${real} のはずが ${list.map(c => clock(c.at) + ' ' + c.state).join('、')}`)
}
report('試合の間の移り変わりが、じかに引いた線と 95% 以上合う', misread.length > games * 0.05 ? [share(misread.length, games), ...misread] : [], `${games} 回のうち ${share(misread.length, games)}（日の入り後は ${(nights / games * 100).toFixed(0)}%）`)
for (const text of misread.slice(0, most(misread.length))) console.log('  ' + text)

// 4. 屋根。真上と、30度かたむけた16の向きへ線を引く。ガラスの屋根も、屋根に数える。
const roofs = Array(3).fill(0), leaks = [], words = ['屋根なし', '屋根の端', '屋根の下'], checked = 5000
for (let n = 0; n < checked; n++) {
  const seat = seats[random(seats.length)], real = !line(seat.eye, 0, 90, 1e4, 4) ? 0 : Array.from({ length: 16 }, (_, i) => i * 22.5 * rad).some(turn => !line(seat.eye, turn, 60, 1e4, 4)) ? 1 : 2, said = shelter(table, seat)
  roofs[real]++; if (said !== real) leaks.push(`${name(seat)} は${words[real]}のはずが、${words[said]}`)
}
report('屋根の答えが、じかに引いた線と 98% 以上合う', leaks.length > checked * 0.02 ? [share(leaks.length, checked), ...leaks] : [], `${checked} 席のうち ${share(leaks.length, checked)}。${words.map((word, i) => `${word} ${(roofs[i] / checked * 100).toFixed(0)}%`).join('、')}`)
for (const text of leaks.slice(0, most(leaks.length))) console.log('  ' + text)

if (id === 'kokuritsu') {
  const seen = { 131: 24, 134: 24, 137: 24, 139: 24, 142: 0, 144: 0, 237: 8, 238: 9, 239: 8, 240: 8, 241: 9, 242: 8, 243: 8, 244: 6, 245: 4, 246: 3, 247: 0, 250: 0, 253: 0 }, sun = sunAt('2022-06-25', 924, place)
  const read = Object.entries(seen).map(([block, last]) => { const rows = stadium.rows(block, 0.5), first = rows.findIndex(row => !sunny(table, { block, row, t: 0.5 }, sun)); return { block, last, said: first < 0 ? rows.at(-1) : first ? rows[first - 1] : 0 } })
  report('写真に写った日なたの列と、1列より大きく違わない', read.filter(r => Math.abs(r.said - r.last) > 1).map(r => `${r.block}ブロックは${r.last}列目までのはずが、${r.said}列目まで`), `${read.length} ブロック`)
}
finish()
