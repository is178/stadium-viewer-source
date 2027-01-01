import { buildConcourse } from './rooms-concourse.js'
import { buildFar } from './rooms-far.js'
import { buildFront } from './rooms-front.js'
import { buildMain } from './rooms-main.js'
import { pen } from './pen.js'

export const tints = { white: 0xd8dadd, red: 0xb52a30, lime: 0x9dbf3a, blue: 0x1c7fc0, sky: 0x1477b8, navy: 0x1a2368, green: 0x1c5a4b, black: 0x1b1c20, maroon: 0x7a2630 }
const boards = { main_band_signs: ['red', 'white', 'lime'], main_low_signs: ['white', 'sky'], upper_signs_north: ['white', 'red', 'blue', 'navy', 'lime', 'green'], upper_signs_south: ['black', 'white', 'red', 'navy', 'maroon'], screen_board_north: ['white', 'red'], screen_board_south: ['white'] }
export const signNames = Object.entries(boards).flatMap(([name, list]) => list.map(tint => [`${name}:${tint}`, tints[tint]]))

export const light = {
  natural_turf: 0x60a94b, turf_edge_strip: 0xdcaa78, artificial_turf: 0xa09f52, new_turf_patches: 0x66873f, futsal_lines: 0xa2a262, running_loop_line: 0xaeae74, faint_box_lines: 0xa6a668, tech_area_lines: 0xf2f2ee, gate_floors: 0x5c8a78, 'gate_floors:raised': 0x5c8a78, 'gate_floors:in': 0x1d2b27, wing_foot_strips: 0x5f9683, main_walk_floor: 0x41645d, main_walk_plates: 0x8f918e,
  front_curb: 0xcfc4b0, front_gutter: 0x3f3e39, front_white_boards: 0xece4da,
  'main_undercroft:lid': 0x3b3e40, 'main_undercroft:dim': 0x3d4144, 'main_undercroft:panel': 0x8b9399, main_undercroft_doors: 0x26302d, 'main_undercroft_doors:way': 0x1b1e20, main_undercroft_columns: 0x7f8587, main_walk_curb: 0xaeb1ae, 'main_walk_curb:end': 0xe0e2e2,
  player_ramps: 0x3c5f58, 'player_ramps:side': 0x7b7f7e, 'player_ramps:edge': 0xaeb1ae, ramp_end_walls: 0x4d5153, 'ramp_end_walls:beam': 0xb4b7b5, player_canopy: 0xd3d6dc, 'player_canopy:in': 0x3a3d42,
  concourse_floor: 0x4a4a45, concourse_ceiling: 0x2e302c, 'concourse_ceiling:beam': 0x353731, concourse_back_wall: 0x2b2d29, 'concourse_back_wall:edge': 0x3f413b, concourse_columns: 0x6b6d5c, concourse_windows: 0x9fb6c4, 'concourse_windows:bar': 0x2f322e, concourse_big_windows: 0xa6bccb, 'concourse_big_windows:bar': 0x3a3e3a, concourse_slits: 0xacc0cd, concourse_stairs: 0x1f211f, main_concourse_windows: 0x9fb6c4, 'main_concourse_windows:bar': 0x2f322e, 'main_concourse_windows:lamp': 0xc9ab92, concourse_vents: 0x3f463f, concourse_doors: 0x4a525a,
  main_room_wall: 0x9aa3ad, 'main_room_wall:cap': 0xb5bcc2, 'main_room_wall:floor': 0x77797a, main_room_tile_walls: 0xa7b8cb, main_room_gaps: 0x1c1f22, main_room_centre: 0x767e87, 'main_room_centre:window': 0x2f3b3f, 'main_room_centre:post': 0x8a9292, main_room_glass: 0x3a4046, 'main_room_glass:in': 0x4c4b43, 'main_room_glass:frame': 0xb4babd, main_room_dividers: 0x9aa1a6, 'main_room_dividers:back': 0x3c4044, main_room_doors: 0xc9cdd0, 'main_room_doors:dark': 0x1c2024,
  main_upper_facade: 0x7b817f, 'main_upper_facade:under': 0x2f3335, 'main_upper_facade:top': 0x6d7270, 'main_upper_facade:sill': 0x8d9290, main_upper_recess: 0x35393b, main_upper_windows: 0x7f9198, 'main_upper_windows:blind': 0xa4b3b4, 'main_upper_windows:open': 0x23282b, 'main_upper_windows:frame': 0x9a8e84, 'main_upper_windows:post': 0xc3c8c8, main_upper_end_walls: 0x7b817f, 'main_upper_end_walls:top': 0x6d7270, main_upper_end_windows: 0x7f9198, 'main_upper_end_windows:post': 0xc3c8c8,
  ...Object.fromEntries(signNames), ...Object.fromEntries(Object.keys(boards).map(name => [name + ':edge', 0x9a9c9e])),
  screen_base_walls: 0xc0bdb0, 'screen_base_walls:south': 0xa9ada8, screen_side_walls: 0x8d8371, 'screen_side_walls:top': 0xb3a88f, 'screen_side_walls:slot': 0x17181a, rear_light_panels: 0xdcdcd6, 'rear_light_panels:pane': 0xb9c8d0, 'rear_light_panels:frame': 0xa9adaf, back_name_sign: 0xb9bab8, 'back_name_sign:text': 0xa8655d, 'back_name_sign:edge': 0x8d8f8e,
  outside_trees: 0x5a7038, outside_arena: 0xdfe8ec, 'outside_arena:window': 0x7f97ad, outside_building_east: 0xbdaa97, outside_ground: 0x9a9b92
}
export const clear = ['concourse_windows', 'concourse_big_windows', 'concourse_slits', 'main_concourse_windows', 'main_room_glass', 'rear_light_panels:pane']
export const ground = ['natural_turf', 'turf_edge_strip', 'artificial_turf', 'new_turf_patches', 'futsal_lines', 'running_loop_line', 'faint_box_lines', 'tech_area_lines', 'gate_floors', 'wing_foot_strips', 'main_walk_floor', 'main_walk_plates']

export function build(add, fine = true) {
  const draw = pen(add)
  for (const part of [buildFront, buildConcourse, buildMain, buildFar]) part(draw, fine)
}
