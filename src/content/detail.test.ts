import { describe, expect, it } from 'vitest'
import src from '../RealDetail.tsx?raw'
import { DETAIL, DETAIL_N, detail } from './detail'

describe('image statistics (mujoco-clutter-detect runs/render_detail.json)', () => {
  it('rows: detail, inside boxes, outside, saturation, noise', () => {
    expect(DETAIL_N).toBe(48)
    expect(DETAIL.map((r) => [r.id, r.detail, r.objects, r.background, r.saturation, r.noise])).toEqual([
      ['real', 1461.5, 2587.4, 461.5, 86.2, 3.57],
      ['hard', 90.6, 796.2, 11.3, 33.9, 0.39],
      ['hard_aug_photo', 306.8, null, null, 56.9, 3.53],
      ['tex', 98.6, 671.3, 21.2, 156.8, 0.43],
      ['texd', 165.5, 661.1, 92.7, 164.5, 0.59],
      ['texl', 246.9, 1894.6, 25.2, 163.7, 0.61],
    ])
  })
  it('the gaps the note prints: background 41 times, objects 3.2 times', () => {
    expect(Math.round(detail('real').background! / detail('hard').background!)).toBe(41)
    expect((detail('real').objects! / detail('hard').objects!).toFixed(1)).toBe('3.2')
  })
  it('“matches the noise and still stops”: augmentation noise within 0.1 of the photos, detail under a quarter', () => {
    expect(Math.abs(detail('hard_aug_photo').noise - detail('real').noise)).toBeLessThan(0.1)
    expect(detail('hard_aug_photo').detail / detail('real').detail).toBeLessThan(0.25)
  })
  it('“lift the objects, leave the background”: label textures more than double the object detail, background stays under 30', () => {
    expect(detail('texl').objects! / detail('hard').objects!).toBeGreaterThan(2)
    expect(detail('texl').background!).toBeLessThan(30)
    expect(src).toContain('It is texture and not sensor noise')
    expect(src).toContain('原因はテクスチャで、センサーのノイズではありません。')
  })
})
