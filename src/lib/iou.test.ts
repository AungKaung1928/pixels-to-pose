import { describe, expect, it } from 'vitest'
import raw from '../data/sanity_ap.json?raw'
import { MAP_SOURCE, THRESHOLDS, iouShift, measured, passedThresholds } from './iou'

describe('IoU under a shift (mujoco-clutter-detect README)', () => {
  it('matches the predicted IoU column for w = 28', () => {
    expect(iouShift(28, 2)).toBeCloseTo(0.867, 3)
    expect(iouShift(28, 4)).toBeCloseTo(0.75, 3)
    expect(iouShift(28, 7)).toBeCloseTo(0.6, 3)
    expect(iouShift(28, 12)).toBeCloseTo(0.4, 3)
    expect(iouShift(28, 30)).toBe(0)
  })
  it('ten COCO thresholds from 0.50 to 0.95', () => {
    expect(THRESHOLDS).toHaveLength(10)
    expect(THRESHOLDS[0]).toBe(0.5)
    expect(THRESHOLDS[9]).toBe(0.95)
  })
  it('a 4 px shift still passes 0.50 but fails 0.80 and up', () => {
    const p = passedThresholds(iouShift(28, 4))
    expect(p).toContain(0.5)
    expect(p).not.toContain(0.8)
  })
  it('AP50 is blind to a 4 px shift while mAP halves', () => {
    const r = measured.find((m) => m.d === 4)!
    expect(r.ap50).toBe(1)
    expect(r.map).toBeLessThan(0.5)
  })
})

describe('shift table = source file at the pinned commit (mujoco-clutter-detect runs/sanity_ap.json)', () => {
  it('sha256 of src/data/sanity_ap.json matches MAP_SOURCE.sha256', async () => {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
    const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
    expect(hex).toBe(MAP_SOURCE.sha256)
  })
  it('rows the chapter prints (4 decimals, as docs/RESULTS.md)', () => {
    expect(measured.map((r) => [r.d, r.map.toFixed(4), r.ap50.toFixed(4)])).toEqual([
      [0, '1.0000', '1.0000'],
      [2, '0.7309', '1.0000'],
      [4, '0.4639', '1.0000'],
      [7, '0.1415', '0.6873'],
      [12, '0.0057', '0.0480'],
    ])
  })
})
