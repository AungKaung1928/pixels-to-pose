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
  it('Detect: hue rule 3.48 mm and 10.9 %; committed one-thread ONNX time 0.27 ms', () => {
    expect(count(detectSrc, `${by('hue').median.toFixed(2)} mm`)).toBe(2)
    expect(count(detectSrc, `${detectPct(by('hue'))} %`)).toBe(2)
    expect(count(detectSrc, `${onnx.latency_ms['1'].toFixed(2)} ms`)).toBe(2)
  })
  it('Detect: one fitted scalar removes about half of the CNN lead over OpenCV (saturation rule)', () => {
    const lead = by('sat').median - by('softargmax').median
    const removed = by('sat').median - by('calib').median
    expect(removed / lead).toBeGreaterThan(0.45)
    expect(removed / lead).toBeLessThan(0.6)
    expect(detectSrc).toContain('Half the CNN’s apparent lead over OpenCV was a radial bias')
    expect(detectSrc).toContain('CNN の見かけの優位の半分は')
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
  it('Keypoints: soft-argmax head 5x smaller, 2.6x faster than flatten', () => {
    const smaller = Math.round(by('flatten').params / by('softargmax').params)
    const faster = (by('flatten').ms / by('softargmax').ms).toFixed(1)
    expect(keypointSrc).toContain(`${smaller}× smaller, ${faster}× faster and more accurate`)
    expect(by('softargmax').median).toBeLessThan(by('flatten').median)
    expect(by('softargmax').p95).toBeLessThan(by('flatten').p95)
    expect(keypointSrc).toContain(`${smaller} 分の 1`)
    expect(keypointSrc).toContain(`${faster} 倍`)
  })
})
