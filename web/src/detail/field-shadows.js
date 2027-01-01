import * as THREE from '../../vendor/three.used.min.js'

const tile = 96
const projection = across => `
uniform vec4 uFall;
vec2 cell(float i) { return vec2(mod(i, ${across}.), floor(i / ${across}.)); }
vec2 side() { return vec2(-uFall.y, uFall.x); }
vec2 span() { return vec2(1.9, 1.9 + uFall.z * 1.9); }`

// 影の中心は、靴の底から3cm以内にある頂点を囲む範囲の中央。上げた足の影は薄い。
export function footprint({ attributes: { position, info } }, side) {
  let z = Infinity, left = Infinity, right = -Infinity, front = -Infinity, back = Infinity
  const shoe = i => info.getX(i) === 4 && position.getX(i) * side > 0
  for (let i = 0; i < position.count; i++) if (shoe(i)) z = Math.min(z, position.getZ(i))
  for (let i = 0; i < position.count; i++) {
    if (!shoe(i) || position.getZ(i) > z + .03) continue
    const x = position.getX(i), y = position.getY(i)
    left = Math.min(x, left); right = Math.max(x, right)
    front = Math.max(y, front); back = Math.min(y, back)
  }
  return [(left + right) / 2, (front + back) / 2, Math.max(0, z)]
}

// 選手の立体を太陽の向きに投影する。体と腕が重なっても影は一重。1人に1升を割り当て、芝の上では同じ向きの長方形に戻す。
export function fieldShadows(renderer, shading, figures, press) {
  // 神戸ではピッチ脇の選手・審判を含む36人に加えて、撮影者が36人いる。
  const across = press ? 9 : 8, cells = across ** 2, project = projection(across)
  const { uSun, uSunCol } = shading.uniforms, uFall = { value: new THREE.Vector4() }
  const target = new THREE.WebGLRenderTarget(across * tile, across * tile, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  const source = new THREE.Scene(), camera = new THREE.Camera()
  const silhouette = new THREE.ShaderMaterial({ uniforms: { uFall }, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    vertexShader: `${project}
attribute vec3 turn;
void main() {
  vec2 p = vec2(-turn.y, turn.x) * position.x + turn.xy * position.y;
  vec2 q = vec2(dot(side(), p), dot(uFall.xy, p) + position.z * uFall.z);
  gl_Position = vec4((cell(turn.z) + (q + .95) / span()) * (2. / ${across}.) - 1., 0., 1.);
}`, fragmentShader: 'void main() { gl_FragColor = vec4(1.); }' })
  const batch = (base, attributes, material) => {
    const g = new THREE.InstancedBufferGeometry()
    g.setIndex(base.index); g.setAttribute('position', base.attributes.position)
    for (const [key, n] of Object.entries(attributes)) g.setAttribute(key, new THREE.InstancedBufferAttribute(new Float32Array(n * cells), n))
    const mesh = new THREE.Mesh(g, material)
    mesh.frustumCulled = false; g.instanceCount = 0
    return mesh
  }
  const poses = new Map()
  const bodies = press ? [...figures.players, figures.people.find(p => p.name === 'press-lean')] : figures.players
  for (const { name, lods } of bodies) {
    const body = batch(lods[0], { turn: 3 }, silhouette)
    source.add(body)
    // 機材と撮影者は同じ升へ。同じ床に2枚落として影を二重にしない。
    const parts = [body.geometry]
    if (name === 'press-lean') {
      const stand = batch(press.shadow, { turn: 3 }, silhouette)
      source.add(stand)
      parts.push(stand.geometry)
    }
    poses.set(name, { parts, left: footprint(lods[0], -1), right: footprint(lods[0], 1) })
  }
  const field = batch(new THREE.PlaneGeometry(1, 1), { base: 4, axis: 3, leftFoot: 3, rightFoot: 3 }, shading.material({
    transparent: true, forceSinglePass: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    vertexHead: `${project}
attribute vec4 base; attribute vec3 axis, leftFoot, rightFoot; varying float vChair;
varying vec2 vUv, vFloor; varying vec3 vLeft, vRight;`,
    vertexMain: `vec2 q = (position.xy + .5) * span() - .95;
vec2 delta = side() * q.x + uFall.xy * q.y;
vUv = (cell(base.z) + position.xy + .5) / ${across}.;
vFloor = vec2(dot(delta, vec2(-axis.y, axis.x)), dot(delta, axis.xy));
vChair = axis.z;
vLeft = leftFoot; vRight = rightFoot;
gl_Position = place(vec3(base.xy + delta, base.w));`,
    fragmentHead: `varying float vChair; varying vec2 vUv, vFloor; varying vec3 vLeft, vRight; uniform vec4 uFall; uniform sampler2D uShadow;
float soft(vec2 q) { return exp(-dot(q, q)); }
float contactShade(vec3 foot) {
  vec2 radius = vec2(.078, .137) + foot.z * .49;
  return .56 * soft((vFloor - foot.xy) / radius) / (1. + 36. * foot.z);
}
float coverage(vec2 p) {
  vec2 dx = vec2(.67 / ${across * tile}., 0.), dy = dx.yx;
  return (texture2D(uShadow, p).r * 2. + texture2D(uShadow, p + dx).r + texture2D(uShadow, p - dx).r + texture2D(uShadow, p + dy).r + texture2D(uShadow, p - dy).r) / 6.;
}`,
    fragmentMain: `float contact = .15 * soft(vFloor / vec2(.35, .43)) + contactShade(vLeft) + contactShade(vRight);
if (vChair > .5) {
  vec2 stool = vec2(max(abs(vFloor.x) - .18, 0.), abs(vFloor.y + .265) - .175);
  contact += .39 * soft(stool / vec2(.037, .022)) + .35 * soft((vFloor - vec2(.031, .196)) / .028);
}
float ink = uFall.w > 0. ? coverage(vUv) * uFall.w : 0.;
float blocked = ink > .001 ? ink * clamp(sunlit(vP), 0., 1.) : 0.;
gl_FragColor = vec4(vec3(.024, .042, .082), mix(contact, .51 + .49 * contact, blocked));`,
    extra: { uFall, uShadow: { value: target.texture } }
  }))
  const { base, axis, leftFoot, rightFoot } = field.geometry.attributes
  let active = [], dirty = true, facing
  function setPlayers(people) {
    active = people.filter(p => poses.has(p.kind) && Math.abs(p.p[2]) <= .08)
    dirty = true
  }
  function setCentre(centre) {
    const f = centre?.f
    if (!dirty && f?.[0] === facing?.[0] && f?.[1] === facing?.[1]) return
    dirty = false; facing = f
    const players = centre ? [centre, ...active] : active
    field.visible = !!players.length
    if (!field.visible) return
    const sun = uSun.value, flat = Math.hypot(sun.x, sun.y), day = sun.z > .08 && uSunCol.value.x > 0
    uFall.value.set(flat ? -sun.x / flat : 1, flat ? -sun.y / flat : 0, day ? flat / sun.z : 0, day ? Math.min(1, (sun.z - .08) * 10) : 0)
    for (const { parts } of poses.values()) for (const g of parts) g.instanceCount = 0
    field.geometry.instanceCount = Math.min(cells, players.length)
    for (let i = 0; i < field.geometry.instanceCount; i++) {
      const { p, f: [x, y], kind } = players[i], { parts, left, right } = poses.get(kind)
      for (const g of parts) g.attributes.turn.setXYZ(g.instanceCount++, x, y, i)
      const chair = kind === 'press-lean'
      base.setXYZW(i, p[0], p[1], i, chair ? p[2] : 0)
      axis.setXYZ(i, x, y, chair ? 1 : 0)
      leftFoot.setXYZ(i, ...left); rightFoot.setXYZ(i, ...right)
    }
    base.needsUpdate = axis.needsUpdate = leftFoot.needsUpdate = rightFoot.needsUpdate = true
    if (!day) return
    for (const { parts } of poses.values()) for (const g of parts) g.attributes.turn.needsUpdate = true
    const clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), previous = renderer.getRenderTarget()
    renderer.setRenderTarget(target); renderer.setClearColor(0, 0)
    renderer.render(source, camera)
    renderer.setRenderTarget(previous); renderer.setClearColor(clear, alpha)
  }
  return { field, setPlayers, setCentre, pass: source.children[0] }
}
