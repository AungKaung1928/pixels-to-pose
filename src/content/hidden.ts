// Chapter 4, "what one number hides". Both files are already in src/data/int8 (byte copies of mujoco-clutter-detect
// runs/baseline_hard.json and runs/quant_minmax.json, see int8.ts): the classical pipeline and the fp32 detector on the
// same 2000 validation images, split by class and by how much of each object is visible.
import base from '../data/int8/baseline_hard.json'
import qm from '../data/int8/quant_minmax.json'

const classical = base['bgsub+ws']
const learned = qm.ref.score
export const HIDDEN_CLASSES = ['box', 'cylinder', 'sphere'] as const // order of ap_per_class (common.py CLASSES)
export const BANDS = ['0.9-1.0', '0.5-0.9', '0.0-0.5'] as const
export type Band = (typeof BANDS)[number]
export const WHOLE = { classical: classical.mAP, learned: learned.mAP }
export const PER_CLASS = HIDDEN_CLASSES.map((cls, i) => ({ cls, classical: classical.ap_per_class[i], learned: learned.ap_per_class[i] }))
// Recall at IoU 0.5 with the class required to match, mean of the three per-class recalls (ap.py recall_by_visibility).
export const BY_VISIBLE = BANDS.map((band) => ({ band, n: learned.vis_n[band], classical: classical.vis_recall[band], learned: learned.vis_recall[band] }))
export const OBJECTS = BY_VISIBLE.reduce((a, b) => a + b.n, 0)
const spread = (v: number[]) => Math.max(...v) - Math.min(...v)
export const SPREAD = { classical: spread(classical.ap_per_class), learned: spread(learned.ap_per_class) }
export const AP50 = { aware: classical.AP50, agnostic: classical.agnostic_AP50 }
