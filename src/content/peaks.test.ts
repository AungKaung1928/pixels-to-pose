import { describe, expect, it } from 'vitest'
import int8Src from '../Int8Chapter.tsx?raw'
import peakSrc from '../PeakChapter.tsx?raw'
import realSrc from '../RealChapter.tsx?raw'
import edgeRaw from '../data/int8/edge_vs_classical.json?raw'
import raw from '../data/onnx.json?raw'
import hopeRaw from '../data/real_hope.json?raw'
import { CELL_CHECK, DECODE_MS, DECODE_SOURCE } from './peaks'

// Byte copies of mujoco-clutter-detect runs/cpp_ort_classical{,_r2..r6}.json at commit 3c75d16 (six C++ timing runs).
const cppFiles = import.meta.glob('../data/int8/cpp/*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const CPP_SHA256: Record<string, string> = {
    'cpp_ort_classical.json': 'dde3e6a3bd395138ca2d50bebd7704b2ac6169073f4158d2d3e49158c1c64ca7',
    'cpp_ort_classical_r2.json': 'dadc318aeaf41e5955745b3b4b5cfa231bffa8b598b4701215aae66fc8e39b6d',
    'cpp_ort_classical_r3.json': '814353fe6d033da4cc8b23f99b635f7c1c3b4fa71110c8bb9146646d2f614786',
    'cpp_ort_classical_r4.json': '9324f9c8d04c5f6ad91fd1baa2691ed35cc45fd2b76c760af513afb71c2cbc81',
    'cpp_ort_classical_r5.json': 'a7bd2c6752fa6718e49832ffe75d031eef5ea6aa4c423c4b95c26219469ec0ae',
    'cpp_ort_classical_r6.json': '2171b64e7843e758c291521bd4338b12c59c0d94e6b65304ee404e49c4fab959',
}
import { realGap } from './real'

describe('Peaks: cell counts and ties come from runs/decode_checks.json', () => {
  it('8,992 validation objects, 0 breaking pairs, ties 0 in fp32 and 60 in INT8; nothing typed by hand', () => {
    expect(CELL_CHECK).toEqual({ objects: 8992, pairs: 0, tiesFp32: 0, tiesInt8: 60 })
    expect(peakSrc).not.toContain('8,992')
    expect(peakSrc).not.toContain('own cell, so peak picking')
    expect(peakSrc.split('CHECK.tiesInt8}').length - 1).toBe(2)
    expect(peakSrc.split('CHECK.pairs}').length - 1).toBe(2)
  })
})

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
  it('Real intro: photo objects median 27.9 px, within 1 px of the 28 px render median the Map chapter uses (EN and JA)', () => {
    const px = JSON.parse(hopeRaw).object_px_median
    expect(Math.abs(px - 28)).toBeLessThan(1)
    expect(realSrc.split(`${px.toFixed(1)} px`).length - 1).toBe(2)
  })
  it('Real note: hard model finds 9 % of objects at IoU 0.5, class ignored (EN and JA)', () => {
    const pct = Math.round(JSON.parse(hopeRaw).models['det_hard_none.pt'].agnostic_recall50 * 100)
    expect(realSrc).toContain(`finds only ${pct} % of objects at IoU 0.5`)
    expect(realSrc.split(`${pct} %`).length - 1).toBe(2)
  })
})

describe('Int8 caveat: C++ end to end under classical in all six runs', () => {
  const runs = Object.entries(cppFiles)
  it('six files, hashes match', async () => {
    expect(runs).toHaveLength(6)
    for (const [path, raw] of runs) expect(await sha(raw)).toBe(CPP_SHA256[path.split('/').pop()!])
  })
  it('margin (classical - C++) / classical spans the range quoted in EN and JA', () => {
    const m = runs.map(([, raw]) => {
      const d = JSON.parse(raw)
      const c = d.classical_ms_p50.e2e_ms
      return ((c - d.cpp_ms_p50.e2e_ms) / c) * 100
    })
    expect(m.every((x) => x > 0)).toBe(true)
    const range = `${Math.min(...m).toFixed(1)}–${Math.max(...m).toFixed(1)} %`
    expect(range).toBe('0.5–7.8 %')
    expect(int8Src.split(range).length - 1).toBe(2)
  })
})
