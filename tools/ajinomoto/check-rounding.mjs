// 三角関数の最後の桁の丸めは、ブラウザの種類で違う。丸めを変えて3Dを組み立てても、座標が全部数になるかを見る。
// 鏡写しの隅の値が、iPhone の側でだけちょうど同じになり、幅 0 の帯を 0 で割って、3Dが出なかったことがある。
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { finish, report } from '../shared/seats.mjs'

if (isMainThread) {
  const tried = [14, 13, 12, 10], results = await Promise.all(tried.map(digits => new Promise(done => {
    const worker = new Worker(new URL(import.meta.url), { workerData: digits })
    worker.on('message', done); worker.on('error', error => done({ wrong: [`${digits} 桁で、組み立てが止まった（${error.message}）`], count: 0 }))
  })))
  report('計算の丸めを変えても、3Dの座標が全部数になる', results.flatMap(({ wrong }) => wrong), `${tried.join('、')} 桁で、${results.map(({ count }) => count).join('、')} 個の形`)
  finish()
} else {
  for (const name of ['sin', 'cos', 'tan', 'atan2', 'hypot', 'sqrt']) { const real = Math[name]; Math[name] = (...given) => Number(real(...given).toPrecision(workerData)) }
  const [{ shapes }, { pieces }, stands] = await Promise.all(['build', 'pieces', 'stands'].map(file => import(`../../web/stadiums/ajinomoto/${file}.js`)))
  const sound = part => typeof part === 'number' ? Number.isFinite(part) : ArrayBuffer.isView(part) ? part.every(Number.isFinite) : !part || typeof part !== 'object' || Object.values(part).every(sound)
  let count = 0; const broken = new Set(), look = (name, ...form) => { count++; if (!form.every(sound)) broken.add(name) }
  shapes.build(look); stands.build(look, false); for (const [name, form] of Object.entries(pieces.buildPieces())) look(name, form)
  parentPort.postMessage({ wrong: [...broken].map(name => `${workerData} 桁で、${name} に数でない座標がある`), count })
}
