export const names = {
  saitama: '埼玉スタジアム2002',
  todoroki: 'Uvanceとどろきスタジアム by Fujitsu（等々力陸上競技場）',
  kashiwa: '三協フロンテア柏スタジアム（日立柏サッカー場）',
  toyota: '豊田スタジアム',
  sanga: 'サンガスタジアム by KYOCERA（京都府立京都スタジアム）',
  suita: 'パナソニック スタジアム 吹田（市立吹田サッカースタジアム）',
  sakura: 'YANMAR HANASAKA STADIUM（長居球技場）',
  kobe: 'ノエビアスタジアム神戸（御崎公園球技場）',
  hiroshima: 'エディオンピースウイング広島（広島サッカースタジアム）'
}
export const stadiums = {
  saitama: () => import('./saitama/index.js'),
  todoroki: () => import('./todoroki/index.js'),
  kashiwa: () => import('./kashiwa/index.js'),
  toyota: () => import('./toyota/index.js'),
  sanga: () => import('./sanga/index.js'),
  suita: () => import('./suita/index.js'),
  sakura: () => import('./sakura/index.js'),
  kobe: () => import('./kobe/index.js'),
  hiroshima: () => import('./hiroshima/index.js')
}
// ピッチの中央の、緯度と経度。移動の映像（web/src/flight.js）で、日本のどこへ降りるかに使う。
export const places = {
  saitama: [35.9031, 139.7176],
  todoroki: [35.5858, 139.6527],
  kashiwa: [35.848448, 139.97510],
  toyota: [35.08455, 137.17089],
  sanga: [35.017195, 135.584861],
  suita: [34.802727, 135.538161],
  sakura: [34.615347, 135.516445],
  kobe: [34.656687, 135.16898],
  hiroshima: [34.401661, 132.453754]
}
export const facing = {
  saitama: -0.1,
  todoroki: -0.13,
  kashiwa: 132.46,
  toyota: 345.87,
  sanga: 356.07,
  suita: 15.6,
  sakura: 26.75,
  kobe: 352.95,
  hiroshima: 18.3
}
