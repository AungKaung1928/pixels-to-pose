import { describe, expect, it } from 'vitest'
import src from '../GroundChapter.tsx?raw'
import readme from '../../README.md?raw'
import sources from '../../scripts/sources.json'
import raw from '../data/ground/kitti6_r1.json'
import { BAND_M, CARD, CUT_Z, ITERATIONS, MOUNT_M, PITCH, SCANS, STEPS_M, TIMING, crossM, range, riseM, scan } from './ground'
import { VALUE } from './overview'

const one = (v: [number, number], digits: number) => v.map((x) => x.toFixed(digits)).join(' ')

describe('geometry', () => {
  it('rise = distance x tan(tilt): 1.8 deg is 0.63 m at 20 m, about three bands (source README)', () => {
    expect(riseM(1.8, 20)).toBeCloseTo(20 * Math.tan((1.8 * Math.PI) / 180), 12)
    expect(riseM(1.8, 20).toFixed(2)).toBe('0.63')
    expect(Math.round(riseM(1.8, 20) / BAND_M)).toBe(3)
    expect(riseM(0, 40)).toBe(0)
  })
  it('the ground reaches the cut height where its rise equals the room between the plane and the cut', () => {
    for (const s of SCANS) {
      expect(riseM(s.tiltDeg, crossM(s))).toBeCloseTo(s.heightM + CUT_Z, 9)
      expect(crossM(s)).toBeGreaterThan(5)
      expect(crossM(s)).toBeLessThan(10)
    }
  })
})

describe('run file (go2-perception-pipeline runs/kitti6_r1.json)', () => {
  it('settings: mount 1.73 m, band 0.2 m, so the cut sits 1.53 m under the sensor; RANSAC uses the same 0.2 m', () => {
    expect([MOUNT_M, BAND_M, CUT_Z]).toEqual([1.73, 0.2, -1.53])
    expect(-MOUNT_M + BAND_M).toBeCloseTo(CUT_Z, 9)
    expect(raw.ransac.distance_m).toBe(BAND_M)
    expect(SCANS).toHaveLength(6)
  })
  it('ranges as the source README prints them', () => {
    expect(one(range((s) => s.cut.share * 100), 1)).toBe('51.0 54.8')
    expect(one(range((s) => s.plane.share * 100), 1)).toBe('52.5 55.0')
    expect(one(range((s) => s.agree), 2)).toBe('0.82 0.84')
    expect(one(range((s) => s.cut.ms), 2)).toBe('0.40 0.67')
    expect(range((s) => s.plane.ms).map(Math.round)).toEqual([69, 94])
    expect(one(range((s) => s.tiltDeg), 1)).toBe('1.5 2.0')
    expect(one(range((s) => s.heightM), 2)).toBe('1.74 1.76')
  })
  it('agreement is counted on points: both / either, and never more than the smaller ground set', () => {
    for (const s of raw.scans) {
      expect(s.ground_both).toBeLessThanOrEqual(Math.min(s.passthrough.ground, s.ransac.ground))
      expect(s.passthrough.ground + s.passthrough.kept + s.passthrough.above).toBe(s.points)
      expect(s.ransac.ground + s.ransac.kept).toBe(s.points)
    }
    expect(scan('000000').agree).toBeCloseTo(62333 / (68352 + 68626 - 62333), 12)
  })
  it('on every scan the plane rises faster to the side than ahead, as the legend says', () => {
    expect(SCANS.every((s) => s.sideways)).toBe(true)
    expect(src).toContain('mostly sideways, not ahead')
  })
})

describe('claims file (runs/claims_2026-12-24.json)', () => {
  it('scan spacing 0.69-0.74 m, RANSAC stopped after 25-33 iterations', () => {
    expect([Math.min(...STEPS_M), Math.max(...STEPS_M), STEPS_M.length]).toEqual([0.69, 0.74, SCANS.length - 1])
    expect([Math.min(...ITERATIONS), Math.max(...ITERATIONS), ITERATIONS.length]).toEqual([25, 33, SCANS.length])
  })
  it('pitch table as the source README prints it; levelled, no floor point passes', () => {
    expect(PITCH.map((p) => `${p.pitch}: ${p.kept} of ${p.floor}, ${p.levelKept}`)).toEqual(['0: 0 of 2719, 0', '1: 219 of 2714, 0', '2: 866 of 2679, 0', '3: 1211 of 2712, 0'])
  })
})

describe('what the chapter, the card and the README print', () => {
  it('card and README row', () => {
    expect(CARD).toEqual(['0.82', '0.84'])
    expect(VALUE.ground).toBe('0.82–0.84')
    const ms = (f: (s: (typeof SCANS)[number]) => number, digits: number) => range(f).map((v) => v.toFixed(digits)).join('–')
    expect(readme).toContain(`| 11. Where is the ground? | ${VALUE.ground} of the ground points are ground for both a fixed height cut and a fitted plane (${SCANS.length} real KITTI LiDAR scans; the plane fit takes ${ms((s) => s.plane.ms, 0)} ms a scan, the cut ${ms((s) => s.cut.ms, 2)} ms) |`)
  })
  it('typed conditions in the data line are the run file’s: sensor model, one thread, median of 7', () => {
    expect(raw.sensor).toContain('HDL-64E')
    expect(TIMING).toContain('1 thread, median of 7 runs')
    expect(src).toContain('(HDL-64E, about')
    expect(src).toContain('one thread, median of 7 runs')
    expect(src).toContain('1 スレッド、7 回の中央値')
    expect(Math.round(SCANS.reduce((a, s) => a + s.points, 0) / SCANS.length / 1000)).toBe(124)
  })
  it('“about 1 ground point in 6” follows from the agreement', () => {
    const mean = SCANS.reduce((a, s) => a + s.agree, 0) / SCANS.length
    expect(Math.round(1 / (1 - mean))).toBe(6)
  })
  it('both data files come from one commit of the source repo', () => {
    const mine = Object.entries(sources).filter(([name]) => name.startsWith('ground/'))
    expect(mine).toHaveLength(2)
    expect(new Set(mine.map(([, s]) => `${s.repo} ${s.commit}`)).size).toBe(1)
  })
})
