// Chapter: how much calibration error camera-LiDAR fusion takes. src/data/calib_sensitivity.json is a byte copy of
// camera-lidar-perception runs/calib_sensitivity.json (scripts/sources.json pins the commit): KITTI raw drive
// 2011_09_26_0005, 154 frames, Velodyne points projected into rectified camera 2, one error injected at a time.
import raw from '../data/calib_sensitivity.json'
import { rotationShiftPx, translationShiftPx } from '../lib/reproject'

// Focal length of the rectified KITTI camera 2 in pixels (P_rect_02), as written in the source repo
// (scripts/bench_project.py; its README rounds it to 721).
export const F_PX = 721.5

export type Axis = 'pitch' | 'yaw' | 'roll' | 'tx' | 'ty' | 'tz'
export const AXES: Axis[] = ['yaw', 'pitch', 'roll', 'tx', 'ty', 'tz']
// The three errors the figure draws a formula for.
export const KINDS = ['pitch', 'yaw', 'tx'] as const
export type Kind = (typeof KINDS)[number]
export const isRotation = (a: Axis) => a === 'pitch' || a === 'yaw' || a === 'roll'

export const FRAMES = raw.n_frames
export const DRIVE = raw.drive.replace('_sync', '')
// Depth bins of the measured shift in metres; the last one is open-ended in the file and drawn up to PLOT_MAX_M.
export const PLOT_MAX_M = 60
export const BINS = raw.depth_bins_m.map(([lo, hi]) => [lo, Math.min(hi, PLOT_MAX_M)] as [number, number])
export const binOf = (z: number) => Math.max(0, raw.depth_bins_m.findIndex(([lo, hi]) => z >= lo && z < hi))

export interface Row {
  axis: Axis
  size: number // signed: degrees for a rotation, metres for a translation
  shift: number[] // mean pixel shift per depth bin
  edgePct: number // mean change of the label-free edge score, %
  worsePct: number // share of frames whose edge score gets worse, %
}
export const rows: Row[] = raw.results
  .filter((r) => r.kind !== 'none')
  .map((r) => ({
    axis: r.name as Axis,
    size: r.kind === 'rot' ? r.rot_deg : r.trans_m,
    shift: r.disp_px_mean_by_depth,
    edgePct: r.edge_rise_pct_mean,
    worsePct: Math.round(r.frac_frames_score_worse * 100),
  }))

/** Sizes measured for an axis, positive ones, small to large. */
export const sizesOf = (axis: Axis) => rows.filter((r) => r.axis === axis && r.size > 0).map((r) => r.size).sort((a, b) => a - b)
export const rowOf = (axis: Axis, size: number) => rows.find((r) => r.axis === axis && r.size === size)!

/** The formula's shift for an on-axis point at depth z; only for the kinds the figure draws. */
export const predicted = (kind: Kind, size: number, z: number) =>
  kind === 'tx' ? translationShiftPx(F_PX, size, z) : rotationShiftPx(F_PX, size)

// The size the summary table and the overview card use: 1 degree, 10 cm.
export const HEADLINE = { rot: 1, trans: 0.1 }
export const headline = AXES.flatMap((axis) => [1, -1].map((sign) => rowOf(axis, sign * (isRotation(axis) ? HEADLINE.rot : HEADLINE.trans))))
// Depth bin the card and the text quote for "far": 20 to 40 m.
export const FAR = 2
export const NEAR = 0
