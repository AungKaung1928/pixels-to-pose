import { describe, expect, it } from 'vitest'
import src from '../SearchDeskew.tsx?raw'
import near from '../data/search/score_optimum_both_near15.json'
import cw from '../data/search/deskew_0002_both_spin1.json'
import wrong from '../data/search/deskew_0002_both_spin-1.json'
import nearCw from '../data/search/deskew_0002_both_near15_spin1.json'
import nearWrong from '../data/search/deskew_0002_both_near15_spin-1.json'
import { DESKEW, DESKEW_SPEED, NEAR_M, deskew } from './deskew'

describe('sweep motion correction on drive 0002 (camera-lidar-perception runs/deskew_0002_both_*.json)', () => {
  it('six rows as the source README prints them: yaw and pitch found, mean +- spread', () => {
    expect(DESKEW.map((r) => `${r.range} ${r.fix}: ${r.yaw[0].toFixed(2)} ${r.yaw[1].toFixed(2)} | ${r.pitch[0].toFixed(2)} ${r.pitch[1].toFixed(2)}`)).toEqual([
      'all none: -0.11 0.09 | 0.11 0.14',
      'all cw: 0.03 0.08 | 0.12 0.13',
      'all wrong: -0.16 0.16 | 0.05 0.14',
      'near none: 0.01 0.84 | -0.97 0.48',
      'near cw: 0.18 0.83 | -0.95 0.51',
      'near wrong: -0.12 0.85 | -0.99 0.57',
    ])
  })
  it('each file is the setting its row names', () => {
    expect([cw.deskew_spin, wrong.deskew_spin, nearCw.deskew_spin, nearWrong.deskew_spin]).toEqual([1, -1, 1, -1])
    expect([cw.max_range_m, wrong.max_range_m, near.max_range_m, nearCw.max_range_m, nearWrong.max_range_m]).toEqual([null, null, 15, 15, 15])
    for (const f of [cw, wrong, near, nearCw, nearWrong]) expect([f.edges, f.frame_step, f.grid_deg]).toEqual(['both', 10, [-2.5, 2.5, 0.1]])
    expect(NEAR_M).toBe(15)
    expect(DESKEW.every((r) => r.subsets === 10)).toBe(true)
  })
  it('what the note claims: 10.4 m/s is 1.0 m per sweep; wrong spin doubles the yaw spread; near-only is not rescued', () => {
    expect(DESKEW_SPEED.toFixed(1)).toBe('10.4')
    expect((DESKEW_SPEED * 0.1).toFixed(1)).toBe('1.0')
    expect(deskew('all', 'wrong').yaw[1] / deskew('all', 'cw').yaw[1]).toBeGreaterThan(1.9)
    expect(Math.abs(deskew('near', 'cw').pitch[0])).toBeGreaterThan(0.9)
    expect(deskew('near', 'cw').yaw[1]).toBeGreaterThan(0.8)
    expect(src).toContain('So the effect is real and small, about 0.1°.')
    expect(src).toContain('つまり効果は本物ですが小さく、0.1° ほどです。')
  })
  it('the spin direction is stated as the one the control supports, not as a fact about the sensor', () => {
    // the control: the clockwise timing lands nearer 0 in yaw and scatters less than the opposite one
    expect(Math.abs(deskew('all', 'cw').yaw[0])).toBeLessThan(Math.abs(deskew('all', 'wrong').yaw[0]))
    expect(deskew('all', 'cw').yaw[1]).toBeLessThan(deskew('all', 'wrong').yaw[1])
    expect(src).toContain('is the one the wrong-spin control supports on this drive; the KITTI readme describes the rotation as counter-clockwise')
    expect(src).toContain('この走行で逆回転の対照が支持する方です。KITTI の readme は反時計回りと説明していて')
  })
})
