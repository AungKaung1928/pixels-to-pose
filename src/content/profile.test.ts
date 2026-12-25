import { describe, expect, it } from 'vitest'
import src from '../Int8Chapter.tsx?raw'
import raw from '../data/int8/op_profile.json'
import { PROFILE, ofFp32, prof, profile } from './profile'

describe('operator profile (mujoco-clutter-detect runs/op_profile.json)', () => {
  it('conditions: 200 images, one thread, the ONNX Runtime version of the file', () => {
    expect(PROFILE).toEqual({ images: 200, threads: 1, ort: raw.ort, load: 1.73 })
    expect(raw.images).toBe('hard/val[:200]')
  })
  it('rows as printed: ms, share of fp32 time, share of time in convolutions', () => {
    expect(profile.map((r) => [r.id, r.ms.toFixed(2), Math.round(ofFp32(r.id, 'ms') * 100), Math.round(r.convShare * 100)])).toEqual([
      ['fp32', '3.27', 100, 99],
      ['prune50', '2.06', 63, 95],
      ['int8-static', '1.32', 40, 82],
      ['int8-dynamic', '2.14', 65, 70],
    ])
  })
  it('half the channels: 49 % of the multiply-adds, 63 % of the time; INT8 graphs have no count', () => {
    expect(Math.round(ofFp32('prune50', 'macs') * 100)).toBe(49)
    expect(ofFp32('prune50', 'ms')).toBeGreaterThan(ofFp32('prune50', 'macs'))
    expect([prof('int8-static').macs, prof('int8-dynamic').macs]).toEqual([null, null])
  })
  it('convolution operators are the ones with conv in their name: Conv, FusedConv, QLinearConv, ConvInteger', () => {
    const names = new Set(Object.values(raw.graphs).flatMap((g) => Object.keys(g.by_op_ms)).filter((op) => /conv/i.test(op)))
    expect([...names].sort()).toEqual(['Conv', 'ConvInteger', 'FusedConv', 'QLinearConv'])
  })
  it('the note is written in both languages from the same values', () => {
    expect(src).toContain('leaves ${P.pruneMacs} % of the multiply-adds and still ${P.pruneMs} % of the time')
    expect(src).toContain('積和演算は ${P.pruneMacs} % に減りますが、時間は ${P.pruneMs} % 残ります')
  })
})
