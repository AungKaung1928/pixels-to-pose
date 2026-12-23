// Geometry and timing of the Pixel Fall figure. One world frame (metres, table at z = 0) holds everything: the robot
// camera, the picture floating in front of its lens, and the table. The viewer first looks from the lens itself, so the
// picture fills the view; later the viewer steps aside and every pixel moves along its own ray, a straight line from
// the picture to the table. Nothing here touches the DOM: the WebGL and the 2D renderer both read these numbers.

export type V3 = readonly [number, number, number]
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: V3): V3 => add([0, 0, 0], a, 1 / Math.hypot(...a))
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
/** 0 before a, 1 after b, smooth between. */
export const ramp = (x: number, a: number, b: number) => {
  const k = clamp01((x - a) / (b - a))
  return k * k * (3 - 2 * k)
}

// ---------------------------------------------------------------- robot camera

export interface CameraData {
  pos_mm: number[]
  right: number[]
  up: number[]
  fovy: number
}
export interface Eye {
  pos: V3
  right: V3
  up: V3
  back: V3
  size: number // picture width in pixels
  f: number // focal length in pixels
}

export function robotCamera(c: CameraData, size: number): Eye {
  const right = c.right as unknown as V3
  const up = c.up as unknown as V3
  const pos: V3 = [c.pos_mm[0] / 1000, c.pos_mm[1] / 1000, c.pos_mm[2] / 1000]
  return { pos, right, up, back: cross(right, up), size, f: size / 2 / Math.tan((c.fovy * Math.PI) / 360) }
}

/** Direction of the ray through picture point (u, v) in pixels, v down; its length along the camera axis is 1. */
export const ray = (c: Eye, u: number, v: number): V3 =>
  add(add(add([0, 0, 0], c.back, -1), c.right, (u - c.size / 2) / c.f), c.up, (c.size / 2 - v) / c.f)

/** The picture hangs this far in front of the lens (m). */
export const PICTURE_AT = 0.2
export const onPicture = (c: Eye, u: number, v: number, lift = 0): V3 => add(add(c.pos, ray(c, u, v), PICTURE_AT), c.back, lift)
/** Where the ray through (u, v) meets the horizontal plane at height z (m). */
export function onTable(c: Eye, u: number, v: number, z: number): V3 {
  const d = ray(c, u, v)
  return add(c.pos, d, (z - c.pos[2]) / d[2])
}

// ---------------------------------------------------------------- steps

export const STEPS = ['picture', 'cells', 'scores', 'peaks', 'boxes', 'camera', 'fall', 'check'] as const
export type StepId = (typeof STEPS)[number]
export const LAST = STEPS.length - 1

/** Rest on step i, then the move from step i to i + 1 (ms). The last step is the end: it stays. */
export const HOLD_MS = [1100, 2300, 2900, 2900, 2900, 3000, 2600]
export const MOVE_MS = [900, 1700, 1500, 1500, 2100, 2600, 1900]
export const TOTAL_MS = [...HOLD_MS, ...MOVE_MS].reduce((a, b) => a + b, 0)

/** Playhead position (0 = first step, LAST = last step) after ms of playing from the start. */
export function positionAt(ms: number): number {
  let t = ms
  for (let i = 0; i < LAST; i++) {
    if (t < HOLD_MS[i]) return i
    t -= HOLD_MS[i]
    if (t < MOVE_MS[i]) return i + t / MOVE_MS[i]
    t -= MOVE_MS[i]
  }
  return LAST
}
/** Inverse of positionAt; a step at rest maps to the start of its rest. */
export function msAt(pos: number): number {
  let ms = 0
  for (let i = 0; i < LAST; i++) {
    if (pos <= i) return ms
    if (pos < i + 1) return ms + HOLD_MS[i] + (pos - i) * MOVE_MS[i]
    ms += HOLD_MS[i] + MOVE_MS[i]
  }
  return ms
}

// ---------------------------------------------------------------- tiles: one per pixel, one layout per step

export const FLOATS = 9 // x y z, half-width, half-height, tower height, r g b
export const TOWER = 0.055 // height of a score of 1 (m)
export type Rgb = readonly [number, number, number]
export interface Palette {
  score: Rgb
  peak: Rgb
}

export interface Layout {
  tiles: Float32Array
  onTable: boolean // tile axes: the table's (x, y, z) or the picture's (right, up, towards the lens)
  towers: boolean
}

export interface Shot {
  rgb: Uint8ClampedArray | Uint8Array // size x size x 4
  scores: Uint8Array // grid x grid, 255 = 1
  peaks: readonly (readonly [number, number])[]
}

const DIM = 0.3 // picture brightness under the towers

/** Tile layout of the shot at a step. Steps that show the same thing share a layout (see LAYOUT_OF). */
export function layout(kind: 'picture' | 'cells' | 'scores' | 'peaks' | 'table', c: Eye, shot: Shot, stride: number, planeZ: number, pal: Palette): Layout {
  const n = c.size
  const grid = n / stride
  const out = new Float32Array(n * n * FLOATS)
  const px = PICTURE_AT / c.f // picture pixel in metres
  const kept = new Set(shot.peaks.map(([x, y]) => y * grid + x))
  const gather = kind === 'picture' ? 1 : 0.8
  for (let v = 0, o = 0; v < n; v++)
    for (let u = 0; u < n; u++, o += FLOATS) {
      const i = (v * n + u) * 4
      const col = [shot.rgb[i] / 255, shot.rgb[i + 1] / 255, shot.rgb[i + 2] / 255]
      let p: V3
      let w = (px / 2) * gather
      let l = w
      let h = 0
      if (kind === 'table') {
        p = onTable(c, u + 0.5, v + 0.5, planeZ)
        w = Math.abs(onTable(c, u + 1, v + 0.5, planeZ)[0] - onTable(c, u, v + 0.5, planeZ)[0]) / 2
        l = Math.abs(onTable(c, u + 0.5, v, planeZ)[1] - onTable(c, u + 0.5, v + 1, planeZ)[1]) / 2
        const far = 1 - 0.85 * ramp(p[1], 0.16, 0.5) // the far end of the table fades into the dark
        for (let k = 0; k < 3; k++) col[k] *= far
      } else {
        const cu = (Math.floor(u / stride) + 0.5) * stride
        const cv = (Math.floor(v / stride) + 0.5) * stride
        p = onPicture(c, cu + (u + 0.5 - cu) * gather, cv + (v + 0.5 - cv) * gather)
        const cell = Math.floor(v / stride) * grid + Math.floor(u / stride)
        const s = shot.scores[cell] / 255
        if (kind === 'scores') {
          h = s * TOWER
          const k = clamp01(s * 2.2)
          for (let j = 0; j < 3; j++) col[j] = col[j] * DIM * (1 - k) + pal.score[j] * k
        } else if (kind === 'peaks') {
          const on = kept.has(cell)
          h = on ? s * TOWER : 0
          for (let j = 0; j < 3; j++) col[j] = on ? pal.peak[j] : col[j] * DIM
        }
      }
      out.set([p[0], p[1], p[2], w * 1.03, l * 1.03, h, col[0], col[1], col[2]], o)
    }
  return { tiles: out, onTable: kind === 'table', towers: kind === 'scores' || kind === 'peaks' }
}

export const LAYOUTS = ['picture', 'cells', 'scores', 'peaks', 'table'] as const
export type LayoutId = (typeof LAYOUTS)[number]
export const LAYOUT_OF: Record<StepId, LayoutId> = {
  picture: 'picture', cells: 'cells', scores: 'scores', peaks: 'peaks', boxes: 'picture', camera: 'picture', fall: 'table', check: 'table',
}
/** Direction the tiles start moving in, per move: weight on u, on v, and an offset (u, v in 0..1, v down). */
export const WAVES: readonly V3[] = [
  [0.5, 0.5, 0], [0.2, -0.8, 0.8], [0, 0, 0.5], [0, -1, 1], [0, 0, 0], [0.15, -0.85, 0.85], [0, 0, 0],
]

// ---------------------------------------------------------------- viewer

export interface View {
  eye: V3
  target: V3
  up: V3
  tan: number // tangent of half the vertical field of view, for a square figure
}

export function views(c: Eye): readonly View[] {
  const mid = onPicture(c, c.size / 2, c.size / 2)
  const front: View = { eye: c.pos, target: mid, up: c.up, tan: c.size / 2 / c.f / 0.93 }
  // Above the near edge of the picture, with 'towards the lens' as up: the picture lies flat and the towers stand.
  const over = (side: number, lift: number): View => ({
    eye: add(mid, unit(add(add(add([0, 0, 0], c.back, lift), c.up, -0.8), c.right, side)), 0.385),
    target: add(mid, c.back, 0.012), up: c.back, tan: 0.245,
  })
  const aside: View = { eye: [0.8, -0.78, 0.5], target: [-0.01, -0.165, 0.15], up: [0, 0, 1], tan: 0.262 }
  const above: View = { eye: [0, 0.01, 0.8], target: [0, 0.011, 0], up: [0, 1, 0], tan: 0.235 }
  return [front, front, over(0.3, 0.62), over(-0.28, 0.7), front, aside, { ...aside, eye: [0.74, -0.8, 0.6], target: [0, -0.13, 0.12] }, above]
}

export function viewAt(all: readonly View[], pos: number): View {
  const i = Math.min(LAST - 1, Math.floor(pos))
  const k = ramp(pos - i, 0, 1)
  const [a, b] = [all[i], all[i + 1]]
  return { eye: lerp3(a.eye, b.eye, k), target: lerp3(a.target, b.target, k), up: lerp3(a.up, b.up, k), tan: a.tan + (b.tan - a.tan) * k }
}

/** Column-major view-projection matrix. A figure narrower than tall keeps the square view's width. */
export function matrix(v: View, aspect: number): Float32Array {
  const z = unit(add(v.eye, v.target, -1))
  const x = unit(cross(v.up, z))
  const y = cross(z, x)
  const t = v.tan / Math.min(1, aspect)
  const [near, far] = [0.02, 6]
  const [sx, sy, a, b] = [1 / (t * aspect), 1 / t, (far + near) / (near - far), (2 * far * near) / (near - far)]
  const e: V3 = [-dot(x, v.eye), -dot(y, v.eye), -dot(z, v.eye)]
  return new Float32Array([
    x[0] * sx, y[0] * sy, z[0] * a, -z[0],
    x[1] * sx, y[1] * sy, z[1] * a, -z[1],
    x[2] * sx, y[2] * sy, z[2] * a, -z[2],
    e[0] * sx, e[1] * sy, e[2] * a + b, -e[2],
  ])
}

/** World point to figure pixels; the third value is the distance in front of the viewer. */
export function toScreen(m: Float32Array, p: V3, w: number, h: number): [number, number, number] {
  const c = (r: number) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]
  const d = c(3)
  return [((c(0) / d + 1) / 2) * w, ((1 - c(1) / d) / 2) * h, d]
}
