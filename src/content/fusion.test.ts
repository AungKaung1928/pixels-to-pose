import { describe, expect, it } from 'vitest'
import src from '../FusionChapter.tsx?raw'
import { rotationShiftPx, translationShiftPx } from '../lib/reproject'
import { AXES, BINS, DRIVE, FAR, FLIPPED, FRAMES, F_PX, HEADLINE, NEAR, OTHER_DRIVES, binOf, flipped, headline, otherSeen, predicted, repairs, rowOf, rows, sizesOf, third } from './fusion'

describe('reprojection formulas', () => {
  it('rotation: f * tan(angle), the same at every depth, same for either sign', () => {
    expect(rotationShiftPx(1000, 45)).toBeCloseTo(1000, 9)
    expect(rotationShiftPx(F_PX, -1)).toBe(rotationShiftPx(F_PX, 1))
    expect(predicted('pitch', 1, 5)).toBe(predicted('pitch', 1, 50))
  })
  it('translation: f * t / z, halves when the depth doubles', () => {
    expect(translationShiftPx(700, 0.1, 7)).toBeCloseTo(10, 9)
    expect(predicted('tx', 0.1, 40)).toBeCloseTo(predicted('tx', 0.1, 20) / 2, 9)
  })
})

describe('formula against the measured file (camera-lidar-perception runs/calib_sensitivity.json)', () => {
  it('1 degree of pitch: the far measured shift is the formula value, 12.6 px; near points move a little more', () => {
    const r = rowOf('pitch', 1)
    expect(rotationShiftPx(F_PX, 1).toFixed(1)).toBe('12.6')
    expect(r.shift[FAR].toFixed(1)).toBe('12.6')
    expect(r.shift[NEAR]).toBeGreaterThan(r.shift[FAR])
    expect(r.shift[NEAR] / r.shift[FAR]).toBeLessThan(1.05)
  })
  it('every pitch size, both signs: measured far shift within 1 % of f * tan(angle)', () => {
    for (const s of sizesOf('pitch')) for (const sign of [1, -1]) expect(rowOf('pitch', sign * s).shift[FAR] / rotationShiftPx(F_PX, s)).toBeCloseTo(1, 2)
  })
  it('yaw moves points 10 to 25 % more than the on-axis formula (off-axis points), never less', () => {
    for (const s of sizesOf('yaw')) for (const v of rowOf('yaw', s).shift) {
      expect(v / rotationShiftPx(F_PX, s)).toBeGreaterThan(1.1)
      expect(v / rotationShiftPx(F_PX, s)).toBeLessThan(1.25)
    }
  })
  it('sideways offset: the depth that explains each measured mean lies inside its depth range', () => {
    for (const s of sizesOf('tx')) rowOf('tx', s).shift.forEach((v, i) => {
      const z = (F_PX * s) / v
      expect(z).toBeGreaterThan(BINS[i][0])
      expect(z).toBeLessThan(BINS[i][1])
    })
  })
})

describe('what the chapter prints', () => {
  it('file facts: 48 injected errors, 154 frames, drive 0005, four sizes per axis, four depth ranges', () => {
    expect([rows.length, FRAMES, DRIVE]).toEqual([48, 154, '2011_09_26_drive_0005'])
    for (const a of AXES) expect(sizesOf(a)).toHaveLength(4)
    expect(sizesOf('pitch')[2]).toBe(HEADLINE.rot)
    expect(sizesOf('tx')[2]).toBe(HEADLINE.trans)
    expect(BINS).toEqual([[0, 10], [10, 20], [20, 40], [40, 60]])
    expect([binOf(3), binOf(10), binOf(39), binOf(60)]).toEqual([0, 1, 2, 3])
  })
  it('summary table as printed (source README result table)', () => {
    expect(headline.map((r) => [r.axis, r.size, r.shift[NEAR].toFixed(1), r.shift[FAR].toFixed(1), r.edgePct.toFixed(1), r.worsePct])).toEqual([
      ['yaw', 1, '15.5', '14.3', '35.4', 100],
      ['yaw', -1, '15.6', '14.4', '21.6', 95],
      ['pitch', 1, '13.1', '12.6', '16.2', 93],
      ['pitch', -1, '13.1', '12.6', '3.5', 45],
      ['roll', 1, '6.1', '3.9', '2.1', 71],
      ['roll', -1, '6.1', '3.9', '4.3', 73],
      ['tx', 0.1, '9.8', '2.7', '16.6', 100],
      ['tx', -0.1, '9.8', '2.7', '7.6', 89],
      ['ty', 0.1, '9.6', '2.7', '1.9', 49],
      ['ty', -0.1, '9.8', '2.7', '4.4', 92],
      ['tz', 0.1, '4.9', '0.8', '2.0', 73],
      ['tz', -0.1, '4.9', '0.8', '4.0', 82],
    ])
  })
  it('the note: -1 degree of pitch is flagged in under half of the frames, yaw in at least 95 %', () => {
    expect(rowOf('pitch', -1).worsePct).toBeLessThan(50)
    expect(Math.min(rowOf('yaw', 1).worsePct, rowOf('yaw', -1).worsePct)).toBeGreaterThanOrEqual(95)
  })
  it('no measured number is typed into the chapter text', () => {
    for (const typed of ['12.6', '9.8', '2.7', '154', ' 45 %', ' 93 %', '721']) expect(src).not.toContain(typed)
  })
})

describe('the limit paragraph (camera-lidar-perception runs/pitch_decide.json, runs/pitch_decide_local.json)', () => {
  it('yaw: the text says the measured shift is above the formula and why; the intro says "almost the same"', () => {
    expect(src).toContain('more than the formula: the image is wide')
    expect(src).toContain('式の値より大きくなります')
    expect(src).toContain('by almost the same number of pixels at every depth')
    expect(src).toContain('ほぼ同じ画素数')
    expect(rowOf('yaw', 1).shift[FAR]).toBeGreaterThan(1.1 * predicted('yaw', 1, 30))
  })
  it('other drives as printed: 3 moving drives, yaw 84 / 90 %, pitch 84 / 55 %, drive 0013 blind the other way (53 against 95 %)', () => {
    expect(OTHER_DRIVES).toBe(3)
    expect((['yaw +1', 'yaw -1', 'pitch +1', 'pitch -1'] as const).map(otherSeen)).toEqual([84, 90, 84, 55])
    expect([FLIPPED.split('_')[4], flipped.plus, flipped.minus]).toEqual(['0013', 53, 95])
    // "weaker": every direction is seen less often than on the chapter's own drive
    expect(otherSeen('yaw +1')).toBeLessThan(rowOf('yaw', 1).worsePct)
    expect(otherSeen('yaw -1')).toBeLessThan(rowOf('yaw', -1).worsePct)
    expect(otherSeen('pitch +1')).toBeLessThan(rowOf('pitch', 1).worsePct)
  })
  it('both repairs failed their rule; each raised pitch -1 and lowered pitch +1 (intervals clear of 0), on the same baseline', () => {
    expect(repairs).toHaveLength(2)
    for (const r of repairs) {
      expect(r.passes).toBe(false)
      expect(r.minus.ci95[0]).toBeGreaterThan(0)
      expect(r.plus.ci95[1]).toBeLessThan(0)
    }
    expect(repairs[0].minus.today).toBe(repairs[1].minus.today)
    expect(src).toContain('All three failed that rule')
    expect(src).toContain('3 つとも不合格でした')
    expect(src).toContain('id="fu-limit"')
  })
  it('third repair: fails the rule on roll +1 (81 -> 68 %, interval below 0), pitch +1 not clearly lower, passes on the one fresh drive', () => {
    expect(third.passes).toBe(false)
    expect([third.frames, ...third.rollSeen]).toEqual([10, 81, 68])
    expect(third.roll.ci95[1]).toBeLessThan(0)
    expect(third.minus.ci95[0]).toBeGreaterThan(0)
    expect(third.plus.ci95[0]).toBeLessThan(0)
    expect(third.plus.ci95[1]).toBeGreaterThan(0)
    expect(third.fresh).toEqual([{ drive: '0046', passes: true }])
    expect(src).toContain('kept both pitch directions but saw one degree of roll in one direction')
    expect(src).toContain('一方の向きのロール 1 度')
    expect(third.rollOther.ci95[0]).toBeGreaterThan(0) // roll -1 rose, so the text must not say roll in general
    expect(src).toContain('a window whose length was fixed without data')
    expect(src).toContain('窓の長さはデータを使わずに決めました')
    expect(src).toContain('ピッチは両方向とも保ちましたが')
  })
  it('no number of the limit paragraph is typed into the chapter text', () => {
    for (const typed of [' 84 %', ' 90 %', ' 55 %', ' 53 %', '0013', '14.3', '15.5', ' 81 %', ' 68 %', '0046']) expect(src).not.toContain(typed)
  })
})
