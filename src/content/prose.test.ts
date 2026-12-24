import { describe, expect, it } from 'vitest'
import cameraSrc from '../CameraChapter.tsx?raw'
import detectSrc from '../DetectChapter.tsx?raw'
import keypointSrc from '../KeypointChapter.tsx?raw'
import onnx from '../data/cube/onnx_report.json'
import { metresPerPixel } from '../lib/camera'
import { DEFAULT } from './camera'
import { detectPct, methods } from './detect'

// Numbers typed into chapter text (EN and JA each), checked against the hash-pinned data files.
const by = (id: string) => methods.find((m) => m.id === id)!
const count = (src: string, s: string) => src.split(s).length - 1

describe('Detect / Camera / Keypoint text numbers come from mujoco-cube-pose-cnn files', () => {
  it('Detect: hue rule 3.22 mm and 10.9 %; committed one-thread ONNX time 0.27 ms', () => {
    expect(count(detectSrc, `${by('hue').median.toFixed(2)} mm`)).toBe(2)
    expect(count(detectSrc, `${detectPct(by('hue'))} %`)).toBe(2)
    expect(count(detectSrc, `${onnx.latency_ms['1'].toFixed(2)} ms`)).toBe(2)
  })
  it('Detect: one fitted scalar removes most of the CNN lead over OpenCV (saturation rule)', () => {
    const lead = by('sat').median - by('softargmax').median
    const removed = by('sat').median - by('calib').median
    expect(removed / lead).toBeGreaterThan(0.9)
    expect(removed / lead).toBeLessThan(1)
    expect(detectSrc).toContain('Most of the CNN’s apparent lead over OpenCV was a radial bias')
    expect(detectSrc).toContain('CNN の見かけの優位の大部分は')
  })
  it('Detect: what is left is a 1.3× lead for the best CNN, and a tie for the flatten head', () => {
    const [calib, soft, flat] = ['calib', 'softargmax', 'flatten'].map((id) => by(id).median)
    const times = (calib / soft).toFixed(1)
    expect(Math.abs(calib - flat)).toBeLessThan(0.05)
    expect(detectSrc).toContain(`only ${times}× (${soft.toFixed(2)} against ${calib.toFixed(2)} mm median), and the flatten head only ties it (${flat.toFixed(2)} mm)`)
    expect(detectSrc).toContain(`${times} 倍だけで (中央値 ${soft.toFixed(2)} mm 対 ${calib.toFixed(2)} mm)、flatten ヘッドは同程度です (${flat.toFixed(2)} mm)`)
  })
  it("Camera: 'both are below one pixel' at the default setting", () => {
    const pixelMm = metresPerPixel(DEFAULT.d, DEFAULT.fov, DEFAULT.res) * 1000
    expect(by('calib').median).toBeLessThan(pixelMm)
    expect(by('softargmax').median).toBeLessThan(pixelMm)
    expect(cameraSrc).toContain("belowPixel: 'Both are below one pixel.'")
  })
  it('Camera: 27k-parameter CNN', () => {
    expect(count(cameraSrc, `${Math.round(by('softargmax').params / 1000)}k`)).toBe(2)
  })
  it('Keypoints: the two networks share three conv blocks, the flatten one has a fourth (model.py, pinned parameter counts)', () => {
    const conv = (cin: number, cout: number) => cin * cout * 9 + 2 * cout // 3x3 conv without bias + batch norm
    const shared = conv(3, 16) + conv(16, 32) + conv(32, 64)
    expect(shared + conv(64, 128) + (8 * 8 * 128 * 4 + 4)).toBe(by('flatten').params) // fourth block, one dense layer
    // 1x1 conv to 16 keypoints, learned temperature, two dense layers (32 -> 64 -> 4)
    expect(shared + (64 * 16 + 16) + 1 + (32 * 64 + 64) + (64 * 4 + 4)).toBe(by('softargmax').params)
    expect(keypointSrc).not.toContain('Same backbone')
    expect(keypointSrc).not.toContain('バックボーンとデータは同じ')
    expect(keypointSrc).toContain('then one dense layer')
  })
  it('Keypoints: soft-argmax head 5x smaller, 2.6x faster than flatten', () => {
    const smaller = Math.round(by('flatten').params / by('softargmax').params)
    const faster = (by('flatten').ms / by('softargmax').ms).toFixed(1)
    expect(keypointSrc).toContain(`is ${smaller}× smaller, ${faster}× faster and more accurate`)
    expect(by('softargmax').median).toBeLessThan(by('flatten').median)
    expect(by('softargmax').p95).toBeLessThan(by('flatten').p95)
    expect(keypointSrc).toContain(`${smaller} 分の 1`)
    expect(keypointSrc).toContain(`${faster} 倍`)
  })
})
