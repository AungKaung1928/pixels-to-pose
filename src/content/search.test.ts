import { describe, expect, it } from 'vitest'
import src from '../SearchChapter.tsx?raw'
import readme from '../../README.md?raw'
import sources from '../../scripts/sources.json'
import { DRIVE } from './fusion'
import { VALUE } from './overview'
import { CARD, FIRST, GRID, GROUND, GROUND_TOL_M, PARKED, RECOVER, REMOVED, RUNS, SCORES, SUBSETS, TOL, pitchOk, signed, tally, yawOk } from './search'

const of = (score: (typeof SCORES)[number], drive: string) => RUNS[score].find((r) => r.drive === drive)!
const mean = (v: number[]) => v.reduce((a, b) => a + b) / v.length

describe('run files (camera-lidar-perception runs/score_optimum*.json, heldout_*.json)', () => {
  it('drives per score, 10 disjoint subsets each, one grid', () => {
    expect(RUNS.ring.map((r) => r.drive)).toEqual(['0005', '0002', '0060', '0001'])
    expect(RUNS.both.map((r) => r.drive)).toEqual(['0005', '0002', '0060', '0001', '0017'])
    expect(RUNS.oriented.map((r) => r.drive)).toEqual(['0005', '0002', '0060', '0001', '0017', '0013'])
    expect([GRID.lo, GRID.hi, GRID.step, SUBSETS]).toEqual([-2.5, 2.5, 0.1, 10])
    for (const s of SCORES) for (const r of RUNS[s]) expect(r.points.reduce((a, p) => a + p.n, 0)).toBe(SUBSETS)
  })
  it('the printed mean is the mean of the subset optima the plot draws', () => {
    for (const s of SCORES)
      for (const r of RUNS[s]) {
        expect(mean(r.points.flatMap((p) => Array(p.n).fill(p.yaw)))).toBeCloseTo(r.yaw[0], 2)
        expect(mean(r.points.flatMap((p) => Array(p.n).fill(p.pitch)))).toBeCloseTo(r.pitch[0], 2)
        for (const p of r.points) expect(Math.max(Math.abs(p.yaw), Math.abs(p.pitch))).toBeLessThanOrEqual(GRID.hi)
      }
  })
  it('rows as the source README prints them', () => {
    expect([of('ring', '0005').yaw, of('ring', '0005').pitch].map(([m, s]) => `${m.toFixed(2)} ${s.toFixed(2)}`)).toEqual(['-0.11 0.03', '-0.93 0.12'])
    expect([of('both', '0002').yaw, of('both', '0002').pitch].map(([m, s]) => `${m.toFixed(2)} ${s.toFixed(2)}`)).toEqual(['-0.11 0.09', '0.11 0.14'])
    expect([of('both', '0001').yaw, of('both', '0001').pitch].map(([m, s]) => `${m.toFixed(2)} ${s.toFixed(2)}`)).toEqual(['-0.85 0.73', '-2.50 0.00'])
    expect([of('oriented', '0013').yaw, of('oriented', '0013').pitch].map(([m, s]) => `${m.toFixed(2)} ${s.toFixed(2)}`)).toEqual(['-0.04 0.07', '2.28 0.13'])
    expect(RUNS.oriented.map((r) => r.speed.toFixed(1))).toEqual(['4.5', '10.4', '0.0', '9.7', '0.0', '11.7'])
    expect(PARKED).toEqual(['0060', '0017'])
  })
})

describe('inside the prediction (0.2 deg yaw, 0.3 deg pitch)', () => {
  it('source README: with both edge types, yaw is close on four of five drives and pitch on two', () => {
    expect(TOL).toEqual({ yaw: 0.2, pitch: 0.3 })
    expect(tally(RUNS.both)).toEqual({ n: 5, yaw: 4, pitch: 2 })
    expect(RUNS.both.filter(pitchOk).map((r) => r.drive)).toEqual(['0005', '0002'])
    expect(RUNS.both.filter((r) => !yawOk(r)).map((r) => r.drive)).toEqual(['0001'])
  })
  it('first score: pitch on no drive; last score: yaw on five of six, pitch on two', () => {
    expect(tally(RUNS.ring)).toEqual({ n: 4, yaw: 2, pitch: 0 })
    expect(tally(RUNS.oriented)).toEqual({ n: 6, yaw: 5, pitch: 2 })
  })
  it('predicted first: 0001 and 0017 for the second score, 0013 for the third; three tests, three pitch failures', () => {
    expect(FIRST.map((r) => r.drive)).toEqual(['0001', '0017', '0013'])
    expect(RUNS.ring.some((r) => r.first)).toBe(false)
    expect(CARD).toEqual({ n: 3, yaw: 2, pitch: 0 })
  })
  it('no mean sits exactly on a limit, so inside or outside does not hang on rounding', () => {
    for (const s of SCORES)
      for (const r of RUNS[s]) {
        expect(Math.round(Math.abs(r.yaw[0]) * 100)).not.toBe(TOL.yaw * 100)
        expect(Math.round(Math.abs(r.pitch[0]) * 100)).not.toBe(TOL.pitch * 100)
      }
  })
})

describe('injected error, then the search (runs/recover_calib.json, recover_calib_both.json)', () => {
  it('the search returns to the point it finds with nothing injected: exactly with the first score, within one grid step with the second', () => {
    for (const f of [RECOVER.ring, RECOVER.both]) {
      expect(f.rows).toHaveLength(4)
      for (const r of f.rows) {
        expect(Math.max(...r.fromOptimum.map(Math.abs))).toBeLessThanOrEqual(f === RECOVER.ring ? 0 : GRID.step)
        expect(r.left[0]).toBe(f.offset.yaw)
      }
      expect([f.drive, f.frames]).toEqual([DRIVE.split('_')[4], 16])
    }
    expect(RECOVER.ring.rows.map((r) => r.left[1])).toEqual([-0.8, -0.8, -0.8, -0.8])
    expect(RECOVER.both.rows.map((r) => r.left[1])).toEqual([-0.4, -0.4, -0.4, -0.3])
    expect([RECOVER.ring.offset.pitch, RECOVER.both.offset.pitch]).toEqual([-0.8, -0.4])
  })
})

describe('ground (runs/ground_share.json, score_optimum_both_ground03.json)', () => {
  it('most edge points on the ground on 0001 (66 %), fewest on 0005 (14 %), within 0.3 m', () => {
    expect([GROUND.most.drive, Math.round(GROUND.most.share * 100), GROUND.least.drive, Math.round(GROUND.least.share * 100), GROUND.drives, GROUND_TOL_M]).toEqual(['0001', 66, '0005', 14, 4, 0.3])
    expect(of('both', '0001').ground).toBe(GROUND.most.share)
    expect(of('oriented', '0013').ground).toBeNull()
  })
  it('with those points dropped, drive 0002 leaves the prediction (yaw -1.59, pitch -1.35); same height limit as the share', () => {
    expect([REMOVED.drive, signed(REMOVED.yaw), signed(REMOVED.pitch), REMOVED.minHeight]).toEqual(['0002', '−1.59', '−1.35', GROUND_TOL_M])
  })
})

describe('what the chapter, the card and the README print', () => {
  it('card and README row: pitch found on 0 of 3 held-out drives, yaw on 2 of 3', () => {
    expect(VALUE.search).toBe('0 / 3')
    expect(readme).toContain(`| 10. Find the error without labels | ${VALUE.search} held-out drives where a label-free search found the pitch calibration within ${TOL.pitch}° (yaw within ${TOL.yaw}°: ${CARD.yaw} of ${CARD.n}; real KITTI drives) |`)
  })
  it('the chapter opens on a test that was predicted first', () => {
    const [, score, drive] = src.match(/useState<Score>\('(\w+)'\)[\s\S]*?useState\('(\d+)'\)/)!
    expect(of(score as 'both', drive).first).toBe(true)
  })
  it('all 17 data files (12 of the search, 5 of the motion-correction check) come from one commit of the source repo', () => {
    const mine = Object.entries(sources).filter(([name]) => name.startsWith('search/'))
    expect(mine).toHaveLength(17)
    expect(new Set(mine.map(([, s]) => `${s.repo} ${s.commit}`)).size).toBe(1)
  })
  it('signed: a real minus sign, a plus for positive, nothing for zero', () => {
    expect([signed(-0.85), signed(2.28), signed(0), signed(-0.8, 1)]).toEqual(['−0.85', '+2.28', '0.00', '−0.8'])
  })
})
