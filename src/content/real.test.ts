import { describe, expect, it } from 'vitest'
import { THRESHOLDS } from '../lib/iou'
import raw from '../data/ap_by_iou.json?raw'
import { COUNTS, IOU_THRS, SOURCE, realGap } from './real'

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length

describe('sim vs real AP curves (mujoco-clutter-detect runs/ap_by_iou.json)', () => {
  for (const [name, c] of Object.entries(realGap)) {
    it(`${name}: one value per IoU threshold`, () => {
      expect(c.sim).toHaveLength(THRESHOLDS.length)
      expect(c.real).toHaveLength(THRESHOLDS.length)
    })
    it(`${name}: mAP is the mean of its curve (4-digit rounding)`, () => {
      expect(Math.abs(mean(c.sim) - c.simMap)).toBeLessThan(2e-4)
      expect(Math.abs(mean(c.real) - c.realMap)).toBeLessThan(2e-4)
    })
    it(`${name}: AP never rises with a stricter threshold`, () => {
      for (const k of ['sim', 'real'] as const)
        for (let i = 1; i < 10; i++) expect(c[k][i]).toBeLessThanOrEqual(c[k][i - 1])
    })
  }
})

describe('data file = source file at the pinned commit', () => {
  it('sha256 of src/data/ap_by_iou.json matches SOURCE.sha256', async () => {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
    const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
    expect(hex).toBe(SOURCE.sha256)
  })
  it('thresholds and counts are the ones the chapter shows', () => {
    expect(IOU_THRS).toEqual([...THRESHOLDS])
    expect(COUNTS).toEqual({ sim: 2000, real: 50 })
  })
  it('headline numbers (overview card + chapter readout)', () => {
    expect(realGap.hard.simMap).toBe(0.9107)
    expect(realGap.hard.realMap).toBe(0.0063)
    expect(realGap.easy.simMap).toBe(0.1798)
    expect(realGap.easy.realMap).toBe(0.0002)
  })
})
