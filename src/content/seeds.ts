// Chapter 2, second part: is the CNN's lead over the calibrated OpenCV baseline one lucky training run?
// src/data/cube/seed_spread.json is a byte copy of mujoco-cube-pose-cnn runs/seed_spread.json (scripts/sources.json
// pins the commit): the soft-argmax CNN trained with seeds 0 to 4, each scored against the baseline on the same images.
import raw from '../data/cube/seed_spread.json'

export const SEED_IMAGES = raw.n_val
export const BASELINE = { median: raw.baseline.xy_median_mm, p95: raw.baseline.xy_p95_mm }
export interface SeedRow {
  seed: number
  median: number // mm
  p95: number
  lead: number // baseline median minus CNN median, mm
  leadCi: [number, number] // 95 % interval, images resampled, both methods on the same images
  win: boolean // the whole interval is above zero: the rule written before the new runs
  closer: number // share of images on which the CNN is closer than the baseline
}
export const SEEDS: SeedRow[] = raw.rows.map((r) => ({
  seed: r.train_seed,
  median: r.xy_median_mm,
  p95: r.xy_p95_mm,
  lead: r.lead_mm,
  leadCi: r.lead_ci95_mm as [number, number],
  win: r.win,
  closer: r.share_closer,
}))
export const SEED_MEAN = raw.mean_mm
export const SEED_WINS = raw.wins
// The seed with the smallest lead: at the 95th percentile it is level with the baseline.
export const WEAKEST = SEEDS.reduce((a, b) => (b.lead < a.lead ? b : a))
