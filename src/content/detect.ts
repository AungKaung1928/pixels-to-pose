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
  commit: '08f1675f3c603110e7a986171da9e43a1ca005a3',
  sha256: {
    'baseline_red.json': '84560e5bc1a77150f844f8999c88ac216ab22a3746b41195addd6556fa44aba2',
    'baseline_sat.json': 'e4e2b1cccb13ffb5521e91011fb3a287184834c7426181e390a4b08b19692a2d',
    'baseline_v2.json': '2d88e178f584171463bd4676b2c87d47a2447a9ecdcef4c5d32588a38d53e1a8',
    'hard_flat.json': '928bcb1540a7579380d8a2ddae4859b779c2b40c881526d569b8614197545765',
    'hard_softargmax.json': '360c910da67df87a1b33ff19bf61e497f495b05accadc99d80edb5d8a166707c',
    'onnx_report.json': 'f4fbc989363e784245dcd5fafbaee8aad114630eef027e3cdbda4a8ef7f9eb65',
  },
}

// The CNN rows regress a pose for every image (no detection step), so detected = n = 2000 by construction.
// Latencies with no committed file: the source README's table reruns these (its test_readme.py says so);
// the committed files hold noisier 2 s timings (0.10 / 0.06 / 0.08 ms and 0.27 ms for ONNX Runtime 1 thread).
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
  { id: 'sat', label: { en: 'OpenCV, most saturated blob', ja: 'OpenCV、最も彩度の高い領域' }, params: 0, detected: sat.detected, n: sat.n, median: sat.xy_median_mm, p95: sat.xy_p95_mm, ms: README_RERUN_MS.sat },
  { id: 'calib', label: { en: 'OpenCV + one scalar fitted on training data', ja: 'OpenCV + 学習データでフィットしたスカラー 1 つ' }, params: 1, detected: calib.detected, n: calib.n, median: calib.xy_median_mm, p95: calib.xy_p95_mm, ms: README_RERUN_MS.calib },
  { id: 'flatten', label: { en: 'CNN, flatten head, PyTorch', ja: 'CNN、flatten ヘッド、PyTorch' }, params: flat.params, detected: 2000, n: 2000, median: flat.xy_median_mm, p95: flat.xy_p95_mm, ms: flat.latency_ms },
  { id: 'softargmax', label: { en: 'CNN, soft-argmax head, PyTorch', ja: 'CNN、soft-argmax ヘッド、PyTorch' }, params: soft.params, detected: 2000, n: 2000, median: soft.xy_median_mm, p95: soft.xy_p95_mm, ms: soft.latency_ms },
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
