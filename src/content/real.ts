// AP per IoU threshold (0.50 ... 0.95), mean over classes: the two scratch detectors scored on
// hard/val renders (2,000 images) and on 50 real HOPE photos (eval_real_hope.py, docs/RESULTS.md Step 7).
// src/data/ap_by_iou.json is a byte copy of the source file; SOURCE pins where it came from and real.test.ts its hash.
import data from '../data/ap_by_iou.json'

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
