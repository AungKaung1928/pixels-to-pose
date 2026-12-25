import { describe, expect, it } from 'vitest'
import src from '../MapHidden.tsx?raw'
import { AP50, BY_VISIBLE, OBJECTS, PER_CLASS, SPREAD, WHOLE } from './hidden'
import { rows } from './int8'

describe('per class and by visibility (mujoco-clutter-detect runs/baseline_hard.json, quant_minmax.json)', () => {
  it('whole-set mAP is the chapter 7 table’s: classical 0.532, detector 0.911', () => {
    expect([WHOLE.classical, WHOLE.learned]).toEqual([rows.find((r) => r.id === 'classical')!.map, rows.find((r) => r.id === 'fp32')!.map])
    expect([WHOLE.classical.toFixed(3), WHOLE.learned.toFixed(3)]).toEqual(['0.532', '0.911'])
  })
  it('per class as the source results page prints them', () => {
    expect(PER_CLASS.map((r) => `${r.cls} ${r.classical.toFixed(3)} ${r.learned.toFixed(3)}`)).toEqual(['box 0.391 0.914', 'cylinder 0.510 0.910', 'sphere 0.695 0.908'])
    expect([SPREAD.classical.toFixed(3), SPREAD.learned.toFixed(3)]).toEqual(['0.304', '0.006'])
  })
  it('recall by visibility as the source results page prints it: n, classical, detector', () => {
    expect(BY_VISIBLE.map((r) => `${r.band} ${r.n} ${r.classical.toFixed(3)} ${r.learned.toFixed(3)}`)).toEqual(['0.9-1.0 8078 0.785 1.000', '0.5-0.9 861 0.348 0.999', '0.0-0.5 53 0.000 0.910'])
    expect(OBJECTS).toBe(8992)
    expect(((53 / OBJECTS) * 100).toFixed(1)).toBe('0.6')
  })
  it('class-agnostic AP50 0.82 against 0.70 with the class', () => {
    expect([AP50.agnostic.toFixed(3), AP50.aware.toFixed(3)]).toEqual(['0.823', '0.698'])
    expect(src).toContain('it does not get worse there, it stops')
    expect(src).toContain('悪くなるのではなく、そこで止まります。')
  })
})
