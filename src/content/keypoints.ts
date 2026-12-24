import { methods } from './detect'
// Two networks on the same data (mujoco-cube-pose-cnn, docs/RESULTS.md point 5): the flatten and soft-argmax rows of detect.ts.
// They share three conv blocks; the flatten one has a fourth (model.py at the pinned commit, counted in prose.test.ts).
export const HEADS = (['flatten', 'softargmax'] as const).map((id) => {
  const m = methods.find((x) => x.id === id)!
  return { id, params: `${Math.round(m.params / 1000)}k`, median: m.median, p95: m.p95, ms: m.ms }
})

// Setting the chapter opens on: blob position (cells) and softmax sharpness. Illustration, 16 cells.
export const KP_DEFAULT = { cells: 16, x0: 7.4, beta: 5 }
