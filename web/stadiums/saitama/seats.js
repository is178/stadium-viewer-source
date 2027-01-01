import { stadium } from './geometry.js'

const { deep, turn, padded, letters } = stadium.chairs, isUpper = deck => deck.endsWith('upper')
// 席の種類。deep 濃い青、blue 青、green 緑、pale 薄い水色、padded 青紫の厚い席、upper 上の段の薄い緑、letter バックの上の段の字、table テーブル付きの席。
export function chairKind({ deck, row, number }) {
  if (isUpper(deck)) return number > 1000 ? 'table' : deck === 'back_upper' && inLetter(row, number) ? 'letter' : 'upper'
  if (row <= deep) return 'deep'
  if (row < padded.rows[0]) return Math.floor((number - 1) / turn) % 2 ? 'green' : 'blue'
  return deck === 'main_lower' && row <= padded.rows[1] && padded.seats.some(([a, b]) => number >= a && number <= b) ? 'padded' : 'pale'
}
function inLetter(row, number) {
  const [first, last] = letters.rows, n = number - letters.first, glyph = letters.glyphs[letters.word[Math.floor(n / turn)]]
  return n >= 0 && row >= first && row <= last && glyph?.[row - first][n % turn] === '1'
}
