import { describe, expect, it } from 'vitest'
import src from '../RealCalls.tsx?raw'
import raw from '../data/real_hope_confusion.json'
import { CLASSES, IMAGES, MATCH_IOU, MODELS, SAME_MATCHING, SCORE, calls, facts, rowsOf } from './calls'
import { COUNTS } from './real'

describe('confusion counts (mujoco-clutter-detect runs/real_hope_confusion.json)', () => {
  it('every detection is counted exactly once, for both image sets and both models', () => {
    for (const images of IMAGES) for (const model of MODELS) expect(facts(calls(images, model)).cells).toBe(calls(images, model).detections)
    expect([SCORE, MATCH_IOU]).toEqual([0.3, 0.5])
    expect(Object.keys(raw.real['det_hard_none.pt'])).toContain(`score>${SCORE}`)
  })
  it('photos, randomised model: the table of the source results page', () => {
    const c = calls('real', 'hard')
    expect(c.objects).toEqual({ box: 275, cylinder: 310, sphere: 0 })
    expect(rowsOf(c).map((on) => [on, ...CLASSES.map((cls) => c.table[on][cls])])).toEqual([
      ['box', 34, 0, 0],
      ['cylinder', 9, 0, 0],
      ['ignored', 46, 9, 1],
      ['nothing', 264, 5, 30],
    ])
    const f = facts(c)
    expect([f.detections, f.called('box'), f.nothing, f.right, f.found('cylinder')]).toEqual([398, 353, 299, 34, 9])
  })
  it('renders, randomised model: 8,937 of 8,950 found objects named correctly, no ignored row', () => {
    const f = facts(calls('sim', 'hard'))
    expect([f.right, f.matched]).toEqual([8937, 8950])
    expect(rowsOf(calls('sim', 'hard'))).toEqual(['box', 'cylinder', 'sphere', 'nothing'])
  })
  it('renders, fixed-look model: 513 of 1,192 found cylinders and 186 of 872 found spheres called box', () => {
    const c = calls('sim', 'easy')
    const f = facts(c)
    expect([c.table.cylinder.box, f.found('cylinder'), c.table.sphere.box, f.found('sphere'), c.table.nothing.box, f.nothing]).toEqual([513, 1192, 186, 872, 412, 681])
  })
  it('photos, detector trained again on label textures: the second table of the source results page, same matching', () => {
    const c = calls('real', 'texl')
    expect(SAME_MATCHING).toBe(true)
    expect(c.objects).toEqual(calls('real', 'hard').objects)
    expect(rowsOf(c).map((on) => [on, ...CLASSES.map((cls) => c.table[on][cls])])).toEqual([
      ['box', 33, 4, 0],
      ['cylinder', 40, 10, 7],
      ['ignored', 27, 16, 2],
      ['nothing', 78, 18, 43],
    ])
    const f = facts(c)
    expect([f.detections, f.nothing, f.found('cylinder')]).toEqual([278, 139, 57])
  })
  it('the photos are the same 50 as in the rest of the chapter: 585 scored objects', () => {
    const c = calls('real', 'easy')
    expect(c.objects).toEqual(calls('real', 'hard').objects)
    expect(COUNTS.real).toBe(50)
  })
  it('the note’s “every one” holds: all found cans are called box', () => {
    const c = calls('real', 'hard')
    expect(c.table.cylinder.box).toBe(facts(c).found('cylinder'))
    expect(src).toContain('Box is the class this detector falls back to when the look is unfamiliar.')
    expect(src).toContain('見た目が見慣れないとき、この検出器は box に逃げます。')
  })
})
