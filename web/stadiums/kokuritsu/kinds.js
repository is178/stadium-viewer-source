// 国立だけの面の種類。50 から番号を付ける（web/src/detail/mesh.js の KIND）。描き方は paint.js。
export const KINDS = Object.fromEntries(['timber', 'roofDeck', 'roofSteel', 'roofGlass', 'lamp', 'ribbon', 'passage', 'ceiling', 'slats', 'aisle', 'doorway', 'glowing', 'gateSign', 'boardRear', 'louvre', 'rearWall', 'clock', 'gateBack', 'mouth'].map((name, i) => [name, 50 + i]))
