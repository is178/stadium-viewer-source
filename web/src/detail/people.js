// グラウンドの人。kind は立体の名前（tools/figures）、f は向き（ピッチ座標）、top・low・gear は上・下・靴下などの色、near は細かい立体を使うか、num は背番号（0 は無地）。
export const person = (kind, x, y, f, top, low, gear, z = 0, near = false, num = 0) => {
  const length = Math.hypot(...f)
  return { kind, p: [x, y, z], f: length ? [f[0] / length, f[1] / length] : [0, 1], top, low, gear, near, num }
}

export const ball = [6, -9, 0.11]

// 選手と審判。中央付近でボールを奪い合っている場面の並び（攻める向きは home が -x から +x）。色は、上の服 home・away と、home の下の服 shorts・靴下 socks。
export function players({ home, away, shorts, socks }) {
  const face = (x, y) => [ball[0] - x, ball[1] - y], white = 0xd9dbda, black = 0x15161a, dark = 0x1c1d20
  const team = (field, keeper, top, low, gear, gloves) => [...field.map(([x, y], i) => person(['run-left', 'stand', 'run-right'][i % 3], x, y, face(x, y), top, low, gear, 0, true, [23, 4, 5, 2, 6, 17, 14, 9, 7, 28][i])),
    person('keeper', keeper, 1, face(keeper, 1), gloves, black, gloves, 0, true, keeper < 0 ? 1 : 21)]
  const official = (x, y, f) => person('stand', x, y, f, dark, black, black, 0, true)
  return [...team([[-26, -20], [-29, -5], [-28, 9], [-22, 24], [-9, -9], [5, -7], [3, 21], [14, -26], [17, 2]], -47, home, shorts, socks, 0xc9b51e),
    ...team([[31, -21], [34, -6], [33, 8], [27, 25], [19, -10], [16, 13], [8, -12], [-3, -22], [-6, 1], [9, 26]], 48, away, away, away, 0x2f8f57),
    official(0, -14, face(0, -14)), official(22, 34.8, [0, -1]), official(-18, -34.8, [0, 1])]
}
