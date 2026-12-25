// Chapter 12. src/data/ablation.json is a byte copy of mujoco-clutter-detect runs/ablation.json (scripts/sources.json
// pins the commit): eight detectors, two training looks x four augmentations, one budget, each scored on the
// validation renders of both looks.
import raw from '../data/ablation.json'

export const LOOKS = ['easy', 'hard'] as const // easy: one fixed look; hard: colours, table shade and light randomised
export type Look = (typeof LOOKS)[number]
export const AUGS = ['none', 'photo', 'geom', 'both'] as const
export type Aug = (typeof AUGS)[number]
export interface Cell {
  train: Look
  aug: Aug
  score: Record<Look, number> // mAP@[.5:.95] on each look's validation renders
  found: Record<Look, number> // share of objects detected
  trainS: number
}
type Key = keyof typeof raw
export const CELLS: Cell[] = LOOKS.flatMap((train) =>
  AUGS.map((aug) => {
    const c = raw[`${train}/${aug}` as Key]
    const other = c.cross_regime as Look
    return { train, aug, score: { [train]: c.mAP, [other]: c.cross.mAP } as Record<Look, number>, found: { [train]: c.det_rate, [other]: c.cross.det_rate } as Record<Look, number>, trainS: c.train_s }
  }),
)
export const cell = (train: Look, aug: Aug) => CELLS.find((c) => c.train === train && c.aug === aug)!
const first = raw['easy/none']
export const BUDGET = { images: first.n_fit, epochs: first.epochs, seed: first.seed }

const gap = cell('hard', 'none').score.hard - cell('easy', 'none').score.hard
export const FACTS = {
  fixed: cell('easy', 'none').score.hard,
  photo: cell('easy', 'photo').score.hard,
  geom: cell('easy', 'geom').score.hard,
  randomised: cell('hard', 'none').score.hard,
  closed: (cell('easy', 'photo').score.hard - cell('easy', 'none').score.hard) / gap, // share of the gap photometric augmentation closes
  onTop: cell('hard', 'photo').score.hard - cell('hard', 'none').score.hard, // photometric augmentation added to randomisation
  onTopTime: cell('hard', 'photo').trainS / cell('hard', 'none').trainS - 1,
  geomRandomised: cell('hard', 'geom').score.hard,
  geomOnTop: cell('hard', 'geom').score.hard - cell('hard', 'none').score.hard, // geometric augmentation added to randomisation
  back: cell('hard', 'none').score.hard - cell('hard', 'none').score.easy, // randomised model taken to the fixed look
  forth: cell('easy', 'none').score.easy - cell('easy', 'none').score.hard,
  foundFixed: cell('easy', 'none').found.hard,
}
export const CARD = [FACTS.fixed.toFixed(2), FACTS.photo.toFixed(2)]
