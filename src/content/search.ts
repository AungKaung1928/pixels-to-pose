// Chapter: can a label-free search find the camera-LiDAR calibration? Every file in src/data/search is a byte copy of
// a run file of camera-lidar-perception (scripts/sources.json pins the commit). Each run splits a KITTI raw drive
// into 10 disjoint frame subsets and grid-searches the yaw x pitch correction with the lowest mean edge score on each.
// A value is the offset of that optimum from KITTI's own calibration, in degrees: 0 means the search agrees with it.
import ring from '../data/search/score_optimum.json'
import both from '../data/search/score_optimum_both.json'
import oriented from '../data/search/score_optimum_oriented.json'
import ring0001 from '../data/search/heldout_0001_ring.json'
import both0001 from '../data/search/heldout_0001_both.json'
import both0017 from '../data/search/heldout_0017_both.json'
import oriented0013 from '../data/search/heldout_0013_oriented.json'
import recoverRing from '../data/search/recover_calib.json'
import recoverBoth from '../data/search/recover_calib_both.json'
import noGround from '../data/search/score_optimum_both_ground03.json'
import ground from '../data/search/ground_share.json'
import stats from '../data/search/drive_stats.json'

// The three edge scores the source repo tried, in the order it tried them.
export const SCORES = ['ring', 'both', 'oriented'] as const
export type Score = (typeof SCORES)[number]

// The prediction written in the source repo's README before each held-out drive was downloaded: the optimum lands
// within these distances of KITTI's calibration. It is in that README, not in a run file.
export const TOL = { yaw: 0.2, pitch: 0.3 }

interface RawDrive {
  drive: string
  subsets: { yaw_deg: number; pitch_deg: number }[]
  yaw_mean: number
  yaw_std: number
  pitch_mean: number
  pitch_std: number
}
export interface Run {
  drive: string // four digits of the KITTI drive number
  speed: number // mean speed, m/s
  first: boolean // the prediction was written down before this drive was downloaded, for this score
  points: { yaw: number; pitch: number; n: number }[] // subset optima, equal ones merged with their count
  subsets: number
  yaw: [number, number] // mean, std over the subsets
  pitch: [number, number]
  ground: number | null // share of edge points within 0.3 m of the ground plane, where the repo measured it
}

const speeds = stats.drives as Record<string, { speed_mean_mps: number }>
const shares = ground.drives as Record<string, { share_mean: number }>
const run = (d: RawDrive, first: boolean): Run => {
  const points: Run['points'] = []
  for (const s of d.subsets) {
    const hit = points.find((p) => p.yaw === s.yaw_deg && p.pitch === s.pitch_deg)
    if (hit) hit.n++
    else points.push({ yaw: s.yaw_deg, pitch: s.pitch_deg, n: 1 })
  }
  return {
    drive: d.drive.split('_')[4],
    speed: speeds[d.drive].speed_mean_mps,
    first,
    points,
    subsets: d.subsets.length,
    yaw: [d.yaw_mean, d.yaw_std],
    pitch: [d.pitch_mean, d.pitch_std],
    ground: shares[d.drive]?.share_mean ?? null,
  }
}
const tuned = (f: { drives: RawDrive[] }) => f.drives.map((d) => run(d, false))

// Drives 0005, 0002 and 0060 were open while the scores were built. 0001 and 0017 were predicted first for the second
// score, 0013 for the third; the third score was built with 0001 and 0017 already seen.
export const RUNS: Record<Score, Run[]> = {
  ring: [...tuned(ring), run(ring0001.drives[0], false)],
  both: [...tuned(both), run(both0001.drives[0], true), run(both0017.drives[0], true)],
  oriented: [...tuned(oriented), run(oriented0013.drives[0], true)],
}
export const GRID = { lo: ring.grid_deg[0], hi: ring.grid_deg[1], step: ring.grid_deg[2] }
export const SUBSETS = ring.frame_step

// The comparison is done in hundredths of a degree: the files round the means to two decimals.
const inside = (v: number, tol: number) => Math.round(Math.abs(v) * 100) <= Math.round(tol * 100)
export const yawOk = (r: Run) => inside(r.yaw[0], TOL.yaw)
export const pitchOk = (r: Run) => inside(r.pitch[0], TOL.pitch)
export const tally = (runs: Run[]) => ({ n: runs.length, yaw: runs.filter(yawOk).length, pitch: runs.filter(pitchOk).length })

// The tests whose prediction was written first, over both scores that had one: the overview card's number.
export const FIRST = SCORES.flatMap((s) => RUNS[s].filter((r) => r.first))
export const CARD = tally(FIRST)

// Injected error -> what the search found, on 16 frames of drive 0005. "left" is the error that remains against
// KITTI's calibration; "offset" is where the search lands with nothing injected.
const recover = (f: typeof recoverRing) => ({
  frames: f.n_frames,
  drive: f.drive.split('_')[4],
  offset: { yaw: f.kitti_calib_offset_found.yaw_deg, pitch: f.kitti_calib_offset_found.pitch_deg },
  rows: f.results.map((r) => ({
    inject: [r.inject_yaw_deg, r.inject_pitch_deg] as [number, number],
    left: [r.residual_yaw_deg, r.residual_pitch_deg] as [number, number],
    fromOptimum: [r.residual_vs_kitti_optimum_yaw_deg, r.residual_vs_kitti_optimum_pitch_deg] as [number, number],
  })),
})
export const RECOVER = { ring: recover(recoverRing), both: recover(recoverBoth) }
export const GROUND_TOL_M = ground.tol_m
// Share of LiDAR edge points near the ground plane: the drive with the most and the one with the least.
const byShare = Object.entries(shares)
  .map(([d, v]) => ({ drive: d.split('_')[4], share: v.share_mean }))
  .sort((a, b) => a.share - b.share)
export const GROUND = { least: byShare[0], most: byShare[byShare.length - 1], drives: byShare.length }
// The same search with those ground points dropped (second score): the drive that was inside the prediction and left it.
const dropped = tuned(noGround as { drives: RawDrive[] })
const left = dropped.find((r) => !(yawOk(r) && pitchOk(r)) && RUNS.both.some((b) => b.drive === r.drive && yawOk(b) && pitchOk(b)))!
export const REMOVED = { drive: left.drive, yaw: left.yaw[0], pitch: left.pitch[0], minHeight: noGround.min_height_m }
// A parked car: one scene, so the spread over subsets says nothing.
export const PARKED = RUNS.oriented.filter((r) => r.speed < 0.1).map((r) => r.drive)

export const signed = (v: number, digits = 2) => `${v < 0 ? '−' : v > 0 ? '+' : ''}${Math.abs(v).toFixed(digits)}`
