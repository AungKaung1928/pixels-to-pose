import seen from '../data/cube/silhouette_pixels.json'

// Setting the chapter opens on (and the overview card reads): camera distance m, vertical FOV deg, image px.
export const DEFAULT = { d: 0.42, fov: 45, res: 128 }
// Image sizes the chapter offers.
export const RESOLUTIONS = [64, 128, 192, 256]
// Cube pixels counted on the 2,000 `easy` validation images of mujoco-cube-pose-cnn (128 px, mask R - G > 60):
// src/data/cube/silhouette_pixels.json is a byte copy of its runs/silhouette_pixels.json (scripts/sources.json).
export const MEASURED_SILHOUETTE = { images: seen.images, min: seen.pixels.min, median: seen.pixels.median, max: seen.pixels.max }
export const SILHOUETTE_FILE = seen
