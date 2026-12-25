import { describe, expect, it } from 'vitest'
import src from '../DetectEasy.tsx?raw'
import satEasy from '../data/cube/easy/baseline_sat_easy.json'
import calibEasy from '../data/cube/easy/baseline_v2_easy.json'
import softEasy from '../data/cube/easy/easy_softargmax.json'
import { EASY_N, EASY_ROWS, easyRow } from './easy'

describe('easy regime (mujoco-cube-pose-cnn runs/*_easy, easy_softargmax)', () => {
  it('rows as the source results table prints them: easy median / p95, hard median / p95', () => {
    expect(EASY_ROWS.map((r) => `${r.id} ${r.easy.median.toFixed(2)} ${r.easy.p95.toFixed(2)} | ${r.hard.median.toFixed(2)} ${r.hard.p95.toFixed(2)}`)).toEqual([
      'sat 3.30 4.37 | 3.19 4.24',
      'calib 0.75 1.43 | 0.76 1.52',
      'softargmax 0.48 1.04 | 0.59 1.32',
    ])
  })
  it('the files are the easy validation split, 2000 images, every cube found; the network was trained on easy with seed 0', () => {
    for (const f of [satEasy, calibEasy]) expect([f.regime, f.split, f.n, f.detected]).toEqual(['easy', 'val', 2000, 2000])
    expect([softEasy.args.regime, softEasy.args.head, softEasy.args.seed]).toEqual(['easy', 'softargmax', 0])
    expect(EASY_N).toBe(2000)
  })
  it('what the note claims: the CNN is ahead on both looks, and randomisation costs the CNN more than the baseline', () => {
    const [b, c] = [easyRow('calib'), easyRow('softargmax')]
    expect(c.easy.median).toBeLessThan(b.easy.median)
    expect(c.hard.median).toBeLessThan(b.hard.median)
    expect(c.hard.median - c.easy.median).toBeGreaterThan(5 * Math.abs(b.hard.median - b.easy.median))
    expect(src).toContain('the colour-threshold baseline should win or tie. It does not')
    expect(src).toContain('結果は違います。')
  })
})
