// Chapter 10, "is it motion distortion?". src/data/search/deskew_*.json and score_optimum_both_near15.json are byte
// copies of camera-lidar-perception runs/ (scripts/sources.json pins the commit): the search of the chapter on the
// fast drive, with every LiDAR point moved to the camera trigger time (spin 1: Velodyne turning clockwise), with the
// same correction for the wrong spin direction as a control, and with points under 15 m only.
import all from '../data/search/score_optimum_both.json'
import near from '../data/search/score_optimum_both_near15.json'
import allCw from '../data/search/deskew_0002_both_spin1.json'
import allWrong from '../data/search/deskew_0002_both_spin-1.json'
import nearCw from '../data/search/deskew_0002_both_near15_spin1.json'
import nearWrong from '../data/search/deskew_0002_both_near15_spin-1.json'
import { RUNS } from './search'

export const DESKEW_DRIVE = '0002'
export const NEAR_M = near.max_range_m
export const DESKEW_SPEED = RUNS.both.find((r) => r.drive === DESKEW_DRIVE)!.speed
type File = { drives: { drive: string; yaw_mean: number; yaw_std: number; pitch_mean: number; pitch_std: number; subsets: unknown[] }[] }
const of = (f: File) => f.drives.find((d) => d.drive.split('_')[4] === DESKEW_DRIVE)!
export const RANGES = ['all', 'near'] as const
export const FIXES = ['none', 'cw', 'wrong'] as const
const FILES: Record<(typeof RANGES)[number], Record<(typeof FIXES)[number], File>> = { all: { none: all, cw: allCw, wrong: allWrong }, near: { none: near, cw: nearCw, wrong: nearWrong } }
export const DESKEW = RANGES.flatMap((range) =>
  FIXES.map((fix) => {
    const d = of(FILES[range][fix])
    return { range, fix, yaw: [d.yaw_mean, d.yaw_std] as [number, number], pitch: [d.pitch_mean, d.pitch_std] as [number, number], subsets: d.subsets.length }
  }),
)
export const deskew = (range: (typeof RANGES)[number], fix: (typeof FIXES)[number]) => DESKEW.find((r) => r.range === range && r.fix === fix)!
