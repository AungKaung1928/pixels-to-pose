import { describe, expect, it } from 'vitest'
import src from '../KeypointInt8.tsx?raw'
import all from '../data/cube/int8/int8_report.json'
import act16 from '../data/cube/int8/int8_report_a16w8.json'
import expectOnly from '../data/cube/int8/int8_report_fp32expect.json'
import kp from '../data/cube/int8/int8_report_fp32kp.json'
import softmaxOnly from '../data/cube/int8/int8_report_fp32smonly.json'
import head from '../data/cube/int8/int8_report_fp32softargmax.json'
import { HEADS } from './keypoints'
import { CLASSICAL_MM, MECHANISM, MECH_FP32_MM, SETUP, VARIANTS, variant } from './softint8'

describe('INT8 on the soft-argmax network (mujoco-cube-pose-cnn runs/hard_softargmax/int8_report*.json)', () => {
  it('rows as the source results page prints them: median mm, radial bias mm', () => {
    expect(VARIANTS.map((v) => `${v.id} ${v.medianMm.toFixed(3)} ${v.biasMm.toFixed(2)}`)).toEqual([
      'fp32 0.587 -0.02',
      'all 1.031 -0.70',
      'softmax 1.030 -0.69',
      'expect 0.847 -0.40',
      'head 0.683 -0.08',
      'kp 0.657 -0.08',
      'act16 0.608 -0.10',
    ])
  })
  it('each file left in float what its row says', () => {
    expect(all.fp32_prefixes).toEqual([])
    expect(softmaxOnly.fp32_prefixes).toEqual(['/head/head.0/Softmax'])
    expect(expectOnly.fp32_prefixes).toEqual(['/head/head.0/Mul', '/head/head.0/ReduceSum'])
    expect(head.fp32_prefixes).toEqual(['/head/head.0/'])
    expect(kp.fp32_prefixes).toEqual(['/head/head.0/', '/kp/'])
    expect([act16.fp32_prefixes, act16.activations]).toEqual([[], 'uint16'])
  })
  it('all six files score the same fp32 network on the same images with the same calibration', () => {
    for (const f of [all, softmaxOnly, expectOnly, head, kp, act16]) {
      expect(f.fp32).toEqual(all.fp32)
      expect([f.run, f.calib_images, f.calib_split, f.val_images, f.ort, f.bytes.fp32]).toEqual(['hard_softargmax', 200, 'train', 2000, all.ort, 119124])
    }
    expect(SETUP).toEqual({ calib: 200, val: 2000, ort: all.ort, ms: all.latency_ms_p50_1t })
  })
  it('the fp32 row is the soft-argmax network of the chapter’s first table', () => {
    expect(variant('fp32').medianMm.toFixed(2)).toBe(HEADS.find((h) => h.id === 'softargmax')!.median.toFixed(2))
  })
  it('what the note claims: all-INT8 is worse than the classical baseline, only the two widest float regions and 16-bit beat it; 16-bit takes twice the fp32 time', () => {
    expect(CLASSICAL_MM.toFixed(2)).toBe('0.76')
    expect(VARIANTS.filter((v) => v.medianMm < CLASSICAL_MM).map((v) => v.id)).toEqual(['fp32', 'head', 'kp', 'act16'])
    expect(variant('act16').time.toFixed(1)).toBe('2.0')
    expect([all.latency_ms_p50_1t.fp32.toFixed(2), all.latency_ms_p50_1t.int8.toFixed(2)]).toEqual(['0.22', '0.18'])
    expect([Math.round(variant('fp32').kb), Math.round(variant('all').kb)]).toEqual([119, 60])
    expect(src).toContain('What exactly goes wrong is not pinned down')
    expect(src).toContain('まだ特定できていません。')
  })
  it('head-only simulation (int8_mechanism.json): 0.605, 0.668, 0.695 mm and bias -0.11 mm, every row far below the whole graph', () => {
    expect(MECHANISM.map((r) => `${r.id} ${r.medianMm.toFixed(3)} ${r.biasMm.toFixed(2)}`)).toEqual(['logits 0.605 -0.02', 'probability_map 0.668 -0.11', 'both 0.695 -0.11'])
    expect(MECH_FP32_MM.toFixed(3)).toBe(variant('fp32').medianMm.toFixed(3))
    for (const r of MECHANISM) expect(r.medianMm).toBeLessThan(variant('all').medianMm - 0.3)
  })
})
