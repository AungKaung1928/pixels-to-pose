import sanity from '../data/sanity_ap.json'
// IoU of a w x h box and the same box shifted d px along x: (w - d) / (w + d) for 0 <= d < w
// (mujoco-clutter-detect docs/RESULTS.md, Step 2a). COCO AP@[.5:.95] averages AP over the IoU
// thresholds 0.50, 0.55, ..., 0.95.

export function iouShift(w: number, d: number): number {
  return d >= w ? 0 : (w - d) / (w + d)
}

export const THRESHOLDS = Array.from({ length: 10 }, (_, i) => Math.round((0.5 + 0.05 * i) * 100) / 100)

/** Thresholds a match with this IoU counts as correct at (small epsilon for float ties). */
export function passedThresholds(iou: number): number[] {
  return THRESHOLDS.filter((t) => iou >= t - 1e-9)
}

/** Measured on the real detector pipeline, every box shifted by d px (docs/RESULTS.md table).
 * src/data/sanity_ap.json is a byte copy of the source file; iou.test.ts pins its hash. */
export const MAP_SOURCE = {
  repo: 'AungKaung1928/mujoco-clutter-detect',
  path: 'runs/sanity_ap.json',
  commit: '07a11bb7d95d2a452f35104dc98d7097d92afcb4',
  sha256: 'e9d2bb76eb8ffbd3015f77698c0734cd1d8e9a04da3dc6c38a2947c0820be0a0',
}
export const SHIFTS_SHOWN = [0, 2, 4, 7, 12]
export const measured = SHIFTS_SHOWN.map((d) => {
  const s = sanity.shift[String(d) as keyof typeof sanity.shift]
  return { d, map: s.mAP, ap50: s.AP50 }
})
