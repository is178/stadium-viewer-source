// 絵を軽くしたときに、質が落ちていないかを、劣化なしの元絵と比べて測る。
// 全体の平均だけでは、トラックの白線のような細い線が薄くなっても分からない。いちばん悪い所も数える。
// scripts/cards.mjs（シェアの絵と見本の絵）と scripts/hero.mjs（トップページの動画）が、書き出しながら使う。
import sharp from 'sharp'

export const standard = {
  still: image => image.webp({ quality: 55, effort: 6 }),
  share: image => image.jpeg({ quality: 55, progressive: true, optimiseScans: true }),
  film: ['-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '34', '-preset', 'slow']
}
const luma = (d, n) => { const y = new Float32Array(n); for (let i = 0, p = 0; i < n; i++, p += 3) y[i] = .299 * d[p] + .587 * d[p + 1] + .114 * d[p + 2]; return y }
const chroma = (d, n) => { const b = new Float32Array(n), r = new Float32Array(n); for (let i = 0, p = 0; i < n; i++, p += 3) { const y = .299 * d[p] + .587 * d[p + 1] + .114 * d[p + 2]; b[i] = (d[p + 2] - y) * .564; r[i] = (d[p] - y) * .713 } return [b, r] }
// まわり5×5の平均を引いて、線と縁だけを残す
function edges(y, w, h) {
  const across = new Float32Array(w * h), out = new Float32Array(w * h), at = (v, top) => v < 0 ? 0 : v > top ? top : v
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += y[j * w + at(i + k, w - 1)]; across[j * w + i] = s / 5 }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += across[at(j + k, h - 1) * w + i]; out[j * w + i] = y[j * w + i] - s / 5 }
  return out
}
const mean = list => list.reduce((a, b) => a + b, 0) / list.length, worst = (list, part) => { const sorted = list.sort((a, b) => a - b), n = Math.max(1, Math.round(list.length * part)); return mean(sorted.slice(0, n)) }
const each = (w, h, size, step, visit) => { for (let j = 0; j + size <= h; j += step) for (let i = 0; i + size <= w; i += step) visit(i, j) }

// どちらも RGB の生の点。返す値は、どれも大きいほど元絵に近い。
export function score(source, made, w, h) {
  const n = w * h, a = luma(source, n), b = luma(made, n), like = [], near = [], kept = [], tint = []
  each(w, h, 8, 4, (x, y) => {
    let sa = 0, sb = 0, aa = 0, bb = 0, ab = 0
    for (let j = y; j < y + 8; j++) for (let i = x; i < x + 8; i++) { const p = a[j * w + i], q = b[j * w + i]; sa += p; sb += q; aa += p * p; bb += q * q; ab += p * q }
    sa /= 64; sb /= 64; const va = aa / 64 - sa * sa, vb = bb / 64 - sb * sb, both = ab / 64 - sa * sb
    like.push((2 * sa * sb + 6.5025) * (2 * both + 58.5225) / ((sa * sa + sb * sb + 6.5025) * (va + vb + 58.5225)))
  })
  const ea = edges(a, w, h), eb = edges(b, w, h), [ba, ra] = chroma(source, n), [bb, rb] = chroma(made, n)
  each(w, h, 16, 8, (x, y) => {
    let off = 0, own = 0, both = 0, hue = 0
    for (let j = y; j < y + 16; j++) for (let i = x; i < x + 16; i++) { const k = j * w + i; off += (a[k] - b[k]) ** 2; own += ea[k] ** 2; both += ea[k] * eb[k]; hue += (ba[k] - bb[k]) ** 2 + (ra[k] - rb[k]) ** 2 }
    near.push(-Math.sqrt(off / 256)); tint.push(-Math.sqrt(hue / 256)); if (own / 256 > 9) kept.push(Math.min(1, both / own))
  })
  return { 似ている度合い: mean(like), 似ていない所: worst(like, .01), 明るさのずれ: worst(near, .01), 線の濃さ: kept.length ? mean(kept) : 1, 線の薄い所: kept.length ? worst(kept, .02) : 1, 色のずれ: worst(tint, .05) }
}

// 基準の書き出しより悪くなった項目。0.5%（0 に近い値では 0.005）までの差は、見分けがつかないので数えない。
export const worse = (now, base) => Object.keys(base).filter(key => now[key] < base[key] - Math.max(Math.abs(base[key]) * .005, .005)).map(key => `${key} ${base[key].toFixed(3)}→${now[key].toFixed(3)}`)

// 1枚の絵を、基準の書き出しと比べる。
export async function dropped(png, made, write) {
  const plain = () => sharp(png).removeAlpha(), base = await write(plain()).toBuffer(); if (base.equals(made)) return []
  const { data, info: { width, height } } = await plain().raw().toBuffer({ resolveWithObject: true }), read = image => sharp(image).removeAlpha().raw().toBuffer()
  return worse(score(data, await read(made), width, height), score(data, await read(base), width, height))
}
