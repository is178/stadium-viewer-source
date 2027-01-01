import { buildBorders } from './borders.js'
import { buildCorners } from './corners.js'
import { buildLower } from './lower.js'
import { buildUpper } from './upper.js'

export const light = {
  lower_steps: 0xc2b5a4, lower_aisles: 0xcfc3b2, lower_back_gates: 0xb7ab9b, lower_front_walk: 0xa1978a, upper_steps: 0xaba08f, 'upper_steps:bare': 0xbfb093, 'upper_steps:dim': 0x8d8371, upper_aisles: 0xb5ad9f, upper_front_walk: 0x565047, upper_cross_aisle: 0xa3988a, upper_cross_wall: 0xbaad91, upper_back_walk: 0x9c9284,
  lower_front_wall: 0xb5ad9e, 'lower_front_wall:in': 0x6d675d, 'lower_front_wall:cap': 0xe3dfd8, 'lower_front_wall:face': 0xd4d2cd, 'lower_front_wall:gap': 0x8d8a84, main_centre_front_wall: 0xb9b6ae, 'main_centre_front_wall:cap': 0xd9d8d5, 'main_centre_front_wall:in': 0x8b877f,
  main_wheel_floor: 0x7e7e83, main_wheel_back_wall: 0xb0aaa0, main_wheel_landing: 0x9c9fa1, 'main_wheel_landing:edge': 0x494949, main_wheel_stairs: 0x9c9fa1, main_wheel_tunnel: 0xa59b8c, 'main_wheel_tunnel:deep': 0x2b2a29, main_centre_mouths: 0x979a9a, 'main_centre_mouths:back': 0x8c9390, 'main_centre_mouths:cap': 0x9a9b96, 'main_centre_mouths:deep': 0x26262a, main_centre_dividers: 0xbfb9ad, 'main_centre_dividers:cap': 0xb4b9be, main_centre_low_wall: 0xc4c4c2,
  border_walls: 0xcfc3b2, 'border_walls:cap': 0x8d8371, 'border_walls:upper': 0xb5ad9f, 'border_walls:upper:cap': 0x7d756a,
  wheel_deck: 0x8f7a62, 'wheel_deck:board': 0xdfe3e5, 'wheel_deck:under': 0x7d756a,
  upper_mouths: 0xb3a893, 'upper_mouths:plate': 0xd7d3c9, 'upper_mouths:cap': 0xc4b9a4, 'upper_mouths:deep': 0x232326, upper_mouth_stairs: 0xb0a694,
  upper_band_lip: 0x7d7b68, upper_band_wall: 0x857f75, upper_front_wall: 0xcecbc6, 'upper_front_wall:cap': 0xdddcda, 'upper_front_wall:in': 0x9a9385, ribbon_led: 0x181a1e,
  gate_wings: 0xb9b3a6, 'gate_wings:cap': 0xd6d2c9, 'gate_wings:in': 0x85857e, corner_gates: 0xbdb6a9, 'corner_gates:cap': 0xd6d2c9, 'corner_gates:in': 0x85857e, 'corner_gates:under': 0x55524c,
  gate_wing_undersides: 0x8f8c86, 'gate_wing_undersides:deep': 0x1b1c1e, corner_pillars: 0xa9a7a2, 'corner_pillars:jamb': 0xa9a7a2, 'corner_pillars:side': 0x8b8683, gate_interiors: 0x2b2c2e, 'gate_interiors:deep': 0x0f1012, 'gate_interiors:light': 0x8c7058, corner_gate_beam: 0xe4d8c9, gate_signs: 0x1c2838
}
export function build(add, fine = true) {
  for (const part of [buildLower, buildUpper, buildCorners, buildBorders]) part(add, fine)
}
