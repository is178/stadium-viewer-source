// 作っている途中だけ。部品のファイルが1つ書きかけで壊れていても、ほかの部品を描けるようにする。壊れた所は、console.error で部品の名前と理由を出す。
// スタジアムができ上がったら、build.js・pieces.js・detail.js・lamps.js で、これを使う行を消す（その行にも「作っている途中だけ」と書いてある）。どのスタジアムも使わなくなったら、このファイルを消す。
const GREY = 0x9a9a9a, tell = (file, why) => console.error(`作っている途中：${file} が壊れている。${why?.stack ? why.stack.split('\n').slice(0, 3).join(' ') : why}`)

async function load(loaders, tail = '') {
  return Object.fromEntries(await Promise.all(Object.entries(loaders).map(async ([name, read]) => {
    try { return [name, { ...await read() }] } catch (e) { tell(name + tail, e); return [name, {}] }
  })))
}

// 形のファイル（stands.js など）。読めない部品は、空の部品にする。途中で止まった build は、そこまでの面を残す。
export async function draftParts(loaders) {
  const parts = await load(loaders)
  for (const [name, part] of Object.entries(parts)) {
    const draw = part.build ?? (() => {}), light = part.light = { ...part.light }; let said = false
    part.build = (add, fine) => { try { draw(add, fine) } catch (e) { if (!said) tell(name, e); said = true } }
    part.build(face => { if (!(face in light)) { light[face] = GREY; tell(name, `light に ${face} の色が無い`) } }, false)
    part.lamps = (part.lamps ?? []).filter(({ at, aim }) => [at, aim].every(p => p?.length === 3 && p.every(Number.isFinite)) || tell(name, 'lamps に、at か aim が数でない物がある'))
  }
  return parts
}

// 小物のファイル（stands-fine.js など）。shapes は draftParts の返り値。
export async function draftPieces(loaders, shapes) {
  const parts = await load(loaders, '-fine')
  for (const [name, part] of Object.entries(parts)) {
    const file = name + '-fine', looks = part.looks = { ...part.looks }, plain = new Set([...shapes[name].screens ?? [], ...shapes[name].ground ?? []])
    part.pieces = Object.fromEntries(Object.entries(part.pieces ?? {}).map(([piece, draw]) => [piece, to => { try { draw(to) } catch (e) { tell(`${file} の ${piece}`, e) } }]))
    shapes[name].build(face => { if (!looks[face] && !plain.has(face)) { looks[face] = [GREY, 0]; tell(file, `looks に ${face} が無い`) } }, true)
  }
  return parts
}

// 小物のファイルの GLSL を、部品ごとに試しに組み立てる。通らない部品は、kinds と head（床なら floor）を外す。
export async function draftKinds(parts, shade) {
  const [THREE, { createShading }, { createSurfaces }, { extrasHead }, { createGround }] = await Promise.all([import('../vendor/three.used.min.js'), import('./detail/shade.js'), import('./detail/surface.js'), import('./detail/extras.js'), import('./detail/turf.js')])
  const renderer = new THREE.WebGLRenderer(), shading = createShading(shade), shared = `uniform vec3 uTeam;\n${extrasHead}\n`; let wrong
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    const lines = gl.getShaderSource(fragment).split('\n')
    wrong = (gl.getShaderInfoLog(fragment) || gl.getProgramInfoLog(program)).trim().split('\n').slice(0, 3).map(text => `${text}（${lines[/0:(\d+)/.exec(text)?.[1] - 1]?.trim().slice(0, 160) ?? ''}）`).join(' ')
  }
  const sound = make => { wrong = ''; try { const mesh = make(), scene = new THREE.Scene(); mesh.frustumCulled = false; scene.add(mesh); renderer.render(scene, new THREE.PerspectiveCamera()) } catch (e) { wrong = e.message } return wrong }
  const uneven = code => ['{}', '()'].some(([open, shut]) => code.split(open).length !== code.split(shut).length)
  for (const [name, part] of Object.entries(parts)) {
    const { kinds = '', head = '', floor } = part, numbers = new Set([...kinds.matchAll(/kind == (\d+)/g)].map(([, k]) => +k))
    const why = uneven(kinds.replace(/\/\/.*$/gm, '')) ? 'kinds のかっこの数が合わない' : sound(() => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), createSurfaces(shading, { head: shared + head, kinds, gaps: ['vec3(0.)', 'vec3(0.)'] }, {}).surface(numbers).near))
    if (why) { tell(`${name}-fine の kinds か head`, why); part.kinds = part.head = '' }
    const bad = floor && sound(() => createGround(shading, { head: shared + part.head, ...floor }, {}))
    if (bad) { tell(`${name}-fine の floor`, bad); part.floor = undefined }
  }
  renderer.dispose(); renderer.forceContextLoss()
  return parts
}

// roof.js が lamps を書き出すまでの、仮の灯具。rows は { row, from: [x, y, z], to: [x, y, z], count }。ピッチの向かい側の半分までを照らす。
export const draftLamps = rows => rows.flatMap(({ row, from, to, count }) => Array.from({ length: count }, (_, i) => {
  const at = from.map((v, k) => v + (to[k] - v) * (i + 0.5) / count), reach = 0.5 - (i * 0.37) % 1
  return { at, aim: [at[0] * 0.8 + ((i * 0.618) % 1 - 0.5) * 24, at[1] * reach, 0], row, power: 1 }
}))
