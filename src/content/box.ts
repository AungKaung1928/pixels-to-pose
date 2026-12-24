// Chapter: what a camera box keeps of an object's LiDAR points when the calibration is wrong.
// src/data/box_fusion.json is a byte copy of camera-lidar-perception runs/box_fusion.json (scripts/sources.json pins
// the commit): KITTI raw drive 2011_09_26_0005, labelled 3D boxes projected with the true calibration as the camera box.
import raw from '../data/box_fusion.json'
import { rotationShiftPx, translationShiftPx } from '../lib/reproject'
import { F_PX } from './fusion'

export type BoxAxis = 'yaw' | 'pitch' | 'roll' | 'tx' | 'ty' | 'tz'
export const isRot = (a: BoxAxis | 'none') => a === 'yaw' || a === 'pitch' || a === 'roll'

// The file has two rows per error: objects nearer than SPLIT_M, then the rest.
export const SPLIT_M = raw.results[1].range_m[0]
export const rangeOf = (z: number) => (z < SPLIT_M ? 0 : 1)

export interface BoxRow {
  axis: BoxAxis | 'none'
  size: number // signed: degrees for a rotation, metres for a translation
  kept: [number, number] // mean share of the object's own points still inside its box: near, far
  depthErr: [number, number] // median error of the box's median LiDAR depth, metres: near, far
}
export const boxRows: BoxRow[] = []
for (let i = 0; i < raw.results.length; i += 2) {
  const [a, b] = [raw.results[i], raw.results[i + 1]]
  boxRows.push({
    axis: a.name as BoxRow['axis'],
    size: a.kind === 'rot' ? a.rot_deg : a.trans_m,
    kept: [a.hit_mean, b.hit_mean],
    depthErr: [a.depth_err_median_m, b.depth_err_median_m],
  })
}
export const boxRow = (axis: BoxRow['axis'], size: number) => boxRows.find((r) => r.axis === axis && r.size === size)!
export const boxSizes = (axis: BoxAxis) => boxRows.filter((r) => r.axis === axis && r.size > 0).map((r) => r.size).sort((a, b) => a - b)

export const COUNTS = { objects: raw.n_objects, instances: raw.n_instances, minPoints: raw.min_lidar_points, byType: raw.instances_by_type }
export const BOX_DRIVE = raw.drive.replace('_sync', '')

// The sketch: two example objects (widths are examples, not measurements) and the two errors it can draw sideways.
export const OBJECTS = { person: 0.6, car: 1.8 } as const
export type ObjectId = keyof typeof OBJECTS
export const SKETCH_KINDS = ['yaw', 'tx'] as const
export type SketchKind = (typeof SKETCH_KINDS)[number]

/** Width in pixels of an object `widthM` wide at depth z. */
export const boxWidthPx = (widthM: number, z: number) => (F_PX * widthM) / z
/** Pixel shift of the object's points for the error. */
export const shiftPx = (kind: SketchKind, size: number, z: number) => (kind === 'tx' ? translationShiftPx(F_PX, size, z) : rotationShiftPx(F_PX, size))
/** Shift as a share of the box width. The focal length cancels; for a sideways offset the depth cancels too. */
export const shiftShare = (kind: SketchKind, size: number, widthM: number, z: number) => shiftPx(kind, size, z) / boxWidthPx(widthM, z)

// Rows of the summary table, and the row the overview card quotes: far objects at +2 degrees of yaw.
export const TABLE_ROWS: [BoxRow['axis'], number][] = [['none', 0], ['yaw', 1], ['yaw', -1], ['pitch', 1], ['pitch', -1], ['yaw', 2], ['yaw', -2], ['tx', 0.1], ['tx', -0.1]]
export const CARD = { axis: 'yaw' as const, size: 2 }
export const pct = (v: number) => Math.round(v * 100)
