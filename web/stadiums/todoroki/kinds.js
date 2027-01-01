// 面の種類の番号。部品のファイルごとに範囲を分ける：bowl 50〜69、main 70〜79、annex 80〜89、roof 90〜109、ground 110〜119、around 120〜129。
//   aisle  縦の通路の段。uv は KIND.step と同じ
//   print  字か記号が1つの面。letters()（rails.js）で張る
//   lit    いつも点いている灯り。uv の横が明るさ（1 が誘導灯くらい）
//   board  長い板の腰掛け。uv の横は長さ（m）
//   pane   透ける板。glass に足した面は、全部これで描く。uv の横は長さ（m）、縦は下が 0、上が 1
export const K = { aisle: 130, print: 131, lit: 132, board: 133, pane: 134 }
