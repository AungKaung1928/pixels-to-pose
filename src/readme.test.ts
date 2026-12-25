import { describe, expect, it } from 'vitest'
import readme from '../README.md?raw'
import page from '../index.html?raw'
import raw from './data/walkthrough.json'
import { TABLE, facts } from './content/pixelFall'
import type { Walkthrough } from './content/pixelFall'
import { VALUE } from './content/overview'
import { methods } from './content/detect'
import { CHAPTER_IDS } from './lib/route'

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
