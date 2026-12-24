import { describe, expect, it } from 'vitest'
import { argmax, blob, softArgmax, softmax } from './softargmax'

describe('soft-argmax', () => {
  it('softmax sums to 1', () => {
    expect(softmax([1, 2, 3], 4).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
  })
  it('argmax snaps to a whole cell: up to half a cell of error', () => {
    expect(argmax(blob(16, 7.4))).toBe(7)
  })
  it('soft-argmax recovers a sub-cell position', () => {
    expect(Math.abs(softArgmax(blob(16, 7.4), 5) - 7.4)).toBeLessThan(0.01)
  })
  it('at the opening sharpness (5) it beats argmax everywhere on the slider (2 to 13 cells)', () => {
    for (let x0 = 2; x0 <= 13.001; x0 += 0.05) expect(Math.abs(softArgmax(blob(16, x0), 5) - x0)).toBeLessThan(0.5)
  })
  it('a flat softmax (sharpness 1) pulls an edge blob several cells toward the middle, worse than argmax', () => {
    const s = softArgmax(blob(16, 3), 1)
    expect(s - 3).toBeGreaterThan(3)
    expect(s).toBeLessThan(7.5)
    expect(Math.abs(argmax(blob(16, 3)) - 3)).toBeLessThanOrEqual(0.5)
  })
  it('very sharp softmax falls back to argmax', () => {
    expect(softArgmax(blob(16, 7.4), 2000)).toBeCloseTo(7, 3)
  })
})
