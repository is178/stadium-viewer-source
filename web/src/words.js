import { rowsOf } from './steps.js'

export const site = 'この席、どう見える？'
// 題は、探す人が打つ言葉（スタジアムの名前、座席、見え方）で書き、検索結果で「非公式」まで見える長さにする（パソコンの Google は、全角30字ほどで切れる）。
// トップページ（スタジアムを選ぶ画面）の、題と説明文。list は全部のスタジアム。
export const topTitle = `${site} スタジアム座席の見え方を3Dで（非公式）`
export const topDescription = list => `サッカーのチケットを買う前に、座る席からの眺めを3Dで見ておけます。${list.map(s => s.name).join('、')}の座席図で席を選ぶと、ピッチがどう見えるかが分かります。全${list.reduce((n, s) => n + s.blocks.length, 0)}ブロック。ファンが作った非公式サイトです。`
// 階の呼び名。「2階」「後段」「2層」。スタンドだけの呼び名（tiers.main など）があれば、そちらを使う。
export const floor = (stadium, { stand, tier }) => stadium.tiers?.[stand]?.[tier] ?? stadium.tiers?.[tier] ?? tier + '階'
// 階を移るボタンの字。「2階へ」。2つの名前を並べた階（「テラス・VIP」）は、前の名前だけを書く。
export const toFloor = (stadium, block) => floor(stadium, block).split('・')[0] + 'へ'
export const where = (stadium, block) => stadium.stands[block.stand] + floor(stadium, block)
// スタンドと階ごとの、ブロックの一覧。[['メイン1階', [ブロック, …]], …]
export const groups = stadium => Object.keys(stadium.stands).flatMap(stand => [1, 2, 3, 4].map(tier => [where(stadium, { stand, tier }), stadium.blocks.filter(b => b.stand === stand && b.tier === tier)])).filter(([, list]) => list.length)
export const areaWord = stadium => stadium.areaWords?.label ?? '席種'
// 列の呼び名。チケットに「段」と書く会場は、rowWord に書く。
export const rowWord = stadium => stadium.rowWord ?? '列'
export const rowText = (stadium, row) => `${stadium.rowName?.(row) ?? row}${rowWord(stadium)}`
// 席の呼び名。「W13ブロック 16列」。全部の席に番号があるスタジアムでは「メイン前段 J列 112番」。番号がブロックごとに始まり直す所では「104ブロック 12列 9番」。
export function seatText(stadium, seat) {
  const block = stadium.blocks.find(b => b.code === seat.block), row = rowText(stadium, seat.row)
  return stadium.seatNumber ? `${block.restarts ? block.code + 'ブロック' : where(stadium, block)} ${row} ${stadium.seatNumber(seat)}番` : `${block.name} ${row}`
}
// ブロックの名前にスタンドと階が入っていなければ、かっこの中に足す。
const place = (stadium, block) => { const text = where(stadium, block); return block.name.startsWith(text) ? [] : [text] }
// 文字の幅。全角1字を1とする。大文字のアルファベットは、小文字より広い。
const wide = text => [...text].reduce((sum, c) => sum + (c < '\u0100' ? /[A-Z]/.test(c) ? 0.73 : 0.6 : 1), 0)
// 名前が長く、見出しの1行に「非公式」まで入らないか。入らなければ、「非公式」は2行目に置く（style.css の h1.long）。
export const long = stadium => wide(split(stadium)[0]) > 14.5
// 名前を、いまの呼び名と、括弧の中の正式の名前（無ければ空）に分ける。画面では、正式の名前を小さく、次の行に置く。
export const split = ({ name }) => { const [, now, formal = ''] = name.match(/^(.+?)(（.+）)?$/); return [now, formal] }
export const nameTag = stadium => { const [now, formal] = split(stadium); return now + (formal && `<i>${formal}</i>`) }
// 画面の見出し（2行）
export const heading = (stadium, block) => [stadium.name, block ? `${block.name}の見え方` : '座席の見え方']
// ブラウザのタブと、検索結果の題。スタジアムの名前の「 by 〇〇」は、「非公式」まで見えるように省く。
export function title(stadium, block) {
  // 「非公式」が検索結果でも見えるように、長すぎれば、ブロックの場所、括弧の中の正式の名前の順に省く。
  const name = stadium.name.replace(/ by [^（]+/, ''), short = name.replace(/（.+）$/, ''), fit = (...all) => all.find(text => wide(text) <= 26) ?? all.at(-1)
  if (!block) return fit(`${name} 座席の見え方を3Dで`, `${short} 座席の見え方を3Dで`) + '（非公式）'
  const seen = ` ${block.name}の見え方`, at = place(stadium, block).map(text => `（${text}）`).join('')
  return fit(name + seen + at, name + seen, short + seen + at, short + seen) + '｜非公式'
}
// 検索結果の説明文
export function description(stadium, block) {
  const end = 'ファンが作った非公式サイトです。'
  if (!block) {
    const floors = [...new Set(stadium.blocks.map(b => b.tier))].sort().map(tier => floor(stadium, { tier })).filter(Boolean)
    const level = floors.length ? floors.join(floors.length > 2 ? '・' : 'と') + 'の' : ''
    return `サッカーのチケットを買う前に、${stadium.name}${stadium.also ? `（${stadium.also}）` : ''}の座席からピッチがどう見えるかを3Dで確かめられます。${level}全${stadium.blocks.length}ブロック、${rowWord(stadium)}ごとの見え方と、双眼鏡で見たときの大きさが分かります。${end}`
  }
  const rows = rowsOf(stadium, block.code), areas = stadium.areas.filter(a => a.blocks.includes(block.code)).map(a => a.name)
  const [first, last] = [rows[0], rows.at(-1)].map(row => stadium.rowName?.(row) ?? row)
  return `${stadium.name}の${block.name}（${[...place(stadium, block), `${first}〜${last}${rowWord(stadium)}`].join('、')}）から、ピッチがどう見えるかを3Dで確かめられます。${areas.length ? `${areaWord(stadium)}の目安は${areas.join('・')}。` : ''}双眼鏡で見たときの大きさも分かります。${end}`
}
// シェアするときの文
export const shared = (stadium, name) => `${stadium.name} ${name}からの眺め`
