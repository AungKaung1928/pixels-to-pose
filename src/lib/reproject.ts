// Where a LiDAR point lands in the image when the LiDAR-to-camera calibration is slightly wrong
// (pinhole camera, point on the optical axis, small error).
// Rotation about a camera axis in the image plane (pitch, yaw): the ray turns by the angle, so the pixel moves
// f * tan(angle), whatever the depth. Translation sideways (x) or up-down (y) by t: the pixel moves f * t / z.

/** Pixel shift of an on-axis point for a pitch or yaw error of `deg` degrees; f is the focal length in pixels. */
export function rotationShiftPx(f: number, deg: number): number {
  return f * Math.tan((Math.abs(deg) * Math.PI) / 180)
}

/** Pixel shift of a point at depth z (m) for a sideways or up-down translation error of t metres. */
export function translationShiftPx(f: number, t: number, z: number): number {
  return (f * Math.abs(t)) / z
}
