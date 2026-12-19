import { describe, expect, it } from 'vitest'
import base from '../data/int8/baseline_hard.json?raw'
import p25 from '../data/int8/prune_25.json?raw'
import p50 from '../data/int8/prune_50.json?raw'
import qd from '../data/int8/quant_dynamic.json?raw'
import qm from '../data/int8/quant_minmax.json?raw'
import { INT8_SOURCE, rows, speedup } from './int8'

const by = (id: string) => rows.find((r) => r.id === id)!

describe('INT8 chapter numbers (mujoco-clutter-detect runs/*.json)', () => {
  it('ids are unique and every row has both languages', () => {
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length)
    for (const r of rows) expect(r.label.en && r.label.ja).toBeTruthy()
  })
  it('static INT8: 2.6x faster on one thread for -0.0010 mAP, under the classical 2.13 ms', () => {
    expect(speedup(by('fp32'), by('int8-static'))).toBeCloseTo(2.58, 2)
    expect(speedup(by('fp32'), by('int8-static')).toFixed(1)).toBe('2.6')
    expect(by('int8-static').map - by('fp32').map).toBeCloseTo(-0.001, 4)
    expect(by('int8-static').ms1).toBeLessThan(by('classical').ms1)
  })
  it('intro: learned beats classical on mAP but fp32 is slower on one thread; INT8 wins the time back', () => {
    expect(by('fp32').map).toBeGreaterThan(by('classical').map + 0.3)
    expect(by('fp32').ms1).toBeGreaterThan(by('classical').ms1)
    expect(by('int8-static').ms1).toBeLessThan(by('classical').ms1)
  })
  it('pruning costs more accuracy than INT8', () => {
    expect(by('prune50').map).toBeLessThan(by('int8-static').map - 0.06)
  })
})

const sha = async (t: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')

describe('data files = source files at the pinned commit', () => {
  const files = { 'baseline_hard.json': base, 'prune_25.json': p25, 'prune_50.json': p50, 'quant_dynamic.json': qd, 'quant_minmax.json': qm }
  for (const [name, raw] of Object.entries(files))
    it(`sha256 of ${name}`, async () => expect(await sha(raw)).toBe(INT8_SOURCE.sha256[name as keyof typeof INT8_SOURCE.sha256]))
  it('table as printed (README results table)', () => {
    const f = (v: number | null, d: number) => (v === null ? '—' : v.toFixed(d))
    expect(rows.map((r) => [r.id, f(r.map, 4), f(r.ms1, 2), f(r.ms4, 2), f(r.mb, 2)])).toEqual([
      ['classical', '0.5322', '2.13', '—', '—'],
      ['fp32', '0.9107', '3.57', '1.52', '1.53'],
      ['int8-static', '0.9097', '1.38', '0.61', '0.42'],
      ['int8-dynamic', '0.9097', '1.82', '1.54', '0.41'],
      ['prune25', '0.8919', '2.84', '—', '1.02'],
      ['prune50', '0.8454', '2.42', '—', '0.58'],
      ['prune50-int8', '0.8411', '1.25', '—', '0.18'],
    ])
  })
})
