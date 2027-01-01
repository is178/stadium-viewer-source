// 配布用の人物データの並び。画面では名前で引けるようにし、バイナリは
// 形を識別する番号と、描画に使う数値だけを持つ。既存の番号は動かさない。
export const models = [
  'tee-back', 'jersey-lean', 'tee-drink-bob', 'jersey-phone-ponytail', 'large-cap-folded',
  'child-jersey', 'hoodie-beanie-phone', 'down-pocket', 'coat-muffler-long', 'hood-folded',
  'fur-lean-shoulder', 'hoodie-back', 'stand-hoodie-down', 'stand-clap-jersey', 'stand-cheer-jersey',
  'press-lean', 'stand-phone-down', 'stand', 'run-left', 'run-right', 'keeper',
  'open', 'folded', 'post', 'shoe', 'boot', 'fall2', 'fall8', 'fall10'
]
export const groups = ['people', 'players', 'head', 'seats', 'post', 'component']
export const poses = ['sit', 'stand', 'player'], sleeves = ['bare', 'long']

function model([kind, id, stance, arm, data, levels]) {
  const lods = levels.map(([vertices, triangles, step]) => ({ vertices, triangles, step }))
  let head
  if (data) {
    const [at, turn, size, female, cover, loc, fitLean, sleeve, shoe, cut, fix] = data
    head = { at, turn, size, female, cover, loc, fitLean, sleeve, shoe, cut, fix }
  }
  return { group: groups[kind], name: models[id], pose: poses[stance], arms: sleeves[arm], head, lods }
}

export function layout(metadata) {
  // 制作用の元形式もツールから読めるようにする。
  if (!Array.isArray(metadata)) return metadata
  const [version, sizes, rows] = metadata
  if (version !== 1) throw Error('Unsupported figure layout')
  return { sizes, items: rows.map(model) }
}
