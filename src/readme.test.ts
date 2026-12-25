import { describe, expect, it } from 'vitest'
import readme from '../README.md?raw'
import page from '../index.html?raw'
import raw from './data/walkthrough.json'
import { TABLE, facts } from './content/pixelFall'
import type { Walkthrough } from './content/pixelFall'
import { VALUE } from './content/overview'
import { methods } from './content/detect'
import { CHAPTER_IDS } from './lib/route'
import { variant } from './content/softint8'
import { calls, facts as callFacts } from './content/calls'
import { ofFp32 } from './content/profile'
import { at } from './content/pitchwhy'

// The README's headline number is the soft-argmax row of the chapter 2 table; the two must not drift apart.
describe('README headline number', () => {
  it('quotes the soft-argmax head parameters and median error from src/content/detect.ts', () => {
    const m = methods.find((x) => x.id === 'softargmax')!
    expect(readme).toContain(`${Math.round(m.params / 1000)}k-parameter soft-argmax head finds the cube to ${m.median.toFixed(2)} mm median error`)
  })
})

// The chapter count is typed as a word in the README opening and in the page's share description.
describe('chapter count in words', () => {
  it('README and index.html say the number of chapters the app has', () => {
    const word = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][CHAPTER_IDS.length]
    expect(readme).toContain(`in ${word} chapters`)
    expect(page).toContain(`in ${word} chapters`)
  })
})

// The README chapter table quotes the overview card of each chapter; same order as the app.
describe('README chapter table = overview cards', () => {
  const lines = readme.split('\n').filter((l) => /^\| \d+\. /.test(l))
  it('one row per chapter, each opening with that chapter card value', () => {
    expect(lines).toHaveLength(CHAPTER_IDS.length)
    CHAPTER_IDS.forEach((id, i) => expect(lines[i].split('|')[2].trim().startsWith(VALUE[id])).toBe(true))
  })
  it('rows 3, 6, 7 and 8: the second fact of each row is the chapter’s own value', () => {
    const mm = (id: 'all' | 'head') => variant(id).medianMm.toFixed(2)
    expect(lines[2]).toContain(`as 8-bit integers the same network gets ${mm('all')} mm, worse than the OpenCV baseline; ${mm('head')} mm with the soft-argmax kept in float`)
    const photo = calls('real', 'hard')
    expect(lines[5]).toContain(`${callFacts(photo).called('box')} of the ${photo.detections} confident detections are called box, ${photo.table.nothing.box} of them on no object`)
    const pc = (v: number) => Math.round(v * 100)
    expect(lines[6]).toContain(`leaves ${pc(ofFp32('prune50', 'macs'))} % of the multiply-adds and still ${pc(ofFp32('prune50', 'ms'))} % of the time`)
    expect(lines[7]).toContain(`sees +1° in ${pc(at(1).worse)} % of frames and −1° in ${pc(at(-1).worse)} %`)
    expect(at(-1).score).toBeLessThan(at(0).score)
  })
  it('chapter 2 row: OpenCV median without the fitted scalar', () => {
    expect(lines[1]).toContain(`OpenCV without it: ${methods.find((m) => m.id === 'sat')!.median.toFixed(2)} mm`)
  })
})

describe('README Pixel Fall paragraph = the figure and its data', () => {
  it('quotes the opening picture and the 2,000-picture run', () => {
    const d = raw as Walkthrough
    const [a, b] = (['plain', 'painted'] as const).map((p) => facts(d, d.scenes[0], p))
    expect(readme).toContain(`its ${a.pixels.toLocaleString('en')} tiles`)
    expect(readme).toContain(`the largest error: ${a.worst.toFixed(1)} mm, on an object that is ${Math.round(a.hidden * 100)} % hidden`)
    expect(readme).toContain(`gets ${b.peaks} peaks instead of ${a.peaks}`)
    expect(readme).toContain(`Over ${TABLE.pictures.toLocaleString('en')} test pictures the median position error is ${TABLE.median.toFixed(2)} mm, and ${TABLE.perfect.toFixed(2)} mm with perfect boxes`)
  })
})
