import { describe, expect, it } from 'vitest'
import readme from '../README.md?raw'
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

// The README chapter table quotes the overview card of each chapter; same order as the app.
describe('README chapter table = overview cards', () => {
  const lines = readme.split('\n').filter((l) => /^\| \d\. /.test(l))
  it('one row per chapter, each opening with that chapter card value', () => {
    expect(lines).toHaveLength(CHAPTER_IDS.length)
    CHAPTER_IDS.forEach((id, i) => expect(lines[i].split('|')[2].trim().startsWith(VALUE[id])).toBe(true))
  })
  it('chapter 2 row: calibrated OpenCV median', () => {
    expect(lines[1]).toContain(`one scalar fitted on training data: ${methods.find((m) => m.id === 'calib')!.median.toFixed(2)} mm`)
  })
})
