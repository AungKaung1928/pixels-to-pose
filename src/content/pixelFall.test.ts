import { describe, expect, it } from 'vitest'
import raw from '../data/walkthrough.json'
import css from '../components/pixel-fall.css?raw'
import { STEPS } from '../lib/pixelFall'
import { CHAPTER_IDS } from '../lib/route'
import { PAINT_MAP, STEP_CHAPTER, STEP_TEXT, TABLE, facts } from './pixelFall'
import type { Walkthrough } from './pixelFall'

const d = raw as Walkthrough
const PAINTS = ['plain', 'painted'] as const
const numbers = (s: string) => (s.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).sort()

describe('step texts', () => {
  it('exist in both languages for every step, picture and paint, with the same numbers in both', () => {
    for (const s of d.scenes)
      for (const p of PAINTS) {
        const f = facts(d, s, p)
        for (const id of STEPS) {
          const [en, ja] = [STEP_TEXT.en[id], STEP_TEXT.ja[id]]
          expect(en.value(f)).toBe(ja.value(f))
          expect(ja.text(f, p)).toMatch(/[\u3040-\u30ff]/)
          expect(en.text(f, p)).not.toMatch(/undefined|NaN/)
          // Japanese may repeat a number word English spells out (one cell), never the other way round.
          for (const n of numbers(en.text(f, p))) expect(numbers(ja.text(f, p)), `${id} ${p}: ${n}`).toContain(n)
        }
      }
  })
  it('the opening picture: 6 of 6 found, largest error 40.9 mm on an object that is 39 % hidden', () => {
    const f = facts(d, d.scenes[0], 'plain')
    expect([f.objects, f.peaks, f.right, f.worst]).toEqual([6, 6, 6, 40.9])
    expect(STEP_TEXT.en.check.text(f, 'plain')).toContain('39 %')
  })
  it('new paint costs detections in every picture, and adds peaks where nothing stands', () => {
    for (const s of d.scenes) {
      const [a, b] = PAINTS.map((p) => facts(d, s, p))
      expect(a.right).toBe(a.objects)
      expect(a.peaks).toBe(a.objects)
      expect(b.right).toBeLessThan(a.right)
      expect(b.peaks).toBeGreaterThan(b.right)
    }
  })
  it('the note: hidden objects are worse, and perfect boxes do not help', () => {
    expect(TABLE.hidden).toBeGreaterThan(1.5 * TABLE.open)
    expect(Math.abs(TABLE.perfect - TABLE.median)).toBeLessThan(0.1)
    expect(PAINT_MAP.painted).toBeLessThan(0.2 * PAINT_MAP.plain)
  })
  it('a box without a match can still sit on an object: the network named the wrong shape', () => {
    const s = d.scenes[0]
    const lone = s.painted.found.filter((f) => f.object < 0)
    const near = lone.map((f) => Math.min(...s.objects.map((o) => Math.hypot(o.xy_mm[0] - f.xy_mm[0], o.xy_mm[1] - f.xy_mm[1]))))
    expect(near.filter((mm) => mm < 10)).toHaveLength(1) // so the text must not say "no object here"
    expect(STEP_TEXT.en.boxes.text(facts(d, s, 'painted'), 'painted')).toContain('of their class')
  })
  it('links only to chapters that exist', () => {
    for (const id of STEPS) for (const p of PAINTS) {
      const c = STEP_CHAPTER(id, p)
      if (c) expect(CHAPTER_IDS).toContain(c)
    }
  })
})

describe('colours of the dark room', () => {
  const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0)
  const token = (n: string) => css.match(new RegExp(`--${n}: (#[0-9a-f]{6});`))![1]
  it('text and marks meet AA on the room', () => {
    for (const n of ['fall-ink', 'fall-ink-2', 'fall-score', 'fall-net'])
      for (const bg of ['room', 'room-2']) expect((lum(token(n)) + 0.05) / (lum(token(bg)) + 0.05), `${n} on ${bg}`).toBeGreaterThanOrEqual(4.5)
  })
})
