import { describe, expect, it } from 'vitest'
import int8Src from '../Int8Chapter.tsx?raw'
import realSrc from '../RealChapter.tsx?raw'
import edgeRaw from '../data/int8/edge_vs_classical.json?raw'
import raw from '../data/onnx.json?raw'
import hopeRaw from '../data/real_hope.json?raw'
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

// Byte copies of mujoco-clutter-detect runs/edge_vs_classical.json and runs/real_hope.json at commit 3c75d16;
// used only here, to check numbers the chapter text quotes.
const sha = async (t: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')

describe('prose numbers backed by files only the tests read', () => {
  it('file hashes', async () => {
    expect(await sha(edgeRaw)).toBe('89e8df7e229c8944daae36cd1850915da2008ace1d25b1a64a48c3b945f3bd77')
    expect(await sha(hopeRaw)).toBe('b109a9863d44fbb4c6fae297c8c0f80a3aa41d6e35f99ccb1e5ae32764044794')
  })
  it('Int8 caveat: one-process re-timing (medians), EN and JA', () => {
    const ms = JSON.parse(edgeRaw).ms_per_img
    const [c, m, e] = [ms['classical bgsub+ws'], ms['int8 model'], ms['int8 end to end']].map((x) => x.median.toFixed(2))
    expect(int8Src).toContain(`classical took ${c} ms, INT8 ${m} ms as a model and ${e} ms end to end`)
    for (const v of [c, m, e]) expect(int8Src.split(v + ' ms').length - 1).toBe(2)
  })
  it('Real note: hard model finds 9 % of objects at IoU 0.5, class ignored (EN and JA)', () => {
    const pct = Math.round(JSON.parse(hopeRaw).models['det_hard_none.pt'].agnostic_recall50 * 100)
    expect(realSrc).toContain(`finds only ${pct} % of objects at IoU 0.5`)
    expect(realSrc.split(`${pct} %`).length - 1).toBe(2)
  })
})
