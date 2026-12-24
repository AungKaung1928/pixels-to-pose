// Setting the chapter opens on (and the overview card reads): camera distance m, vertical FOV deg, image px.
export const DEFAULT = { d: 0.42, fov: 45, res: 128 }
// Image sizes the chapter offers.
export const RESOLUTIONS = [64, 128, 192, 256]
// Cube pixels counted on the 2,000 `easy` validation images of mujoco-cube-pose-cnn (128 px, red mask of
// baseline_cv.py, counted 2026-12-24). The count is not a file in that repo; the chapter and its test quote it.
export const MEASURED_SILHOUETTE = { images: 2000, min: 532, median: 576, max: 656 }
