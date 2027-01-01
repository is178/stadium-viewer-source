// 部品のファイル（stands.js・rooms.js・roof.js の形の物）を1つにまとめる。軽い3Dと光線の検査も使うので、three.js と web/src/detail/ を読み込まない。
export function gather(parts) {
  const all = Object.values(parts), list = key => all.flatMap(part => part[key] ?? [])
  return {
    build(add, fine = true) { for (const part of all) part.build(add, fine) },
    light: Object.assign({}, ...all.map(part => part.light)),
    clear: new Set(list('clear')), screens: new Set(list('screens')), ground: new Set(list('ground')), lamps: list('lamps')
  }
}
