import { describe, expect, it } from 'vitest'
import src from '../FusionWhy.tsx?raw'
import raw from '../data/pitch_diagnose.json'
import { DRIVE, FRAMES, rowOf } from './fusion'
import { BANDS, BEST, CURVE, UNMATCHED, WHY_DRIVE, at, band } from './pitchwhy'

describe('pitch diagnosis (camera-lidar-perception runs/pitch_diagnose.json)', () => {
  it('same drive, frames and edge score as the rest of the chapter', () => {
    expect([WHY_DRIVE.id, WHY_DRIVE.frames]).toEqual([DRIVE, FRAMES])
    expect([raw.today.edges, raw.today.cap_px]).toEqual(['ring', null])
    expect(Math.round(at(-1).worse * 100)).toBe(rowOf('pitch', -1).worsePct)
    expect(Math.round(at(1).worse * 100)).toBe(rowOf('pitch', 1).worsePct)
  })
  it('the score is lower at -1 deg than at the true calibration, and lowest there in the sweep', () => {
    expect([at(-1).score, at(0).score, at(1).score].map((v) => v.toFixed(2))).toEqual(['5.80', '6.13', '7.29'])
    expect(BEST.pitch).toBe(-1)
    expect(CURVE).toHaveLength(9)
  })
  it('points kept in the image at every pitch give the same curve: minimum at -1 deg, each value within 0.1 px', () => {
    expect(CURVE.reduce((a, b) => (b.fixed < a.fixed ? b : a)).pitch).toBe(-1)
    for (const c of CURVE) expect(Math.abs(c.fixed - c.score)).toBeLessThan(0.1)
  })
  it('18 % of the points are over 10 px from any image edge and make up 60 % of the score (source README)', () => {
    expect([UNMATCHED.px, Math.round(UNMATCHED.points * 100), Math.round(UNMATCHED.score * 100)]).toEqual([10, 18, 60])
  })
  it('height bands as the source README prints them: 34 % above 1.5 m, 1.4 px closer at -1, 1.9 px farther at +1', () => {
    expect(BANDS.map((b) => `${b.id} ${Math.round(b.share * 100)} ${b.minus.toFixed(2)} ${b.plus.toFixed(2)}`)).toEqual(['low 12 0.78 0.20', 'mid 54 0.25 0.73', 'high 34 -1.38 1.94'])
    expect(BANDS.reduce((a, b) => a + b.share, 0)).toBeCloseTo(1, 9)
  })
  it('“the lower points are best at 0”: in both lower bands every other pitch of the sweep is farther', () => {
    for (const key of ['below 0.3 m', '0.3-1.5 m'] as const) expect(Math.min(...raw.today.score_change_by_height_above_ground[key].px_per_point)).toBe(0)
    expect(band('high').minus).toBeLessThan(0)
    expect(src).toContain('while the lower points are best at 0°')
    expect(src).toContain('低い点は 0° が最良です。')
  })
})
