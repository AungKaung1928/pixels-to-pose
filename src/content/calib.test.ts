import { describe, expect, it } from 'vitest'
import entropy from '../data/int8/quant_entropy.json'
import minmax from '../data/int8/quant_minmax.json'
import percentile from '../data/int8/quant_percentile.json'
import { CALIB, CLASS_NAMES, FP32, SAME_GRAPH, calib } from './calib'
import { rows } from './int8'

describe('calibration methods (mujoco-clutter-detect runs/quant_{minmax,entropy,percentile}.json)', () => {
  it('rows: mAP, loss against fp32, box AP', () => {
    expect(CALIB.map((c) => `${c.id} ${c.map.toFixed(4)} ${c.drop.toFixed(4)} ${c.perClass[0].toFixed(3)}`)).toEqual(['minmax 0.9097 0.0010 0.913', 'entropy 0.9097 0.0010 0.913', 'percentile 0.9060 0.0048 0.904'])
    expect(FP32.map.toFixed(4)).toBe('0.9107')
    expect(FP32.perClass[0].toFixed(3)).toBe('0.914')
  })
  it('MinMax and entropy wrote the same graph file; percentile a different one', () => {
    expect(SAME_GRAPH).toBe(true)
    expect(entropy.score).toEqual(minmax.score)
    expect(calib('percentile').sha).not.toBe(calib('minmax').sha)
  })
  it('all three: 200 training images for calibration, scored on the same 2000 images against the same fp32 reference', () => {
    for (const f of [minmax, entropy, percentile]) {
      expect([f.calib_images, f.calib_split, f.score.n_images]).toEqual([200, 'train', 2000])
      expect(f.ref.score.mAP).toBe(minmax.ref.score.mAP)
      expect(f.mAP_drop).toBeCloseTo(f.ref.score.mAP - f.score.mAP, 12)
    }
    expect(rows.find((r) => r.id === 'int8-static')!.map).toBe(calib('minmax').map)
  })
  it('“five times, almost all on the box class”: the box class carries the largest loss of the percentile graph', () => {
    expect(Math.round(calib('percentile').drop / calib('minmax').drop)).toBe(5)
    expect(CLASS_NAMES[0]).toBe('box')
    const d = calib('percentile').dropPerClass
    expect(d[0]).toBeGreaterThan(3 * Math.max(d[1], d[2]))
  })
})
