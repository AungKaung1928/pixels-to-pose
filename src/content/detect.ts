// Chapter: classical or learned? `hard` regime (random cube hue, light and table shade), val split, n = 2000, CPU only.
// src/data/cube/*.json are byte copies of mujoco-cube-pose-cnn runs/<run>/metrics.json and
// runs/hard_softargmax/onnx_report.json at CUBE_SOURCE.commit; detect.test.ts pins their hashes.
import red from '../data/cube/baseline_red.json'
import sat from '../data/cube/baseline_sat.json'
import calib from '../data/cube/baseline_v2.json'
import flat from '../data/cube/hard_flat.json'
import soft from '../data/cube/hard_softargmax.json'
import onnx from '../data/cube/onnx_report.json'

export const CUBE_SOURCE = {
  repo: 'AungKaung1928/mujoco-cube-pose-cnn',
  commit: '5ff436a09880a1e79d09f4db78f3f600d87665f8',
  sha256: {
    'baseline_red.json': 'e9cb671c1d17d0bf18dc7a272e81df4282ef5b28354d53b7db3972ba0ea6cba1',
    'baseline_sat.json': 'fc91b10c338d39d3df789709c3e88096ebb0f3673151ed64797b68661d4f7699',
    'baseline_v2.json': 'a453c0fa5a4ca20657e23c0281f36af124643a950f302927c21aea7fa7c35970',
    'hard_flat.json': '928bcb1540a7579380d8a2ddae4859b779c2b40c881526d569b8614197545765',
    'hard_softargmax.json': '360c910da67df87a1b33ff19bf61e497f495b05accadc99d80edb5d8a166707c',
    'onnx_report.json': 'f4fbc989363e784245dcd5fafbaee8aad114630eef027e3cdbda4a8ef7f9eb65',
  },
}

// Labels follow the source code at the pinned commit: baseline_cv.py mask_sat is a saturation threshold and the
// largest contour above it is taken (not the most saturated region); train.py sets 8 torch threads before it times
// one image, so both PyTorch rows are 8-thread times (docs/RESULTS.md: "0.65 ms in PyTorch eager on 8 threads").
// The CNN rows regress a pose for every image (no detection step), so detected = n = 2000 by construction.
// Latencies with no committed file: the source README's table reruns these (its test_readme.py says so);
// the committed files hold noisier 2 s timings (0.13 / 0.13 / 0.19 ms, written on a busy machine, and 0.27 ms for ONNX Runtime 1 thread).
export const README_RERUN_MS = { hue: 0.06, sat: 0.05, calib: 0.06, ort1: 0.23 }

export interface Method {
  id: string
  label: { en: string; ja: string }
  params: number
  detected: number // images where the method finds the cube, out of n
  n: number
  median: number // mm, position error
  p95: number // mm
  ms: number // latency per image
}

export const methods: Method[] = [
  { id: 'hue', label: { en: 'OpenCV, fixed red hue', ja: 'OpenCV、赤色の固定色相' }, params: 0, detected: red.detected, n: red.n, median: red.xy_median_mm, p95: red.xy_p95_mm, ms: README_RERUN_MS.hue },
  { id: 'sat', label: { en: 'OpenCV, saturation threshold, largest blob', ja: 'OpenCV、彩度のしきい値、最大の領域' }, params: 0, detected: sat.detected, n: sat.n, median: sat.xy_median_mm, p95: sat.xy_p95_mm, ms: README_RERUN_MS.sat },
  { id: 'calib', label: { en: 'OpenCV + one scalar fitted on training data', ja: 'OpenCV + 学習データでフィットしたスカラー 1 つ' }, params: 1, detected: calib.detected, n: calib.n, median: calib.xy_median_mm, p95: calib.xy_p95_mm, ms: README_RERUN_MS.calib },
  { id: 'flatten', label: { en: 'CNN, flatten head, PyTorch, 8 threads', ja: 'CNN、flatten ヘッド、PyTorch、8 スレッド' }, params: flat.params, detected: 2000, n: 2000, median: flat.xy_median_mm, p95: flat.xy_p95_mm, ms: flat.latency_ms },
  { id: 'softargmax', label: { en: 'CNN, soft-argmax head, PyTorch, 8 threads', ja: 'CNN、soft-argmax ヘッド、PyTorch、8 スレッド' }, params: soft.params, detected: 2000, n: 2000, median: soft.xy_median_mm, p95: soft.xy_p95_mm, ms: soft.latency_ms },
  { id: 'ort1', label: { en: 'Same CNN, ONNX Runtime, 1 thread', ja: '同じ CNN、ONNX Runtime、1 スレッド' }, params: soft.params, detected: 2000, n: 2000, median: onnx.onnx.xy_median_mm, p95: onnx.onnx.xy_p95_mm, ms: README_RERUN_MS.ort1 },
  { id: 'ort8', label: { en: 'Same CNN, ONNX Runtime, 8 threads', ja: '同じ CNN、ONNX Runtime、8 スレッド' }, params: soft.params, detected: 2000, n: 2000, median: onnx.onnx.xy_median_mm, p95: onnx.onnx.xy_p95_mm, ms: onnx.latency_ms['8'] },
]

/** Detection rate in %, one decimal, rounded half up on integers (217 / 2000 -> 10.9). */
export const detectPct = (m: Method) => (Math.round((m.detected * 1000) / m.n) / 10).toFixed(1)

export type Stat = 'median' | 'p95'

/** Methods that always find the cube and stay within `tolMm` on the chosen statistic. */
export function passing(tolMm: number, stat: Stat): Method[] {
  return methods.filter((m) => m.detected === m.n && m[stat] <= tolMm)
}

/** The fastest passing method, or null when none passes. */
export function cheapest(tolMm: number, stat: Stat): Method | null {
  const p = passing(tolMm, stat)
  return p.length ? p.reduce((a, b) => (b.ms < a.ms ? b : a)) : null
}
