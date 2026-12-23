// AP per IoU threshold (0.50 ... 0.95), mean over classes: the two scratch detectors scored on
// hard/val renders (2,000 images) and on 50 real HOPE photos (eval_real_hope.py, docs/RESULTS.md Step 7).
// src/data/ap_by_iou.json is a byte copy of the source file; SOURCE pins where it came from and real.test.ts its hash.
import data from '../data/ap_by_iou.json'
import gap from '../data/real_hope_gap.json'
import retrained from '../data/real_hope_texl.json'
import tex from '../data/texture_shift.json'
import texTable from '../data/texture_shift_table.json'
import texAfter from '../data/texture_shift_texl.json'

export const SOURCE = {
  repo: 'AungKaung1928/mujoco-clutter-detect',
  path: 'runs/ap_by_iou.json',
  commit: 'ef6e55c99b0c938afe318eb6ab5aaf563a5b82c1',
  sha256: 'd4ca56e4f0abd9890ad666a006f8e7e6b52c85c921e6a8691d5614d057909aab',
}

export type Curve = { sim: number[]; real: number[]; simMap: number; realMap: number }

const curve = (m: (typeof data.models)['det_hard_none']): Curve => ({
  sim: m.sim,
  real: m.real,
  simMap: m.sim_mAP,
  realMap: m.real_mAP,
})

export const realGap: Record<'easy' | 'hard', Curve> = {
  easy: curve(data.models.det_easy_none),
  hard: curve(data.models.det_hard_none),
}
export const IOU_THRS = data.iou_thrs
export const COUNTS = { sim: data.sim_images, real: data.real_images }

// Why the randomised (`hard`) model fails on photos: class-agnostic mAP@[.5:.95] from two more run files, byte copies of
// mujoco-clutter-detect runs/texture_shift.json (300 fresh renders per regime, inference only) and runs/real_hope_gap.json
// (the 50 photos, diagnostics that use the labels). `tex` and `texl` texture the objects AND the table;
// runs/texture_shift_table.json adds the `texl` scenes with plain objects. real.test.ts pins both hashes.
export const WHY_SOURCE = {
  'texture_shift.json': { commit: '973c89f44aecc1e7e219e1c11f7ce13d7abff3bf', sha256: '562a86e8af92ed90f9f067c85bd3b5c623618bd26ac71ecfb99cba96e1b04d57' },
  'texture_shift_table.json': { commit: 'b358d90fba14cab3c90ef7af0e409ebaee772962', sha256: '6801608bb5848ea862f83a386712757321709ac98f7a1ef6eca7c443ee5ddac3' },
  'real_hope_gap.json': { commit: '6f584a0a3d61b8c0fce3f02da53c6a37d7b511e8', sha256: 'a3964347dbbe1e2e70cabf942e620984bf9a873c92190c32718a1ef8e977d8e3' },
}
const masked = gap.models.hard.background_masked
export const TEX_RENDERS = tex.n
export const why = {
  sim: [
    { id: 'hard', v: tex.regimes.hard.agnostic_mAP },
    { id: 'table', v: texTable.regimes.table.agnostic_mAP },
    { id: 'tex', v: tex.regimes.tex.agnostic_mAP },
    { id: 'texl', v: tex.regimes.texl.agnostic_mAP },
  ],
  real: [
    { id: 'raw', v: gap.models.hard.rows.raw.agnostic_mAP },
    { id: 'grey', v: masked.background_grey.agnostic_mAP },
    { id: 'flat', v: masked.background_grey_objects_mean_colour.agnostic_mAP },
  ],
} as const

// The same detector trained again on textured renders (printed-label-like objects AND a textured table), measured once on
// the same 50 photos under a rule written before the training. Byte copies of runs/real_hope_texl.json and
// runs/texture_shift_texl.json; real.test.ts pins both hashes.
export const RETRAIN_SOURCE = {
  commit: '381783adacbc73c4e05a8d4dc9c9a118a99c35c1',
  sha256: {
    'real_hope_texl.json': '44da14e2faf0d05f8a1c749a7c00d87ca594ebd7fc2aec2d742342ce59ec2c29',
    'texture_shift_texl.json': 'acc54a0056caa0001234b9a1280fe8e59f92e451f893fdba94acc2d1cdc98cb9',
  },
}
const [before, after] = [retrained.models['det_hard_none.pt'], retrained.models['det_texl_none.pt']]
export const retrain = [
  { id: 'agnostic', before: before.agnostic_mAP, after: after.agnostic_mAP },
  { id: 'perClass', before: before.mAP, after: after.mAP },
  { id: 'plain', before: data.models.det_hard_none.sim_mAP, after: texAfter.hard_val.mAP },
] as const
export const RETRAIN_CI = retrained.paired.ci95_by_scene.map((v) => v.toFixed(4))
export const RETRAIN_TEXTURED = [tex.regimes.texl.agnostic_mAP, texAfter.regimes.texl.agnostic_mAP].map((v) => v.toFixed(4))
