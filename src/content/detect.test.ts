import { describe, expect, it } from 'vitest'
import red from '../data/cube/baseline_red.json?raw'
import sat from '../data/cube/baseline_sat.json?raw'
import calib from '../data/cube/baseline_v2.json?raw'
import flat from '../data/cube/hard_flat.json?raw'
import soft from '../data/cube/hard_softargmax.json?raw'
import onnx from '../data/cube/onnx_report.json?raw'
import { CUBE_SOURCE, cheapest, detectPct, methods, passing } from './detect'

describe('classical or learned (mujoco-cube-pose-cnn README)', () => {
  it('the fixed-hue rule never passes: it finds the cube in 10.9 % of images', () => {
    expect(passing(100, 'median').map((m) => m.id)).not.toContain('hue')
  })
  it('if 0.8 mm median is good enough, one scalar fitted on training data wins (0.06 ms vs 0.12 ms)', () => {
    expect(cheapest(2, 'median')?.id).toBe('calib')
    expect(cheapest(0.8, 'median')?.id).toBe('calib')
    expect(cheapest(0.7, 'median')?.id).toBe('ort8')
  })
  it('the README says the speed gap shrinks from 11x to 3.8x with ONNX Runtime', () => {
    const by = (id: string) => methods.find((m) => m.id === id)!
    expect(by('softargmax').ms / by('calib').ms).toBeCloseTo(10.9, 1)
    expect(by('ort1').ms / by('calib').ms).toBeCloseTo(3.8, 1)
  })
  it('labels say what the source code does: a saturation threshold (not the most saturated blob), PyTorch timed on 8 threads', () => {
    const by = (id: string) => methods.find((m) => m.id === id)!
    expect(by('sat').label.en).toBe('OpenCV, saturation threshold, largest blob')
    expect(by('sat').label.ja).toContain('しきい値')
    for (const id of ['flatten', 'softargmax']) {
      expect(by(id).label.en).toMatch(/PyTorch, 8 threads$/)
      expect(by(id).label.ja).toMatch(/PyTorch、8 スレッド$/)
    }
  })
  it('a tight p95 needs the CNN; nothing passes below 1.32 mm', () => {
    expect(cheapest(1.5, 'p95')?.id).toBe('ort8')
    expect(cheapest(1, 'p95')).toBeNull()
  })
})

const sha = async (t: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')

describe('data files = mujoco-cube-pose-cnn files at the pinned commit', () => {
  const files = {
    'baseline_red.json': red,
    'baseline_sat.json': sat,
    'baseline_v2.json': calib,
    'hard_flat.json': flat,
    'hard_softargmax.json': soft,
    'onnx_report.json': onnx,
  }
  for (const [name, raw] of Object.entries(files))
    it(`sha256 of ${name}`, async () => expect(await sha(raw)).toBe(CUBE_SOURCE.sha256[name as keyof typeof CUBE_SOURCE.sha256]))
  it('table as printed (source README results table)', () => {
    expect(methods.map((m) => [m.id, detectPct(m), m.median.toFixed(2), m.p95.toFixed(2), m.ms.toFixed(2)])).toEqual([
      ['hue', '10.9', '3.22', '5.21', '0.06'],
      ['sat', '100.0', '3.19', '4.24', '0.05'],
      ['calib', '100.0', '0.76', '1.52', '0.06'],
      ['flatten', '100.0', '0.75', '2.00', '1.70'],
      ['softargmax', '100.0', '0.59', '1.32', '0.65'],
      ['ort1', '100.0', '0.59', '1.32', '0.23'],
      ['ort8', '100.0', '0.59', '1.32', '0.12'],
    ])
  })
})
