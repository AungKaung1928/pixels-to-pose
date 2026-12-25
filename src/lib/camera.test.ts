import { describe, expect, it } from 'vitest'
import { MEASURED_SILHOUETTE, SILHOUETTE_FILE } from '../content/camera'
import { averagedFloor, metresPerPixel, silhouettePixels, topFacePixels } from './camera'

describe('pinhole numbers match mujoco-cube-pose-cnn README', () => {
  const m = metresPerPixel(0.42, 45, 128)
  it('1 px = 2.72 mm (367.9 px/m)', () => {
    expect(m * 1000).toBeCloseTo(2.72, 2)
    expect(1 / m).toBeCloseTo(367.9, 0)
  })
  // The camera sees the top face, 3 cm nearer the lens than the cube centre. Counted on the 2,000 `easy`
  // validation images of mujoco-cube-pose-cnn (runs/silhouette_pixels.json): 562 to 608 pixels, median 584.
  // The centre-plane count (about 487) is outside that range.
  it('the counted range is the run file’s, and the file’s own pinhole numbers are this module’s', () => {
    expect(MEASURED_SILHOUETTE).toEqual({ images: 2000, min: 562, median: 584, max: 608 })
    expect([SILHOUETTE_FILE.regime, SILHOUETTE_FILE.split]).toEqual(['easy', 'val'])
    expect(m * 1000).toBeCloseTo(SILHOUETTE_FILE.mm_per_px, 3)
    expect(silhouettePixels(0.06, m)).toBeCloseTo(SILHOUETTE_FILE.pinhole_px2.at_cube_centre_plane, 0)
    expect(topFacePixels(0.06, 0.42, 45, 128)).toBeCloseTo(SILHOUETTE_FILE.pinhole_px2.top_face, 0)
    expect(averagedFloor(m, MEASURED_SILHOUETTE.median) * 1000).toBeCloseTo(SILHOUETTE_FILE.sqrt_n_floor_mm.with_median, 3)
  })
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
