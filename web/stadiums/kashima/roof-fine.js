import { KIND } from '../../src/detail/mesh.js'
import { net } from '../../src/detail/rails.js'
import { albedo } from '../../src/detail/shade.js'
import { mix, pairs } from './pen.js'
import { arc, below, berth, blend, columns, every, floods, goalSide, lip, middles, raise, ribAt, roof, south, stars, trussAt, trussSides } from './roof.js'

const { arch, rib: bone, skin, beams, truss, masts, gear, screens: boards } = roof, { levels, deep } = truss
export const KINDS = { skin: 90, panel: 91, rib: 92, steel: 93, frame: 94, lamp: 95, split: 96, girder: 97, rim: 98 }

const steel = albedo(0x8f9391, 0.55), pale = albedo(0xb7bcbc, 0.3), navy = albedo(0x4b4e56, 0.86), black = albedo(0x2c2e33, 0.9), brown = albedo(0x4b4245, 0.9), grey = albedo(0x6d7476, 0.55), white = albedo(0xe9eaea, 1.2), tube = albedo(0x9ba0a0, 0.42), rim = albedo(0x979898, 0.58), post = albedo(0x747a88, 0.55)
export const looks = {
  roof_membrane: [0xd8d4c8, KINDS.skin], roof_membrane_south: [0xcfcdc4, KINDS.panel], roof_front_arch: [rim, KINDS.rim], roof_inner_arches: [albedo(0x7b786f, 1), KINDS.steel], roof_rear_ring: [tube, KINDS.steel], roof_ribs: [albedo(0x97948c, 0.458), KINDS.rib], roof_rib_tips: [albedo(0xc6c7c8, 1.5), KINDS.rim], roof_beam_goal: [albedo(0x85857f, 0.45), KINDS.girder], roof_beam_side: [albedo(0x6f6d64, 0.72), KINDS.steel],
  mast_front: [albedo(0xa3a5a3, 0.48), KINDS.steel], mast_rear: [albedo(0xb0b4b1, 0.28), KINDS.split], mast_short: [albedo(0x949392, 0.72), KINDS.steel], mast_rear_side: [albedo(0xb0b4b1, 0.28), KINDS.split], mast_outer_truss: [pale, KINDS.steel],
  lamp_truss: [navy, KINDS.frame], lamp_catwalk: [black, KINDS.frame], lamp_floods: [albedo(0x969c94, 0.9), KINDS.lamp],
  screen_frame: [albedo(0x565b61, 0.9), KINDS.frame], screen_sign_north: [white, KIND.plain], screen_sign_south: [white, KIND.plain]
}

const f = v => v.toFixed(3), night = 'uFlood > .5', LIT = 'uFlood * vec3(.97, 1., .88)', WARM = 'vec3(1.12, .97, .84)', side = 'smoothstep(-3., 2., abs(vP.y) - .585 * abs(vP.x) + 4.7)', front = s => `(1. - smoothstep(6.5, 10.5, ${s})) * ${side}`
const [one, two, three] = skin.threads.map(f), through = 'uSunCol.r > 0. ? vec3(.235, .2, .148) * mix(.95, .55, smoothstep(2., 17., u.y)) : uSky * vec3(.3, .278, .225)'
export const kinds = `if (kind == ${KINDS.skin}) {
  float seam = band(fract((u.y - ${f(arch.first)}) / ${f(arch.gap)}) - .5, .02), stain = fbm(vec2(u.x * 5., u.y * .35));
  n = vec3(0., 0., -1.); shade = .35; add = (${through}) * (.9 + .16 * stain) * (1. - .3 * seam); if (${night}) { float k = abs(mod(u.x + 48., 96.) - 48.), q = min(k, 48. - k); add += c * ${LIT} * (.012 + .17 * ${front('u.y')} * (1. - .5 * smoothstep(13., 14., q) * (1. - smoothstep(17., 18.4, q)))); }
}
else if (kind == ${KINDS.panel}) {
  float t = fract(u.x), v = (u.y - ${f(arch.first)}) / ${f(arch.gap)}, main = abs(fract(v + .5) - .5) * ${f(arch.gap)}, px = fwidth(u.y), slat = strip(abs(fract(v * ${f(skin.slats)} + .5) - .5) * ${f(arch.gap / skin.slats)}, .16, px) * step(.4, main) + strip(main - ${f(skin.twin / 2)}, .12, px), thread = band(t - ${one}, .02) + band(t - ${two}, .02) + band(t - ${three}, .02);
  n = vec3(0., 0., -1.); shade = .35; add = (${through}) * vec3(1.6, 1.62, 1.6) * (1. - .85 * min(slat, 1.)) * (1. - .85 * min(thread, 1.)); if (${night}) add += c * ${LIT} * .02;
}
else if (kind == ${KINDS.rib}) {
  sunny = .5; if (u.y < 1.5) { vec2 p = vec2((fract(u.x / ${f(bone.hole)}) - .5) * ${f(bone.hole)}, (u.y - .5) * .9); c *= (1. - .75 * inside(length(p) - .085)) * (1. + .2 * band(u.y - .04, .08) + .2 * band(u.y - .96, .08)); } else c *= ${night} ? 1.25 : 1.8;
  if (uSunCol.r > 0.) c *= ${WARM};
  if (${night}) add = c * ${LIT} * (u.y < 1.5 ? .1 : .035) * ${front('u.x')};
}
else if (kind == ${KINDS.steel}) { sunny = .6; }
else if (kind == ${KINDS.frame}) { sunny = .45; if (${night}) c *= .5; }
else if (kind == ${KINDS.lamp}) { float glass = inside(max(abs(u.x - .5) - .44, abs(u.y - .5) - .4)); c = mix(vec3(.03), c, glass); if (uFlood > .05) add = vec3(5., 5., 4.6) * glass * min(1., uFlood * 3.) * step(hash(floor(vP.xy * 1.3)), uLit); }
else if (kind == ${KINDS.split}) { sunny = .7; c *= u.x < .5 ? 1.1 : .72; }
else if (kind == ${KINDS.girder}) { sunny = .5; c *= .82 + .4 * band(u.y - .06, .12) + .4 * band(u.y - .94, .12); }
else if (kind == ${KINDS.rim}) { if (uSunCol.r > 0.) { shade = .5; sunny = .35; c *= ${WARM}; } if (${night}) add = c * ${LIT} * (.03 + .09 * ${side}); }`
export const head = 'uniform float uLit; float strip(float d, float w, float px) { px = max(px, 1e-4); return clamp(min(d + px * .5, w * .5) - max(d - px * .5, -w * .5), 0., px) / px; }'

const frame = r => { const { way } = ribAt(Math.round(r)); return { way: [...way, 0], side: [-way[1], way[0], 0] } }
const push = (p, ...moves) => p.map((v, i) => moves.reduce((sum, [dir, by]) => sum + dir[i] * by, v)), size = (dir, by) => dir.map(v => v * by), UP = [0, 0, 1]
const crate = (mesh, r, o, [w, d, h], colour, kind = KINDS.steel) => { const { way, side } = frame(r); mesh.box(o, size(side, w / 2), size(way, d / 2), size(UP, h / 2), colour, kind) }
const line = (mesh, points, thick, colour, kind = KINDS.steel, high) => { for (const [p, q] of pairs(points)) mesh.beam(p, q, thick, colour, kind, high) }
const bays = trussSides.flatMap(side => every(truss.from, truss.to - 1).map(r => side > 0 ? r : -r - 1)), ribs = trussSides.flatMap(side => every(truss.from, truss.to).map(r => side * r)), mirrored = list => list.flatMap(r => [r, -r])
const goalBays = columns.filter(({ r }) => goalSide(r) && goalSide(r + 1)).map(({ r }) => r), beamAt = (r, down) => { const a = Math.floor(r), spot = q => { const { long, k } = ribAt(q), [ks, tops] = masts.front.top, i = Math.min(k, ks.at(-1)), at = Math.max(1, ks.findIndex(v => v >= i)); return below(q, long - mix(tops[at - 1], tops[at], (i - ks[at - 1]) / (ks[at] - ks[at - 1])), -beams.goal.down - beams.goal.high - down) }; return a === r ? spot(r) : blend(spot(a), spot(a + 1), r - a) }

export const pieces = {
  roof_front_rungs({ mesh }) {
    for (const { r } of columns) { const out = arc(r, [0, 0]), inn = lip(r), [p, q] = [ribAt(r).tip, ribAt(r + 1).tip], n = Math.round(Math.hypot(...p.map((v, i) => v - q[i])) * 1.08 / arch.rung); for (const i of every(1, n - 1)) mesh.beam(out(i / n), inn(i / n), 0.05, rim, KINDS.rim) }
  },
  roof_arch_studs({ mesh }) { for (const { r } of columns.filter(({ r }) => south(r))) for (const t of arch.studs) { const p = arc(r, [0.1, 0.1])(t); mesh.beam(p, raise(p, arch.stud), 0.1, steel, KINDS.steel) } },
  roof_stay_wires({ mesh }) {
    for (const { r } of columns.filter(({ r }) => !south(r))) {
      const rows = middles(r), n = rows.length, tip = Math.abs(r) % 2 ? 0 : 1, at = (end, s) => below(r + end, s, -0.12)
      for (const [i, j] of n > 5 ? [[0, 1], [n - 3, n - 2]] : [[0, 1], [n - 2, n - 1]]) for (const k of [i, j]) mesh.beam(at(tip, (rows[i][tip] + rows[j][tip]) / 2), at(1 - tip, rows[k][1 - tip]), arch.wire, steel, KINDS.steel)
    }
  },

  lamp_beam_spots({ mesh }) { for (const r of goalBays) for (const t of [0.33, 0.64, 0.95]) { const p = beamAt(r + t, 0); crate(mesh, r, raise(p, -0.1), [0.17, 0.15, 0.2], black, KINDS.frame) } },
  lamp_beam_pairs({ mesh }) {
    for (const r of mirrored([3.8, 5.3, 6.6]).flatMap(r => [r, Math.sign(r) * 48 - r])) { const { way, side } = frame(r), hub = push(beamAt(r, 0.08), [way, 0.8]); mesh.beam(beamAt(r, 0), hub, 0.05, black, KINDS.frame); mesh.beam(push(hub, [side, -0.35]), push(hub, [side, 0.35]), 0.05, black, KINDS.frame); for (const e of [-0.35, 0.35]) crate(mesh, r, push(hub, [side, e], [UP, -0.08]), [0.22, 0.22, 0.18], black, KINDS.frame) }
  },
  lamp_north_ball({ mesh }) { const o = beamAt(0, 0.12), rings = [[-0.15, 0.03], [-0.1, 0.12], [0, 0.17], [0.1, 0.12], [0.15, 0.03]]; for (const [[z0, r0], [z1, r1]] of pairs(rings)) for (const i of every(0, 7)) { const at = (z, r, a) => [o[0] + r * Math.cos(a * Math.PI / 4), o[1] + r * Math.sin(a * Math.PI / 4), o[2] + z]; mesh.quad(at(z0, r0, i), at(z0, r0, i + 1), at(z1, r1, i + 1), at(z1, r1, i), white, KIND.plain) } },

  mast_short_head({ mesh }) { for (const { r, kind, head } of columns) if (kind === 'short') { const { way } = frame(r), high = masts.short.crown, base = raise(head, -high), ball = raise(base, high * 0.72); mesh.beam(raise(base, -0.02), ball, 0.15, pale, KINDS.steel); crate(mesh, r, ball, [0.34, 0.42, 0.24], black, KINDS.frame); for (const e of [-1, 1]) mesh.beam(ball, push(ball, [way, e * 0.5], [UP, 0.16]), 0.13, black, KINDS.frame) } },
  mast_cables({ mesh }) { for (const { r, kind, head, long } of columns) if (kind === 'short') { const { side } = frame(r); for (const e of [-0.14, 0.14]) mesh.beam(push(head, [side, e]), push(below(r, masts.short.cable, -bone.deep[1][1]), [side, e]), 0.045, grey, KINDS.steel); mesh.beam(head, below(r, long - 0.3, -0.6), 0.07, grey, KINDS.steel) } },
  mast_outer_rods({ mesh }) {
    for (const { r, node, long } of stars) for (const e of [-1, 1]) {
      const { side, way } = frame(r), a = e > 0 ? r : r - 1, up = arc(a, [ribAt(a).long, ribAt(a + 1).long])(e > 0 ? 0.3 : 0.7), low = push(node, [side, -e * 0.75], [way, -0.5], [UP, -1.9])
      for (const [q, from, to] of [[up, 0.12, 0.45], [low, 0.2, 0.75]]) { mesh.beam(node, q, 0.05, grey, KINDS.steel); mesh.beam(blend(node, q, from), blend(node, q, to), 0.12, black, KINDS.frame) }
    }
  },

  lamp_truss_bars({ mesh }) {
    for (const r of bays) {
      const at = (t, level, back = 0) => trussAt(r + t, level, back), n = 0.085
      for (const level of [levels.rail, levels.mid, levels.hand]) mesh.beam(at(0, level), at(1, level), 0.06, post, KINDS.frame); for (const [level, back] of [[levels.mid, deep], [levels.lower + 0.05, deep], [levels.floor + 0.08, deep]]) mesh.beam(at(0, level, back), at(1, level, back), 0.14, black, KINDS.frame)
      for (const t of [truss.pair / 4, ...truss.posts, 1 - truss.pair / 4]) { mesh.beam(at(t, 0), at(t, 1), n, post, KINDS.frame); mesh.beam(at(t, 0.05, deep), at(t, 1, deep), n, navy, KINDS.frame); mesh.beam(at(t, 1), at(t, 1, deep), n, navy, KINDS.frame) }
      for (const [t0, t1] of pairs([0, ...truss.posts, 1])) mesh.beam(at(t0, 0.1, deep), at(t1, levels.floor, deep), 0.06, navy, KINDS.frame)
      for (const t of [0.12, 0.88]) mesh.beam(at(t, levels.floor, deep / 2), at(0.5, 1, deep / 2), 0.1, black, KINDS.frame)
    }
  },
  lamp_catwalk_rail({ mesh }) { for (const r of bays) for (const level of [levels.floor - 0.44, levels.floor - 0.22]) mesh.beam(trussAt(r, level, deep - 0.15), trussAt(r + 1, level, deep - 0.15), 0.045, navy, KINDS.frame) },
  lamp_truss_hangers({ mesh }) {
    for (const r of ribs) {
      const { way, side } = frame(r), top = below(r, truss.s[0], -bone.deep[1][1] - 0.02); crate(mesh, r, top, [0.85, 0.6, 0.16], black, KINDS.frame); crate(mesh, r, raise(top, 0.18), [0.62, 0.5, 0.26], navy, KINDS.frame)
      for (const back of [0, 0.3]) { const low = trussAt(r, 0.16, back), at = (p, e) => push(p, [side, e], [way, back]); mesh.quad(at(low, -0.5), at(low, 0.5), at(top, 0.26), at(top, -0.26), navy, KINDS.frame) }
      mesh.beam(top, trussAt(r, 0.1, deep), 0.18, black, KINDS.frame)
    }
  },
  lamp_truss_ends({ mesh }) {
    for (const r of [truss.from, truss.to, -truss.from, -truss.to]) {
      const out = Math.abs(r) === truss.from ? -Math.sign(r) : Math.sign(r), beyond = trussAt(r + out * 0.14, 0.05, 0.3), corners = [trussAt(r, 0), trussAt(r, 1), trussAt(r, 1, deep), trussAt(r, 0.05, deep)]
      for (const [p, q] of pairs([...corners, corners[0]])) { mesh.quad(p, q, beyond, beyond, navy, KINDS.frame); mesh.beam(p, q, 0.12, navy, KINDS.frame) }
      mesh.quad(...corners, navy, KINDS.frame); const post = columns.find(c => c.r === r); mesh.beam(trussAt(r, 0.3, deep), blend(post.foot, post.head, 0.9), 0.2, navy, KINDS.frame)
    }
  },
  lamp_flood_boxes({ mesh }) {
    const [w, h] = truss.lamps.size, back = truss.lamps.box, tilt = h * 0.35
    for (const { r, at } of floods) {
      const { way, side } = frame(r), up = [-way[0] * tilt / h, -way[1] * tilt / h, 1], face = (e, j, b) => push(at, [side, e * w / 2 * (b ? 0.8 : 1)], [up, j * h / 2 * (b ? 0.7 : 1)], [way, b * back + 0.01], [UP, b * back * 0.3])
      for (const [p, q] of pairs([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]])) mesh.quad(face(...p, 0), face(...q, 0), face(...q, 1), face(...p, 1), grey, KINDS.frame); mesh.quad(face(-1, -1, 1), face(1, -1, 1), face(1, 1, 1), face(-1, 1, 1), grey, KINDS.frame)
    }
  },
  lamp_domes({ mesh }) { for (const r of mirrored(truss.domes)) { const o = raise(trussAt(r, 0, 0.5), -0.35), w = truss.dome / 2, rings = [[-0.1, 0.8], [0.25, 1], [0.5, 0.8], [0.68, 0.35]]; mesh.beam(raise(o, -0.3), o, 0.12, black, KINDS.frame); for (const [[z0, r0], [z1, r1]] of pairs(rings)) for (const i of every(0, 7)) { const at = (z, k, a) => [o[0] + k * w * Math.cos(a * Math.PI / 4), o[1] + k * w * Math.sin(a * Math.PI / 4), o[2] + z]; mesh.quad(at(z0, r0, i), at(z0, r0, i + 1), at(z1, r1, i + 1), at(z1, r1, i), brown, KINDS.steel) } } },
  lamp_corner_pairs({ mesh }) { for (const r of truss.twins) { const { way, side } = frame(r), o = trussAt(r, 0, 0.6); mesh.beam(raise(o, -0.4), raise(o, 0.35), 0.1, black, KINDS.frame); mesh.beam(push(o, [side, -0.6], [UP, 0.35]), push(o, [side, 0.6], [UP, 0.35]), 0.07, black, KINDS.frame); for (const e of [-0.6, 0.6]) crate(mesh, r, push(o, [side, e], [UP, 0.6], [way, -0.05]), [0.42, 0.35, 0.4], black, KINDS.frame) } },
  lamp_center_box({ mesh }) {
    for (const r of truss.boxes) { const { side } = frame(r), o = trussAt(r, 0, 0.8), at = (e, z) => push(o, [side, e], [UP, z]); crate(mesh, r, at(-0.75, 0.55), [0.4, 0.4, 0.75], grey); for (const e of [-0.2, 0.3, 0.9]) mesh.beam(at(e, -0.1), at(e, 1), 0.05, black, KINDS.frame); for (const z of [0.4, 1]) mesh.beam(at(-0.95, z), at(0.9, z), 0.05, black, KINDS.frame); crate(mesh, r, at(0.35, 0.7), [0.22, 0.22, 0.22], black, KINDS.frame) }
  },
  lamp_under_hooks({ mesh }) { for (const r of bays) for (const t of [0.07, 0.62]) { const p = trussAt(r + t, 1, 0.2); mesh.beam(p, raise(p, -0.3), 0.04, black, KINDS.frame); mesh.beam(raise(p, -0.28), raise(p, -0.48), 0.13, black, KINDS.frame) } },
  lamp_truss_net({ bars }) { for (const r of bays) { const [p, q] = [r, r + 1].map(k => trussAt(k, levels.tube, deep)); net(bars, [p, q], [-0.95, 0.35], { gap: 0.15, bar: 0.004 }, navy) } },
  mast_flag_bars({ mesh }) { for (const r of truss.flags) { const { side } = frame(r), o = raise(trussAt(r, 1, 0.9), -0.45); mesh.beam(push(o, [side, -truss.flag / 2]), push(o, [side, truss.flag / 2]), 0.06, grey, KINDS.steel); for (const e of [-0.8, 0.8]) mesh.beam(push(o, [side, e]), push(o, [side, e], [UP, 0.45]), 0.03, grey, KINDS.steel) } },
  mast_flag_hoists({ mesh }) { for (const r of truss.hoists) { const top = trussAt(r, levels.tube, deep + 0.15), low = raise(trussAt(r, 1, deep + 0.15), -0.4); mesh.beam(top, low, 0.06, steel, KINDS.steel); crate(mesh, r, top, [0.25, 0.2, 0.3], steel); crate(mesh, r, low, [0.16, 0.12, 0.25], steel) } },

  mast_corner_stairs({ mesh }) {
    const { wide, tower } = gear.stair
    for (const r of gear.stairs) {
      const { way, side } = frame(r), top = trussAt(r, 1, deep), foot = berth(r, -0.6, tower), at = (p, e, z = 0) => push(p, [side, e * wide / 2], [UP, z]), rows = 14
      for (const e of [-1, 1]) { mesh.beam(at(top, e), at(foot, e), 0.12, black, KINDS.frame, 0.45); for (const z of [0.6, 1.1]) mesh.beam(at(top, e, z), at(foot, e, z), 0.05, black, KINDS.frame); for (const t of every(0, 4).map(i => i / 4)) mesh.beam(at(blend(top, foot, t), e), at(blend(top, foot, t), e, 1.1), 0.05, black, KINDS.frame) }
      mesh.quad(at(top, -1), at(top, 1), at(foot, 1), at(foot, -1), black, KINDS.frame); for (const i of every(1, rows - 1)) mesh.beam(at(blend(top, foot, i / rows), -1, 0.08), at(blend(top, foot, i / rows), 1, 0.08), 0.06, navy, KINDS.frame)
      for (const e of [-0.72, 0.72]) for (const d of [-0.25, 0.75]) mesh.beam(push(foot, [side, e * wide / 2], [way, d]), push(foot, [side, e * wide / 2], [way, d], [UP, -tower - 0.8]), 0.4, black, KINDS.frame, 0.16); crate(mesh, r, push(foot, [way, 0.25], [UP, -0.05]), [wide + 0.2, 1.5, 0.12], black, KINDS.frame)
      const pole = push(foot, [side, (r > 0 ? 1 : -1) * 1.05]); mesh.beam(raise(pole, -tower - 0.5), raise(pole, 1.5), 0.1, black, KINDS.frame); for (const [z, e] of [[1.2, 0.3], [0.5, -0.25], [0, 0.3]]) crate(mesh, r, push(pole, [side, e], [UP, z]), [0.3, 0.3, 0.35], black, KINDS.frame)
    }
  },
  mast_corner_hut({ mesh }) { const { hut: [w, d, h], aside } = gear.stair; for (const r of gear.stairs) crate(mesh, r, berth(r, 0.2, h / 2 - 0.4, (Math.abs(r) < 24 ? -1 : 1) * Math.sign(r) * aside), [w, d, h], albedo(0x55595b, 0.9)) },
  mast_side_ladders({ mesh }) {
    for (const r of gear.ladders) {
      const { side } = frame(r), { long } = ribAt(r), run = [trussAt(r, 1, deep), below(r, truss.s[1] + deep + 1.5, -1.35), below(r, long - 5.5, -1.35), berth(r, -0.3, 0)], away = Math.sign(r) * (Math.abs(r) < 24 ? -1 : 1), at = (p, e) => push(p, [side, 0.55 * away + e])
      for (const e of [-0.3, 0.3]) line(mesh, run.map(p => at(p, e)), 0.14, black, KINDS.frame)
      for (const [p, q] of pairs(run)) { const n = Math.round(Math.hypot(...p.map((v, i) => v - q[i])) / 0.45); for (const i of every(0, n - 1)) mesh.beam(at(blend(p, q, i / n), -0.3), at(blend(p, q, i / n), 0.3), 0.12, black, KINDS.frame) }
    }
  },
  mast_side_huts({ mesh }) { const [d, h] = gear.hut; for (const [r, w] of gear.huts) { const o = berth(r, 0.1, h / 2 - gear.sunk), { side, way } = frame(r); crate(mesh, r, o, [w, d, h], albedo(0x747e80, 0.9)); for (const e of [-w / 6, w / 6]) mesh.beam(push(o, [side, e], [way, -d / 2 - 0.01], [UP, -h / 2]), push(o, [side, e], [way, -d / 2 - 0.01], [UP, h / 2]), 0.03, steel, KINDS.steel) } },
  speaker_corner({ mesh }) {
    const { wide, high, top } = gear.speaker
    for (const [x, y, solid] of gear.speakers) {
      const r = Math.sign(x) > 0 ? 11 : -37, { side } = frame(r), at = (e, z) => push([x, y, top - z], [side, e * wide / 2])
      if (solid) { crate(mesh, r, [x, y, top - high / 2], [wide, 0.6, high], black, KINDS.frame); mesh.beam(at(0, 0), at(0, -0.9), 0.1, black, KINDS.frame); continue }
      for (const e of [-0.85, 0.85]) mesh.beam(at(e, 0), at(e, high), 0.12, black, KINDS.frame, 0.4); for (const i of every(0, 3)) crate(mesh, r, at(0, 0.15 + i * (high - 0.3) / 3), [wide, 0.4, i % 3 ? 0.16 : 0.3], black, KINDS.frame); mesh.beam(at(0, 0), at(0, -0.9), 0.1, black, KINDS.frame)
    }
  },
  mast_horn_poles({ mesh }) { for (const r of gear.horns) { const o = berth(r, 0.4, 0), { side } = frame(r), top = raise(o, gear.horn), at = (e, z) => push(top, [side, e], [UP, z]); mesh.beam(raise(o, -0.5), top, 0.09, black, KINDS.frame); for (const [p, q] of pairs([[-0.42, 0], [0, 0.4], [0.42, 0], [0, -0.4], [-0.42, 0]])) for (const e of [-0.15, 0.15]) { const { way } = frame(r); mesh.quad(at(...p), at(...q), push(top, [way, e * 2]), push(top, [way, e * 2]), black, KINDS.frame) } } },
  mast_antennas({ mesh }) {
    const { wide, high, pitch } = gear.antenna
    for (const [r, count] of gear.antennas) {
      const spots = every(0, count - 1).map(i => (i - (count - 1) / 2) * pitch), at = (a, e, z) => berth(r, 0.45, z, a + e * wide / 2)
      for (const [i, a] of spots.entries()) {
        for (const e of [-1, 1]) mesh.beam(at(a, e, -0.4), at(a, e, high - (i % 3) * 0.12), 0.1, black, KINDS.frame); for (const z of [0.55, 1.5]) mesh.beam(at(a, -1, z), at(a, 1, z), 0.07, black, KINDS.frame)
        crate(mesh, r, at(a, 0, 1.15 - (i % 2) * 0.2), [0.3, 0.2, 0.4], i % 3 === 1 ? grey : black, KINDS.frame); crate(mesh, r, at(a, 0, 0.3), [0.4, 0.25, 0.45], i % 2 ? black : albedo(0x8a8462, 0.9), KINDS.frame)
      }
      if (count > 2) mesh.beam(at(spots[0], -1, high - 0.55), at(spots.at(-1), 1, high - 0.55), 0.05, black, KINDS.frame)
    }
  },
  mast_equipment_racks({ mesh }) {
    const { wide, high, poles } = gear.rack
    for (const r of gear.racks) {
      const at = (e, z) => berth(r, 0.4, z, e * wide / 2)
      for (const e of [-1, 1]) { mesh.beam(at(e, -0.8), at(e, poles), 0.1, black, KINDS.frame); for (const z of [poles - 0.7, poles - 0.25]) mesh.beam(at(e - 0.15, z), at(e + 0.15, z), 0.06, black, KINDS.frame); crate(mesh, r, at(e * 0.93, poles - 0.2), [0.2, 0.2, 0.3], black, KINDS.frame) }
      for (const z of [-0.2, 0.45, 1.15, high]) mesh.beam(at(-1, z), at(1, z), 0.07, black, KINDS.frame); mesh.beam(at(0, -0.8), at(0, high), 0.08, black, KINDS.frame)
      for (const [e, z, w, h] of [[-0.68, 0.8, 0.7, 0.5], [-0.28, 0.15, 0.55, 0.5], [0.3, 0.8, 0.6, 0.55], [0.68, 0.15, 0.7, 0.5], [0.7, 1.5, 0.5, 0.45], [-0.35, 1.45, 0.5, 0.35]]) crate(mesh, r, at(e, z), [w, 0.35, h], z > 1.4 ? grey : black, KINDS.frame)
    }
  },

  screen_supports({ mesh }) {
    for (const [name, { x, y: [y0, y1], z: [z0, z1] }] of Object.entries(boards.lit)) {
      const out = Math.sign(x), low = z0 - boards.sill[name], sign = boards.signs[name], stubs = every(0, 4).map(i => mix(y0 + 0.2, y1 - 0.2, i / 4)), side = boards.posts[name]
      for (const y of stubs) mesh.beam([x + out * 0.2, y, low + 0.05], [x + out * 0.2, y, sign.z[0]], 0.14, steel, KINDS.steel)
      for (const y of stubs.slice(1, 4)) { mesh.beam([x + out * 0.8, y, z1 - 1], [x + out * 0.8, y, low], 0.25, grey, KINDS.steel); mesh.beam([x + out * 0.8, y, z0 + 5], [x + out * 6, y, z0 + 3.4], 0.2, grey, KINDS.steel) }
      for (const d of [0.05, 0.4]) mesh.beam([x + out * d, side + Math.sign(side) * d * 0.4, z1 + 0.2], [x + out * d, side + Math.sign(side) * d * 0.4, sign.z[0]], 0.13, steel, KINDS.steel); for (const i of every(0, 6)) { const z = mix(low, z1, i / 6); mesh.beam([x + out * 0.05, side, z], [x + out * 0.4, side + Math.sign(side) * 0.16, z], 0.07, steel, KINDS.steel) }
    }
  },
  screen_side_boxes({ mesh }) { const { x, y, size: [w, d, h] } = boards.side_boxes; for (const at of y) mesh.box([x, at, boards.lit.north.z[0] + 0.55], [0, w / 2, 0], [d / 2, 0, 0], [0, 0, h / 2], white, KIND.plain) }
}
