import { describe, expect, it } from 'vitest'
import src from '../AugmentChapter.tsx?raw'
import readme from '../../README.md?raw'
import raw from '../data/ablation.json'
import { AUGS, BUDGET, CARD, CELLS, FACTS, LOOKS, cell } from './augment'
import { VALUE } from './overview'

describe('ablation run file (mujoco-clutter-detect runs/ablation.json)', () => {
  it('eight cells, as the source results page prints them: fixed-look score, randomised score, training seconds', () => {
    expect(CELLS.map((c) => `${c.train}/${c.aug} ${c.score.easy.toFixed(4)} ${c.score.hard.toFixed(4)} ${Math.round(c.trainS)}`)).toEqual([
      'easy/none 0.9013 0.1465 595',
      'easy/photo 0.8945 0.5214 783',
      'easy/geom 0.9093 0.1808 608',
      'easy/both 0.9060 0.5065 737',
      'hard/none 0.8683 0.8735 589',
      'hard/photo 0.8643 0.8742 782',
      'hard/geom 0.8844 0.8893 648',
      'hard/both 0.8806 0.8857 839',
    ])
  })
  it('each cell’s own-look score is its mAP, the other look is its cross score', () => {
    for (const train of LOOKS)
      for (const aug of AUGS) {
        const r = raw[`${train}/${aug}` as keyof typeof raw]
        expect(r.regime).toBe(train)
        expect(r.aug).toBe(aug)
        expect(r.cross_regime).not.toBe(train)
        expect(cell(train, aug).score[train]).toBe(r.mAP)
        expect(cell(train, aug).found[train]).toBe(r.det_rate)
      }
  })
  it('one budget for all eight: 6000 images, 12 epochs, seed 0', () => {
    expect(BUDGET).toEqual({ images: 6000, epochs: 12, seed: 0 })
    for (const r of Object.values(raw)) expect([r.n_fit, r.epochs, r.seed]).toEqual([6000, 12, 0])
  })
  it('the facts the text prints', () => {
    expect(Math.round(FACTS.closed * 100)).toBe(52)
    expect(FACTS.onTop.toFixed(4)).toBe('0.0007')
    expect(Math.round(FACTS.onTopTime * 100)).toBe(33)
    expect(FACTS.back.toFixed(3)).toBe('0.005')
    expect(FACTS.forth.toFixed(2)).toBe('0.75')
    expect(Math.round(FACTS.foundFixed * 100)).toBe(29)
    expect(FACTS.geom.toFixed(2)).toBe('0.18')
    expect([FACTS.randomised.toFixed(4), FACTS.geomRandomised.toFixed(4), FACTS.geomOnTop.toFixed(3)]).toEqual(['0.8735', '0.8893', '0.016'])
    expect(FACTS.geomOnTop).toBe(raw['hard/geom'].mAP - raw['hard/none'].mAP)
    expect(FACTS.geomOnTop).toBeGreaterThan(0.01) // the line the caveat names
  })
  it('card and README row', () => {
    expect(CARD).toEqual(['0.15', '0.52'])
    expect(VALUE.augment).toBe('0.15 → 0.52')
    expect(readme).toContain(`| 12. Augment or randomise? | ${VALUE.augment} mAP on randomised renders when a detector trained on one fixed look gets photometric augmentation; training on randomised renders gives ${FACTS.randomised.toFixed(2)} (${CELLS.length} detectors, one budget, one seed) |`)
  })
  it('both languages are written from the same values', () => {
    expect(src).toContain('adds ${N.onTop} for ${N.onTopTime} % more training time')
    expect(src).toContain('増えるのは ${N.onTop} で、学習時間は ${N.onTopTime} % 延びます')
    expect(src).toContain('adds ${N.geomOnTop} there (${N.randomised4} → ${N.geomRandomised} in the table)')
    expect(src).toContain('そこで ${N.geomOnTop} 増やします (表の ${N.randomised4} → ${N.geomRandomised})')
    expect(src).not.toContain('by one amount')
    expect(src).not.toContain('同じ量だけ')
  })
})
