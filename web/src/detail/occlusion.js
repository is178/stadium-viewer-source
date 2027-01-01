import * as THREE from '../../vendor/three.used.min.js'

// 手前の椅子の脚、手すり、梁の継ぎ目などにできる、狭いすき間の陰。
// 画面の奥行きからカメラに対する位置を m で戻す。席へ降りる途中は投影の中心も動く。
const depth = `
uniform sampler2D depths;
uniform vec4 lens;
uniform vec2 pixel, range;
float distanceAt(vec2 uv) { return range.x / (1. - texture2D(depths, uv).r * range.y); }
float spacing(float z) { return 2. * z * pixel.y / lens.y; }`

const shadow = depth + `
vec3 positionAt(vec2 uv) { return vec3((uv * 2. - 1. + lens.zw) / lens.xy, 1.) * distanceAt(uv); }
// 物の輪郭で、手前と奥をまたいで面の傾きを求めない。
vec3 along(vec2 uv, vec3 p, vec2 step1) {
  vec3 a = p - positionAt(uv - step1), b = positionAt(uv + step1) - p;
  return abs(a.z) < abs(b.z) ? a : b;
}
void main() {
  vec2 uv = gl_FragCoord.xy * pixel;
  vec2 pixels=vec2(textureSize(depths,0)),stepUV=1./pixels; uv=(floor(uv*pixels)+.5)*stepUV; vec3 p=positionAt(uv);
  gl_FragColor = vec4(0.);
  if (p.z > 300.) return;
  vec3 normal = cross(along(uv, p, vec2(0.,stepUV.y)),along(uv,p,vec2(stepUV.x,0.)));
  float mag = dot(normal, normal);
  if (mag < 1e-20) return;
  normal *= inversesqrt(mag);
  // 近くは椅子一脚の広さ、遠くではスタンド一層ほど。双眼鏡でも半径80画素まで。
  float metres = spacing(p.z), radius = min(.47 + p.z * .035, metres * 80.);
  float phi = 6.2831853 * fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.067111, .005838))));
  vec2 offset = vec2(cos(phi), sin(phi));
  float shade = 0.;
  for (int i = 0; i < 12; i++) {
    float t = (float(i) + .5) / 12.;
    vec2 q=uv+stepUV*floor(offset*(pixel*pixels)* (.88 + t*t*(.61+.39*t)*radius/metres) + .5);
    vec3 d = positionAt(q) - p;
    float d2 = dot(d, d);
    float angle = (dot(d, normal) - metres * .15) * inversesqrt(d2 + 1e-10);
    shade += max(angle - .062, 0.) * max(1. - d2 / (radius * radius), 0.);
    offset = mat2(-.73737, .67549, -.67549, -.73737) * offset;
  }
  gl_FragColor.r = min(.54, shade * .130);
}`

// 周囲8画素のうち奥行きの近い面だけで、点々をならす。
const combine = depth + `
uniform sampler2D colours, shade;
    uniform bool filterEdges;
    vec3 readImage(vec2 uv){
      if(!filterEdges)return texture2D(colours,uv).rgb;
      vec2 u=pixel*.25,v=vec2(-u.x,u.y);
      return (texture2D(colours,uv+u).rgb+texture2D(colours,uv-u).rgb+texture2D(colours,uv+v).rgb+texture2D(colours,uv-v).rgb)*.25;
    }
void main() {
  vec2 uv = gl_FragCoord.xy * pixel;
  vec3 c=readImage(uv);
  float z = distanceAt(uv), w = 1., a = texture2D(shade, uv).r;
  if (z < 300.) {
    float scale = 1. / (spacing(z) * 4. + .00004 * z);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
      if (i == 0 && j == 0) continue;
      vec2 q = uv + vec2(float(i), float(j)) * pixel;
      float k = max(0., 1. - abs(distanceAt(q) - z) * scale);
      w += k;
      a += texture2D(shade, q).r * k;
    }
  }
  gl_FragColor = vec4(c * (1. - vec3(1.014,1.,.945)*a/w), 1.);
}`

export function occlusion(renderer,coverage) {
  if (renderer.capabilities.maxSamples < 4) return
  const gl = renderer.getContext()
  const picture = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1), samples: coverage?0:4 })
  const shade = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, format: THREE.RedFormat })
  const uniforms = {
    filterEdges:{value:!!coverage},colours: { value: picture.texture }, depths: { value: picture.depthTexture }, shade: { value: shade.texture },
    lens: { value: new THREE.Vector4() }, range: { value: new THREE.Vector2() }, pixel: { value: new THREE.Vector2() }
  }
  const plane = new THREE.PlaneGeometry(2, 2)
  const [sample, finish] = [shadow, combine].map(fragmentShader => {
    const pass = new THREE.Mesh(plane, new THREE.ShaderMaterial({
      uniforms, depthWrite: false, depthTest: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader
    }))
    pass.frustumCulled = false
    return pass
  })
  let available = true,ready=false
  // 見回す間も席を移る間も、陰の有無を、止まったときの絵にそろえる。違うと、止まった瞬間に客席と観客の明るさが変わり、ちらついて見える。still は、止まったときの画素の数。
  function render(scene, camera, still = 0) {
    const { width, height } = renderer.domElement, m = camera.projectionMatrix.elements
    // 色と奥行き各4バイト×（輪郭の4点＋結果1点）、陰1バイト。追加が160 MiBを超える画面は元の解像度のまま直接描く。
    if (!available || Math.max(width*height,still)>(coverage?4194304:160*1024*1024/41)) return renderer.render(scene, camera)
    const rate=coverage?Math.min(1.4,Math.sqrt(8388608/(width*height)),renderer.capabilities.maxTextureSize/Math.max(width,height)):1
    if(rate<1)return renderer.render(scene,camera)
    const w=Math.ceil(rate*width),h=Math.ceil(rate*height)
    const resize=picture.width!==w||picture.height!==h
    picture.setSize(w,h)
    shade.setSize(width,height)
    uniforms.lens.value.set(m[0], m[5], m[8], m[9])
    uniforms.range.value.set(camera.near, 1 - camera.near / camera.far)
    uniforms.pixel.value.set(1 / width, 1 / height)
    try {
      if(coverage)coverage.value=1
      for(const target of [picture,shade]){
        renderer.setRenderTarget(target)
        if ((resize||!ready) && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
          available = false
          break
        }
        renderer.render(target === picture ? scene : sample, camera)
      }
      ready=true
    } finally { if(coverage)coverage.value=0;renderer.setRenderTarget(null) }
    if (!available) {
      picture.dispose()
      shade.dispose()
      return renderer.render(scene, camera)
    }
    renderer.render(finish, camera)
  }
  render.passes = [sample, finish]
  // 式は、組み立てた後も、初めて描くときに1つ約0.1秒の準備が要る。本番と同じ描画先に、小さいまま（作った直後の1画素）で描いて、先に済ませる。1つずつ送るので、その間に、画面の動きを描く順番が回る。
  render.warm = (mesh, camera) => {
    const culled = mesh.frustumCulled
    mesh.frustumCulled = false
    renderer.setRenderTarget(mesh === sample ? shade : mesh === finish ? null : picture)
    renderer.render(mesh, camera)
    renderer.setRenderTarget(null)
    mesh.frustumCulled = culled
    gl.flush()
  }
  return render
}
