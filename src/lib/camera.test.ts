import { describe, expect, it } from 'vitest'
import { MEASURED_SILHOUETTE } from '../content/camera'
import { averagedFloor, metresPerPixel, silhouettePixels, topFacePixels } from './camera'

describe('pinhole numbers match mujoco-cube-pose-cnn README', () => {
  const m = metresPerPixel(0.42, 45, 128)
  it('1 px = 2.72 mm (367.9 px/m)', () => {
    expect(m * 1000).toBeCloseTo(2.72, 2)
    expect(1 / m).toBeCloseTo(367.9, 0)
  })
  // The camera sees the top face, 3 cm nearer the lens than the cube centre. Counted on the 2,000 `easy`
  // validation images of mujoco-cube-pose-cnn with the red mask of baseline_cv.py (2026-12-24):
  // 532 to 656 pixels, median 576. The centre-plane count (about 487) is outside that range.
  it('the top face of the 6 cm cube covers about 565 pixels, inside the range counted on the renders', () => {
    const n = topFacePixels(0.06, 0.42, 45, 128)
    expect(Math.round(n)).toBe(565)
    expect(n).toBeGreaterThan(MEASURED_SILHOUETTE.min)
    expect(n).toBeLessThan(MEASURED_SILHOUETTE.max)
    expect(silhouettePixels(0.06, m)).toBeLessThan(MEASURED_SILHOUETTE.min)
    expect(averagedFloor(m, n) * 1000).toBeCloseTo(0.11, 2)
  })
  it('doubling the distance doubles the pixel size', () => {
    expect(metresPerPixel(0.84, 45, 128)).toBeCloseTo(2 * m, 10)
  })
})
