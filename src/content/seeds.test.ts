import { describe, expect, it } from 'vitest'
import src from '../DetectChapter.tsx?raw'
import readme from '../../README.md?raw'
import soft from '../data/cube/hard_softargmax.json'
import raw from '../data/cube/seed_spread.json'
import { methods } from './detect'
import { BASELINE, SEEDS, SEED_IMAGES, SEED_MEAN, SEED_WINS, WEAKEST } from './seeds'

describe('training seeds (mujoco-cube-pose-cnn runs/seed_spread.json)', () => {
  it('seed 0 is the published network and the baseline is the calibrated OpenCV row of the chapter table', () => {
    expect(SEEDS[0].seed).toBe(0)
    expect(SEEDS[0].median).toBe(soft.xy_median_mm)
    expect(SEEDS[0].p95).toBe(soft.xy_p95_mm)
    const calib = methods.find((m) => m.id === 'calib')!
    expect([BASELINE.median.toFixed(2), BASELINE.p95.toFixed(2)]).toEqual([calib.median.toFixed(2), calib.p95.toFixed(2)])
    expect(SEED_IMAGES).toBe(calib.n)
  })
  it('table as the source README prints it', () => {
    expect(SEEDS.map((r) => [r.seed, r.median.toFixed(2), r.lead.toFixed(2), r.leadCi.map((v) => v.toFixed(2)).join(' to '), Math.round(r.closer * 100), r.p95.toFixed(2)])).toEqual([
      [0, '0.59', '0.18', '0.15 to 0.20', 63, '1.32'],
      [1, '0.57', '0.19', '0.16 to 0.22', 64, '1.32'],
      [2, '0.51', '0.25', '0.22 to 0.27', 70, '1.14'],
      [3, '0.58', '0.18', '0.16 to 0.21', 63, '1.30'],
      [4, '0.68', '0.08', '0.05 to 0.11', 54, '1.51'],
    ])
  })
  it('lead = baseline median minus CNN median; a win is a whole interval above zero; five of five', () => {
    for (const r of SEEDS) {
      expect(r.lead).toBeCloseTo(BASELINE.median - r.median, 9)
      expect(r.win).toBe(r.leadCi[0] > 0)
      expect(r.leadCi[0]).toBeLessThan(r.lead)
      expect(r.leadCi[1]).toBeGreaterThan(r.lead)
    }
    expect([SEED_WINS, SEEDS.filter((r) => r.win).length, raw.claim]).toEqual([5, 5, 'stays'])
  })
  it('mean of the five medians 0.59 mm; the weakest seed is 4, level with the baseline at p95 (1.51 against 1.52 mm)', () => {
    expect(SEED_MEAN).toBeCloseTo(SEEDS.reduce((a, r) => a + r.median, 0) / SEEDS.length, 9)
    expect(SEED_MEAN.toFixed(2)).toBe('0.59')
    expect([WEAKEST.seed, WEAKEST.p95.toFixed(2), BASELINE.p95.toFixed(2)]).toEqual([4, '1.51', '1.52'])
    expect(SEEDS.every((r) => r.p95 < BASELINE.p95)).toBe(raw.p95_xy_better_all)
  })
  it('README chapter 2 row quotes the seed count and the range of the medians', () => {
    const medians = SEEDS.map((r) => r.median)
    expect(readme).toContain(`The learned head is ahead with all ${SEED_WINS} training seeds (${Math.min(...medians).toFixed(2)} to ${Math.max(...medians).toFixed(2)} mm) |`)
  })
  it('the chapter no longer says the comparison rests on one seed only, in either language', () => {
    expect(src).not.toContain('one training seed')
    expect(src).not.toContain('学習シード 1 つ')
    expect(src).toContain('Trained again with seeds 1 to ${S.last}')
    expect(src).toContain('シード 1 から ${S.last} でも学習し直すと')
  })
})
