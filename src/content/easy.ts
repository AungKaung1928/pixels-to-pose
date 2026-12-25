// Chapter 2, "the easy case". src/data/cube/easy/*.json are byte copies of mujoco-cube-pose-cnn
// runs/<run>/metrics.json (scripts/sources.json pins the commit): the same three methods on the `easy` regime
// (fixed cube colour, fixed light), validation split, n = 2000. The `hard` values are the rows of detect.ts.
import satEasy from '../data/cube/easy/baseline_sat_easy.json'
import calibEasy from '../data/cube/easy/baseline_v2_easy.json'
import softEasy from '../data/cube/easy/easy_softargmax.json'
import { methods } from './detect'

const hard = (id: string) => methods.find((m) => m.id === id)!
export const EASY_ROWS = (
  [
    ['sat', satEasy],
    ['calib', calibEasy],
    ['softargmax', softEasy],
  ] as const
).map(([id, e]) => ({ id, easy: { median: e.xy_median_mm, p95: e.xy_p95_mm }, hard: { median: hard(id).median, p95: hard(id).p95 } }))
export const easyRow = (id: 'sat' | 'calib' | 'softargmax') => EASY_ROWS.find((r) => r.id === id)!
export const EASY_N = satEasy.n
