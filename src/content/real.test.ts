import { describe, expect, it } from 'vitest'
import { THRESHOLDS } from '../lib/iou'
import raw from '../data/ap_by_iou.json?raw'
import gapRaw from '../data/real_hope_gap.json?raw'
import texRaw from '../data/texture_shift.json?raw'
import tableRaw from '../data/texture_shift_table.json?raw'
import retrainRaw from '../data/real_hope_texl.json?raw'
import texAfterRaw from '../data/texture_shift_texl.json?raw'
import readme from '../../README.md?raw'
import realSrc from '../RealChapter.tsx?raw'
import { COUNTS, IOU_THRS, RETRAIN_CI, RETRAIN_SOURCE, RETRAIN_TEXTURED, SOURCE, TEX_RENDERS, WHY_SOURCE, realGap, retrain, why } from './real'

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length

describe('sim vs real AP curves (mujoco-clutter-detect runs/ap_by_iou.json)', () => {
  for (const [name, c] of Object.entries(realGap)) {
    it(`${name}: one value per IoU threshold`, () => {
      expect(c.sim).toHaveLength(THRESHOLDS.length)
      expect(c.real).toHaveLength(THRESHOLDS.length)
    })
    it(`${name}: mAP is the mean of its curve (4-digit rounding)`, () => {
      expect(Math.abs(mean(c.sim) - c.simMap)).toBeLessThan(2e-4)
      expect(Math.abs(mean(c.real) - c.realMap)).toBeLessThan(2e-4)
    })
    it(`${name}: AP never rises with a stricter threshold`, () => {
      for (const k of ['sim', 'real'] as const)
        for (let i = 1; i < 10; i++) expect(c[k][i]).toBeLessThanOrEqual(c[k][i - 1])
    })
  }
})

describe('data file = source file at the pinned commit', () => {
  it('sha256 of src/data/ap_by_iou.json matches SOURCE.sha256', async () => {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
    const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
    expect(hex).toBe(SOURCE.sha256)
  })
  it('thresholds and counts are the ones the chapter shows', () => {
    expect(IOU_THRS).toEqual([...THRESHOLDS])
    expect(COUNTS).toEqual({ sim: 2000, real: 50 })
  })
  it('headline numbers (overview card + chapter readout)', () => {
    expect(realGap.hard.simMap).toBe(0.9107)
    expect(realGap.hard.realMap).toBe(0.0063)
    expect(realGap.easy.simMap).toBe(0.1798)
    expect(realGap.easy.realMap).toBe(0.0002)
  })
})

describe('why it fails (runs/texture_shift.json, runs/real_hope_gap.json)', () => {
  const sha = async (t: string) =>
    [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('')
  it('file hashes', async () => {
    expect(await sha(texRaw)).toBe(WHY_SOURCE['texture_shift.json'].sha256)
    expect(await sha(tableRaw)).toBe(WHY_SOURCE['texture_shift_table.json'].sha256)
    expect(await sha(gapRaw)).toBe(WHY_SOURCE['real_hope_gap.json'].sha256)
  })
  it('table as printed', () => {
    expect(TEX_RENDERS).toBe(300)
    expect(why.sim.map((r) => [r.id, r.v.toFixed(4)])).toEqual([['hard', '0.9108'], ['table', '0.2416'], ['tex', '0.1047'], ['texl', '0.0720']])
    expect(why.real.map((r) => [r.id, r.v.toFixed(4)])).toEqual([['raw', '0.0084'], ['grey', '0.0140'], ['flat', '0.0702']])
  })
  it("note: 'the textured table does most of the damage' (EN and JA), same renders in both files", () => {
    const [plain, table, , labels] = why.sim.map((r) => r.v)
    expect(plain - table).toBeGreaterThan((plain - labels) / 2)
    expect(labels).toBeLessThan(table)
    const [a, b] = [JSON.parse(texRaw), JSON.parse(tableRaw)]
    for (const r of ['hard', 'texl']) expect(b.regimes[r]).toEqual(a.regimes[r])
    expect([b.n, b.seed, b.model]).toEqual([a.n, a.seed, a.model])
    expect(realSrc).toContain('the textured table does most of the damage')
    expect(realSrc).toContain('大部分はテーブルのテクスチャによるもの')
  })
  it("note: 'barely helps', 'score by five', 'far below the sim score' (EN and JA)", () => {
    const [raw0, grey, flat] = why.real.map((r) => r.v)
    expect(grey - raw0).toBeLessThan(0.01)
    expect(Math.round(flat / grey)).toBe(5)
    expect(flat).toBeLessThan(why.sim[0].v / 10)
    expect(realSrc).toContain('multiplies the score by five')
    expect(realSrc).toContain('スコアは 5 倍')
  })
})

describe('trained again on textured renders (runs/real_hope_texl.json, runs/texture_shift_texl.json)', () => {
  const sha = async (t: string) =>
    [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('')
  it('file hashes', async () => {
    expect(await sha(retrainRaw)).toBe(RETRAIN_SOURCE.sha256['real_hope_texl.json'])
    expect(await sha(texAfterRaw)).toBe(RETRAIN_SOURCE.sha256['texture_shift_texl.json'])
  })
  it('table and note as printed', () => {
    expect(retrain.map((r) => [r.id, r.before.toFixed(4), r.after.toFixed(4)])).toEqual([
      ['agnostic', '0.0084', '0.0427'],
      ['perClass', '0.0063', '0.0151'],
      ['plain', '0.9107', '0.8765'],
    ])
    expect(RETRAIN_CI).toEqual(['0.0147', '0.0611'])
    expect(RETRAIN_TEXTURED).toEqual(['0.0720', '0.8698'])
  })
  it("note: 9 % recall with the class ignored, 5 % for the same boxes on another scene's photo (EN and JA)", () => {
    const m = JSON.parse(retrainRaw).models['det_hard_none.pt']
    const [found, chance] = [m.agnostic_recall50, m.chance_agnostic_recall50].map((v: number) => Math.round(v * 100))
    expect([found, chance]).toEqual([9, 5])
    expect(m.chance_agnostic_recall50 / m.agnostic_recall50).toBeGreaterThan(0.45)
    expect(m.chance_agnostic_recall50 / m.agnostic_recall50).toBeLessThan(0.6)
    expect(realSrc).toContain(`finds only ${found} % of objects at IoU 0.5 even when the class is ignored. Its boxes laid over a photo of another scene still hit ${chance} %, so about half of that is chance.`)
    expect(realSrc).toContain(`再現率は ${found} % です。同じ検出結果を別のシーンの写真に重ねても ${chance} % に達するので、その約半分は偶然です。`)
  })
  it("the 'before' column is the model of the rest of the chapter", () => {
    expect(retrain[0].before).toBe(why.real[0].v)
    expect(retrain[1].before).toBe(realGap.hard.realMap)
  })
  it("'better' needs an interval above 0, 'not usable' a score far under the renders; README row", () => {
    expect(Number(RETRAIN_CI[0])).toBeGreaterThan(0)
    expect(retrain[1].after).toBeLessThan(retrain[2].after / 10)
    expect(readme).toContain(`${retrain[1].after.toFixed(3)} after training on textured renders`)
  })
})
