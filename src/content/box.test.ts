import { describe, expect, it } from 'vitest'
import src from '../BoxChapter.tsx?raw'
import readme from '../../README.md?raw'
import { BOX_DRIVE, CARD, COUNTS, OBJECTS, SPLIT_M, TABLE_ROWS, boxRow, boxRows, boxSizes, boxWidthPx, pct, rangeOf, shiftPx, shiftShare } from './box'
import { DRIVE, F_PX } from './fusion'
import { VALUE } from './overview'

describe('sketch geometry', () => {
  it('box width f * W / z: a 1.8 m car at 10 m is about 130 px, a quarter of that at 40 m', () => {
    expect(boxWidthPx(1.8, 10)).toBeCloseTo((F_PX * 1.8) / 10, 9)
    expect(Math.round(boxWidthPx(1.8, 10))).toBe(130)
    expect(boxWidthPx(1.8, 40)).toBeCloseTo(boxWidthPx(1.8, 10) / 4, 9)
  })
  it('rotation: the share is z * tan(angle) / W, so the focal length is gone and depth stays', () => {
    expect(shiftShare('yaw', 1, 1.8, 30)).toBeCloseTo((30 * Math.tan(Math.PI / 180)) / 1.8, 9)
    expect(shiftShare('yaw', 1, 1.8, 40)).toBeCloseTo(2 * shiftShare('yaw', 1, 1.8, 20), 9)
    expect(shiftPx('yaw', 1, 5)).toBe(shiftPx('yaw', 1, 50))
  })
  it('sideways offset: the share is t / W at every depth', () => {
    for (const z of [5, 20, 60]) expect(shiftShare('tx', 0.1, OBJECTS.car, z)).toBeCloseTo(0.1 / OBJECTS.car, 9)
  })
})

describe('measured file (camera-lidar-perception runs/box_fusion.json)', () => {
  it('file facts: 37 rows (no error + 6 axes x 3 sizes x 2 signs), 668 object-frames of 14 objects, split at 20 m, same drive as chapter 8', () => {
    expect(boxRows).toHaveLength(37)
    expect([COUNTS.instances, COUNTS.objects, COUNTS.minPoints, SPLIT_M]).toEqual([668, 14, 20, 20])
    expect(COUNTS.byType).toEqual({ Car: 211, Cyclist: 154, Pedestrian: 21, Van: 282 })
    expect(Object.values(COUNTS.byType).reduce((a, b) => a + b)).toBe(COUNTS.instances)
    expect(BOX_DRIVE).toBe(DRIVE)
    expect([rangeOf(19), rangeOf(20)]).toEqual([0, 1])
    expect(boxSizes('yaw')).toEqual([0.5, 1, 2])
    expect(boxSizes('tx')).toEqual([0.05, 0.1, 0.2])
  })
  it('summary table as printed (source README object-level table, plus the depth columns)', () => {
    expect(TABLE_ROWS.map(([a, s]) => boxRow(a, s)).map((r) => [r.axis, r.size, ...r.kept.map((v) => v.toFixed(3)), ...r.depthErr.map((v) => v.toFixed(2))])).toEqual([
      ['none', 0, '0.998', '1.000', '0.59', '0.54'],
      ['yaw', 1, '0.963', '0.824', '0.73', '0.38'],
      ['yaw', -1, '0.960', '0.824', '0.63', '0.85'],
      ['pitch', 1, '0.938', '0.814', '0.37', '3.46'],
      ['pitch', -1, '0.957', '0.763', '1.14', '0.39'],
      ['yaw', 2, '0.822', '0.589', '1.26', '0.83'],
      ['yaw', -2, '0.825', '0.569', '1.07', '4.87'],
      ['tx', 0.1, '0.997', '0.995', '0.59', '0.51'],
      ['tx', -0.1, '0.997', '0.991', '0.53', '0.64'],
    ])
  })
  it('rotation costs far objects more: every yaw and pitch size, both signs', () => {
    for (const r of boxRows.filter((x) => x.axis === 'yaw' || x.axis === 'pitch')) expect(r.kept[1]).toBeLessThan(r.kept[0])
  })
  it('note: at 2 degrees of yaw 41 and 43 % of a far object leave the box, 18 and 18 % of a near one', () => {
    const lost = (s: number, i: number) => 100 - pct(boxRow('yaw', s).kept[i])
    expect([lost(2, 1), lost(-2, 1), lost(2, 0), lost(-2, 0)]).toEqual([41, 43, 18, 18])
  })
  it('note: a sideways offset keeps about the same share near and far (within 2 points), over 99 % at 10 cm', () => {
    for (const r of boxRows.filter((x) => x.axis === 'tx')) expect(Math.abs(r.kept[0] - r.kept[1])).toBeLessThan(0.02)
    for (const s of [0.1, -0.1]) for (const v of boxRow('tx', s).kept) expect(v).toBeGreaterThan(0.99)
  })
  it('note: far-object depth is 0.54 m off with no error, 3.46 m at +1 degree of pitch, 0.39 m at -1 degree', () => {
    expect([boxRow('none', 0), boxRow('pitch', 1), boxRow('pitch', -1)].map((r) => r.depthErr[1].toFixed(2))).toEqual(['0.54', '3.46', '0.39'])
  })
})

describe('what the chapter and the README print', () => {
  it('overview card and README row: 59 % of a far object stays at 2 degrees of yaw, 82 % under 20 m', () => {
    const r = boxRow(CARD.axis, CARD.size)
    expect(VALUE.box).toBe('59 %')
    expect(readme).toContain(`| 9. What the box keeps | ${pct(r.kept[1])} % of a far object's LiDAR points still land in its camera box at ${CARD.size}° of yaw error (${pct(r.kept[0])} % under ${SPLIT_M} m; real KITTI drive) |`)
  })
  it('no measured number is typed into the chapter text; the sketch is called a sketch in both languages', () => {
    for (const typed of ['0.54', '3.46', '0.39', ' 41 %', ' 43 %', ' 18 %', '668', '282', '211', '154']) expect(src).not.toContain(typed)
    expect(src).toContain('a sketch of the geometry, not a prediction')
    expect(src).toContain('予測ではなく、幾何の略図です')
  })
})
