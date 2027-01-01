// 小物のファイル（stands-fine.js など）を1つにまとめる。
import { Mesher } from './mesh.js'
import { Pipes } from './pipes.js'

export function collect(parts) {
  const all = Object.values(parts)
  return {
    looks: Object.assign({}, ...all.map(part => part.looks)), kinds: all.map(part => part.kinds).filter(Boolean), head: all.map(part => part.head).filter(Boolean).join('\n'), floor: all.find(part => part.floor)?.floor,
    buildPieces(each) {
      const pipes = new Pipes(), mesh = Object.assign(new Mesher(), { pipes }), bars = new Mesher(), glass = new Mesher(), made = [], size = () => [mesh, pipes, bars, glass].reduce((sum, { idx }) => sum + idx.length, 0)
      for (const part of all) for (const [name, draw] of Object.entries(part.pieces ?? {})) { const before = size(); draw({ mesh, bars, glass }); if (size() > before) made.push(name); each?.(name, { mesh, bars, glass, pipes }) }
      return { mesh, bars, glass, pipes, made }
    }
  }
}
