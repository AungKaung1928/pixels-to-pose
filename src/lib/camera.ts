// Pinhole camera looking straight down at a table (mujoco-cube-pose-cnn scene.xml: camera `top`,
// fovy 45 deg, 0.45 m above the table, cube centre 0.42 m and cube top face 0.39 m from the lens, 128 x 128 image).

/** Metres of table covered by one pixel at distance d (m), vertical field of view fovyDeg, image height px. */
export function metresPerPixel(d: number, fovyDeg: number, px: number): number {
  return (2 * d * Math.tan((fovyDeg * Math.PI) / 360)) / px
}

/** Pixels an object of side `side` (m) covers when seen face-on. */
export function silhouettePixels(side: number, mPerPx: number): number {
  return (side / mPerPx) ** 2
}

/** Pixels the top face of a cube covers when the cube centre is d (m) from the lens: the face is side/2 nearer. */
export function topFacePixels(side: number, d: number, fovyDeg: number, px: number): number {
  return silhouettePixels(side, metresPerPixel(d - side / 2, fovyDeg, px))
}

/** What is left of a one-pixel error after averaging n independent pixels: one pixel / sqrt(n)
 * (rule of thumb from docs/RESULTS.md of mujoco-cube-pose-cnn, not a hard limit). */
export function averagedFloor(mPerPx: number, n: number): number {
  return mPerPx / Math.sqrt(n)
}
