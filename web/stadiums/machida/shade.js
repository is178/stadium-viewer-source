import * as THREE from '../../vendor/three.used.min.js'
import { shapes } from './build.js'
import { towers } from './roof.js'

const size = 1536, span = 288, scale = size / span
const RED = 1028, FLOAT = 1015

function cover(depth, [x, y, z], [a, b, c], [d, e, f]) {
  const area = (a - x) * (e - y) - (d - x) * (b - y)
  if (Math.abs(area) < 1e-6) return
  const u = (e - y) / area, v = (x - d) / area, s = (y - b) / area, t = (a - x) / area
  const left = Math.max(0, Math.ceil(Math.min(x, a, d))), right = Math.min(size - 1, Math.floor(Math.max(x, a, d)))
  const bottom = Math.max(0, Math.ceil(Math.min(y, b, e))), top = Math.min(size - 1, Math.floor(Math.max(y, b, e)))
  for (let j = bottom; j <= top; j++) {
    let p = (left - x) * u + (j - y) * v, q = (left - x) * s + (j - y) * t
    for (let i = left; i <= right; i++, p += u, q += s) {
      if (p < 0 || q < 0 || p + q > 1) continue
      const index = j * size + i
      depth[index] = Math.max(depth[index], z + (c - z) * p + (f - z) * q)
    }
  }
}

export function shade() {
  const values = new Float32Array(size * size), map = new THREE.DataTexture(values, size, size, RED, FLOAT)
  const right = new THREE.Vector3(), up = new THREE.Vector3(), last = new THREE.Vector3()
  const faces = []
  shapes.build((name, points) => {
    if (!shapes.ground.has(name) && !shapes.clear.has(name)) faces.push(points)
  }, false)
  function setSun(sun) {
    if (last.equals(sun)) return
    last.copy(sun)
    right.set(-sun.y, sun.x, 0).normalize()
    if (right.lengthSq() === 0) right.x = 1
    up.crossVectors(sun, right)
    values.fill(-span)
    const project = p => [right.dot(p) * scale + (size - 1) / 2, up.dot(p) * scale + (size - 1) / 2, sun.dot(p)]
    for (const face of faces) {
      const [a, b, c, d] = face.map(project)
      cover(values, a, b, c)
      if (d) cover(values, a, c, d)
    }
    map.needsUpdate = true
  }
  return {
    glsl, setSun, lamps: towers.map(t => new THREE.Vector3(...t.at(0, t.center))),
    uniforms: { uDepth: { value: map }, uRightSun: { value: right }, uUpSun: { value: up } }
  }
}

const glsl = `
uniform highp sampler2D uDepth;
uniform vec3 uRightSun, uUpSun;
float bowl(vec2 p) {
  return length(vec2(max(abs(p.x)-38.,0.), p.y)) - mix(56., p.y<0.?69.:59., 1.-smoothstep(32.,88.,abs(p.x)));
}
float sunlit(vec3 p) {
  vec2 uv = vec2(dot(p,uRightSun),dot(p,uUpSun)) / ${span}. + .5;
  float delta = texture2D(uDepth,uv).r - dot(p,uSun);
  return 1. - smoothstep(.11,.31,delta);
}
float eaves(vec3 p) {
  float spanX = mix(61.,42.,smoothstep(21.,25.,p.z));
  float roof = 1. - smoothstep(spanX-3.,spanX+1.,abs(p.x));
  return roof * smoothstep(52.,84.,abs(p.y)) * (1.-smoothstep(24.,32.,p.z));
}
vec2 ambient(vec3 p, vec3 n) {
  float inside = eaves(p), up = .54+.46*n.z;
  return vec2((.3+.7*up)*(1.-.55*inside), (.64-.35*n.z)*(1.-.35*inside));
}
float floodlight(vec3 p, vec3 n) {
  float light = 0.;
  for(int i=0;i<4;i++) {
    vec3 d = uLamp[i] - p;
    light += max(dot(n,normalize(d)),0.) * 12000. / max(dot(d,d),4300.);
  }
  return (.09+.57*light) * (1.-.58*eaves(p));
}
vec3 indoor(vec3 p, vec3 n) {
  return vec3(.074,.068,.053) * eaves(p) * (.66-.34*n.z);
}`
