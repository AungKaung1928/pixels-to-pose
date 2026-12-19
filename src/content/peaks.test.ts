import { describe, expect, it } from 'vitest'
import int8Src from '../Int8Chapter.tsx?raw'
import realSrc from '../RealChapter.tsx?raw'
import raw from '../data/onnx.json?raw'
import { DECODE_MS, DECODE_SOURCE } from './peaks'
import { realGap } from './real'

describe('numbers typed inside chapter prose match the data files', () => {
  it('sha256 of src/data/onnx.json matches DECODE_SOURCE.sha256', async () => {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
    const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
    expect(hex).toBe(DECODE_SOURCE.sha256)
  })
  it('decode time: 0.18 ms, and the Int8 caveat says the same in EN and JA', () => {
    expect(DECODE_MS).toBe(0.18)
    expect(int8Src).toContain(`decoding adds ${DECODE_MS} ms`)
    expect(int8Src).toContain(`デコードに ${DECODE_MS} ms`)
  })
  it('Real note: sim mAP easy -> hard as in the AP file (EN and JA)', () => {
    const pair = `${realGap.easy.simMap.toFixed(2)} → ${realGap.hard.simMap.toFixed(2)}`
    expect(realSrc).toContain(`(${pair} on randomised renders)`)
    expect(realSrc).toContain(`ランダム化したレンダリングで ${pair})`)
  })
})
