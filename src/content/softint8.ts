// Chapter 3, last part: the soft-argmax network as 8-bit integers. src/data/cube/int8/*.json are byte copies of
// mujoco-cube-pose-cnn runs/hard_softargmax/int8_report*.json (scripts/sources.json pins the commit): static INT8
// (QDQ, MinMax, per-channel, 200 training images for calibration), scored on the 2000 validation images, with a
// different part of the graph left in float in each file.
import all from '../data/cube/int8/int8_report.json'
import act16 from '../data/cube/int8/int8_report_a16w8.json'
import expect from '../data/cube/int8/int8_report_fp32expect.json'
import kp from '../data/cube/int8/int8_report_fp32kp.json'
import softmax from '../data/cube/int8/int8_report_fp32smonly.json'
import head from '../data/cube/int8/int8_report_fp32softargmax.json'
import mech from '../data/cube/int8/int8_mechanism.json'
import { methods } from './detect'

const FILES = { all, softmax, expect, head, kp, act16 }
export type VariantId = 'fp32' | keyof typeof FILES
export interface Variant {
  id: VariantId
  medianMm: number
  biasMm: number // mean radial error: negative = estimates pulled toward the image centre
  time: number // model time on one thread as a share of the fp32 time measured in the same session
  kb: number
}
export const VARIANTS: Variant[] = [
  { id: 'fp32', medianMm: all.fp32.xy_median_mm, biasMm: all.fp32.radial_bias_mm, time: 1, kb: all.bytes.fp32 / 1000 },
  ...(Object.keys(FILES) as (keyof typeof FILES)[]).map((id) => {
    const f = FILES[id]
    return { id, medianMm: f.int8.xy_median_mm, biasMm: f.int8.radial_bias_mm, time: f.latency_ms_p50_1t.int8 / f.latency_ms_p50_1t.fp32, kb: f.bytes.int8 / 1000 }
  }),
]
export const variant = (id: VariantId) => VARIANTS.find((v) => v.id === id)!
/** The hand-written baseline of chapter 2 (OpenCV + one fitted scalar), median error in mm. */
export const CLASSICAL_MM = methods.find((m) => m.id === 'calib')!.median
export const SETUP = { calib: all.calib_images, val: all.val_images, ort: all.ort, ms: all.latency_ms_p50_1t }
// int8_mechanism.json: 8-bit rounding simulated in PyTorch inside the head only (logits, probability map, or both),
// everything else float, same 200 calibration images.
export const MECHANISM = (['logits', 'probability_map', 'both'] as const).map((id) => ({ id, medianMm: mech.rows[id].xy_median_mm, biasMm: mech.rows[id].radial_bias_mm }))
export const MECH_FP32_MM = mech.rows.fp32.xy_median_mm
