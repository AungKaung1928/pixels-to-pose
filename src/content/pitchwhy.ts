// Chapter 8, last part: why the edge check misses one direction of pitch. src/data/pitch_diagnose.json is a byte copy
// of camera-lidar-perception runs/pitch_diagnose.json (scripts/sources.json pins the commit). `today` is the edge score
// the chapter uses, on its drive: mean distance in pixels from each LiDAR depth edge to the nearest image edge, so
// lower is better.
import raw from '../data/pitch_diagnose.json'

const d = raw.today
export const WHY_DRIVE = { id: d.drive.replace('_sync', ''), frames: d.n_frames }
export const CURVE = d.pitch_deg.map((pitch, i) => ({ pitch, score: d.score_mean[i], fixed: d.score_mean_fixed_points[i], worse: d.frames_worse[i] }))
export const at = (pitch: number) => CURVE.find((c) => c.pitch === pitch)!
export const BEST = CURVE.reduce((a, b) => (b.score < a.score ? b : a))
export const UNMATCHED = { px: 10, points: d.points_over_10px.share_of_points, score: d.points_over_10px.share_of_score }
const iOf = (pitch: number) => d.pitch_deg.indexOf(pitch)
export const BANDS = (['below 0.3 m', '0.3-1.5 m', 'above 1.5 m'] as const).map((key, i) => {
  const b = d.score_change_by_height_above_ground[key]
  return { id: (['low', 'mid', 'high'] as const)[i], share: b.share_of_points, minus: b.px_per_point[iOf(-1)], plus: b.px_per_point[iOf(1)] }
})
export const band = (id: 'low' | 'mid' | 'high') => BANDS.find((b) => b.id === id)!
