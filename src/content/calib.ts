// Chapter 7, "does the calibration method matter?". src/data/int8/quant_{minmax,entropy,percentile}.json are byte
// copies of mujoco-clutter-detect runs/ (scripts/sources.json pins the commits): the same static INT8 recipe with three
// ways of choosing each activation's range from the 200 calibration images.
import entropy from '../data/int8/quant_entropy.json'
import minmax from '../data/int8/quant_minmax.json'
import percentile from '../data/int8/quant_percentile.json'

const FILES = { minmax, entropy, percentile }
export type CalibId = keyof typeof FILES
export const CLASS_NAMES = ['box', 'cylinder', 'sphere'] as const // order of ap_per_class (common.py CLASSES)
export const FP32 = { map: minmax.ref.score.mAP, perClass: minmax.ref.score.ap_per_class }
export const CALIB = (Object.keys(FILES) as CalibId[]).map((id) => {
  const f = FILES[id]
  return { id, map: f.score.mAP, drop: f.mAP_drop, perClass: f.score.ap_per_class, dropPerClass: f.ap_drop_per_class, sha: f.sha256, ms1: f.latency_ms['1t'], images: f.calib_images }
})
export const calib = (id: CalibId) => CALIB.find((c) => c.id === id)!
export const SAME_GRAPH = calib('minmax').sha === calib('entropy').sha
/** The percentile the source repo's quantize.py passes to ONNX Runtime (CalibPercentile); it is not in the run file. */
export const PERCENTILE = 99.99
