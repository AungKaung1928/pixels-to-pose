import { describe, expect, it } from 'vitest'
import int8Src from '../Int8Chapter.tsx?raw'
import mapSrc from '../MapChapter.tsx?raw'
import realSrc from '../RealChapter.tsx?raw'
import sources from '../../scripts/sources.json'
import table from '../data/table_position.json'
import { measured } from '../lib/iou'
import { rows, source } from './int8'
import { CELL_CHECK } from './peaks'
import { COUNTS } from './real'

// Numbers typed by hand into chapter text that no other test reads. Found by changing each typed number in turn and
// running the suite: these were the measured ones that no test noticed.
const count = (src: string, s: string) => src.split(s).length - 1
const content = import.meta.glob('./*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

describe('commit pins', () => {
  it('every commit written in src/content is a commit scripts/sources.json fetches from', () => {
    const pinned = new Set(Object.values(sources).map((s) => s.commit))
    const typed = Object.entries(content)
      .filter(([name]) => !name.includes('.test.'))
      .flatMap(([name, src]) => [...src.matchAll(/\b[0-9a-f]{40}\b/g)].map((m) => [name, m[0]] as const))
    expect(typed.length).toBeGreaterThan(5)
    for (const [name, commit] of typed) expect(pinned.has(commit), `${name}: ${commit}`).toBe(true)
  })
})

describe('Shrink the detector: counts and the classical time in the text', () => {
  it('validation split: images and objects as counted in table_position.json and decode_checks.json', () => {
    expect(table.objects).toBe(CELL_CHECK.objects)
    expect(count(int8Src, `${table.images} validation images, ${table.objects} objects`)).toBe(1)
    expect(count(int8Src, `検証画像 ${table.images} 枚、物体 ${table.objects} 個`)).toBe(1)
  })
  it('classical time of the dashed line and of the source line = the classical row of the table', () => {
    const ms = rows.find((r) => r.id === 'classical')!.ms1.toFixed(2)
    expect(count(int8Src, `classical pipeline, ${ms} ms`)).toBe(1)
    expect(count(int8Src, `古典的パイプライン ${ms} ms`)).toBe(1)
    expect(source.label).toContain(`the classical ${ms} ms`)
  })
})

describe('What mAP sees: the note under the table', () => {
  it('at the quoted shift AP50 is still 1.0 and mAP has lost more than half', () => {
    const at = measured.find((m) => m.d === 4)!
    expect(at.ap50.toFixed(1)).toBe('1.0')
    expect(at.map).toBeLessThan(0.5)
    expect(mapSrc).toContain(`At ${at.d} px AP50 is still ${at.ap50.toFixed(1)} while mAP has lost more than half`)
    expect(mapSrc).toContain(`${at.d} px では AP50 はまだ ${at.ap50.toFixed(1)}`)
  })
})

describe('Same detector, real photos: the photo count in the opening', () => {
  it('the count of labelled photos is the one in ap_by_iou.json', () => {
    expect(realSrc).toContain(`Here it meets ${COUNTS.real} labelled photos`)
    expect(count(realSrc, `${COUNTS.real} 枚`)).toBeGreaterThan(0)
  })
})
