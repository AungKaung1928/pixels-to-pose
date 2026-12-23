import { describe, expect, it } from 'vitest'
import table from '../data/table_position.json'
import raw from '../data/walkthrough.json'
import { peaks } from './maxpool'
import { FLOATS, HOLD_MS, LAST, MOVE_MS, STEPS, TOTAL_MS, TOWER, WAVES, layout, matrix, msAt, onPicture, onTable, positionAt, robotCamera, toScreen, viewAt, views } from './pixelFall'
import type { Shot } from './pixelFall'

const cam = robotCamera(raw.camera, raw.size)
const Z = raw.plane_z_mm / 1000
const bytes = (b64: string) => Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0))
const SHOTS = raw.scenes.flatMap((s) => [s.plain, s.painted].map((shot) => ({ s, shot })))

describe('geometry against the recorded run', () => {
  it('every box centre, followed along its ray, lands where the experiment says', () => {
    for (const { shot } of SHOTS)
      for (const f of shot.found) {
        const p = onTable(cam, (f.box[0] + f.box[2]) / 2, (f.box[1] + f.box[3]) / 2, Z)
        expect(Math.abs(p[0] * 1000 - f.xy_mm[0])).toBeLessThan(0.15)
        expect(Math.abs(p[1] * 1000 - f.xy_mm[1])).toBeLessThan(0.15)
        expect(p[2]).toBeCloseTo(Z, 9)
      }
  })
  it('recorded errors are the distance between the landing point and the true position', () => {
    for (const { s, shot } of SHOTS)
      for (const f of shot.found) {
        if (f.object < 0) expect(f.error_mm).toBeNull()
        else {
          const o = s.objects[f.object]
          expect(Math.abs(Math.hypot(f.xy_mm[0] - o.xy_mm[0], f.xy_mm[1] - o.xy_mm[1]) - f.error_mm!)).toBeLessThan(0.15)
        }
      }
  })
  it('the app’s own 3 x 3 max-pool picks the cells the network’s decoder picked', () => {
    const n = raw.size / raw.stride
    for (const { shot } of SHOTS) {
      const h = bytes(shot.scores)
      const rows = Array.from({ length: n }, (_, y) => Array.from(h.slice(y * n, y * n + n), (v) => v / 255))
      const got = peaks(rows, raw.threshold).map(String).sort()
      expect(got).toEqual(shot.found.map((f) => String(f.cell)).sort())
    }
  })
  it('a hidden object’s error points away from the camera: the box centre sits too high', () => {
    for (const s of raw.scenes) {
      const worst = s.plain.found.reduce((a, b) => (b.error_mm! > a.error_mm! ? b : a))
      const o = s.objects[worst.object]
      if (o.visible < 0.9) expect(worst.xy_mm[1] - o.xy_mm[1]).toBeGreaterThan(0.9 * worst.error_mm!)
    }
  })
  it('the plane height and threshold are the ones the 2,000-picture run used', () => {
    expect(raw.plane_z_mm).toBeCloseTo(table.plane_z_m * 1000, 6)
    expect(raw.threshold).toBe(table.score_threshold)
  })
})

describe('tiles', () => {
  const n = raw.size
  const rgb = new Uint8Array(n * n * 4).fill(200)
  const f = raw.scenes[0].plain
  const shot: Shot = { rgb, scores: bytes(f.scores), peaks: f.found.map((d) => d.cell as [number, number]) }
  const pal = { score: [0, 1, 1], peak: [1, 0, 0] } as const
  const at = (kind: Parameters<typeof layout>[0]) => layout(kind, cam, shot, raw.stride, Z, pal).tiles
  const read = (t: Float32Array, u: number, v: number) => t.subarray((v * n + u) * FLOATS, (v * n + u + 1) * FLOATS)

  it('one tile per pixel, and a pixel’s path from picture to table is its own ray', () => {
    const [a, b] = [at('picture'), at('table')]
    expect(a.length / FLOATS).toBe(36864)
    for (const [u, v] of [[0, 0], [191, 191], [64, 60], [100, 150]]) {
      const [p, q] = [read(a, u, v), read(b, u, v)]
      const d1 = [0, 1, 2].map((k) => p[k] - cam.pos[k])
      const d2 = [0, 1, 2].map((k) => q[k] - cam.pos[k])
      const cos = (d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2]) / Math.hypot(...d1) / Math.hypot(...d2)
      expect(cos).toBeGreaterThan(1 - 1e-6)
    }
  })
  it('tower height is the score; after the cut only the peak cells stand', () => {
    const [s, p] = [at('scores'), at('peaks')]
    const [cx, cy] = f.found[0].cell
    const [u, v] = [cx * 4 + 1, cy * 4 + 2]
    expect(read(s, u, v)[5]).toBeCloseTo((shot.scores[cy * 48 + cx] / 255) * TOWER, 6)
    let standing = 0
    for (let i = 5; i < p.length; i += FLOATS) if (p[i] > 0) standing++
    expect(standing).toBe(f.found.length * 16)
  })
})

describe('viewer', () => {
  const all = views(cam)
  it('starts at the robot camera’s lens: the picture is centred, upright and undistorted', () => {
    const m = matrix(viewAt(all, 0), 1)
    const [x, y] = toScreen(m, onPicture(cam, 96, 96), 600, 600)
    expect(x).toBeCloseTo(300, 2)
    expect(y).toBeCloseTo(300, 2)
    const [l, t] = toScreen(m, onPicture(cam, 0, 0), 600, 600)
    const [r, b] = toScreen(m, onPicture(cam, 192, 192), 600, 600)
    expect(l).toBeCloseTo(21, 0)
    expect(t).toBeCloseTo(21, 0)
    expect(r).toBeCloseTo(579, 0)
    expect(b).toBeCloseTo(579, 0)
  })
  it('ends above the table: right is right, away from the camera is up, both to the same scale', () => {
    const m = matrix(viewAt(all, LAST), 1)
    const o = toScreen(m, [0, 0, Z], 600, 600)
    const px = toScreen(m, [0.1, 0, Z], 600, 600)
    const py = toScreen(m, [0, 0.1, Z], 600, 600)
    expect(px[0] - o[0]).toBeGreaterThan(100)
    expect(o[1] - py[1]).toBeCloseTo(px[0] - o[0], 0)
  })
  it('every true and predicted position is inside the last view, on a square and on a wide figure', () => {
    for (const [w, h] of [[340, 340], [640, 560]]) {
      const m = matrix(viewAt(all, LAST), w / h)
      for (const { s, shot } of SHOTS)
        for (const xy of [...s.objects.map((o) => o.xy_mm), ...shot.found.filter((d) => d.object >= 0).map((d) => d.xy_mm)]) {
          const [x, y] = toScreen(m, [xy[0] / 1000, xy[1] / 1000, Z], w, h)
          expect(x).toBeGreaterThan(10)
          expect(x).toBeLessThan(w - 10)
          expect(y).toBeGreaterThan(10)
          expect(y).toBeLessThan(h - 10)
        }
    }
  })
})

describe('timing', () => {
  it('one rest and one move per step but the last; the first move starts within 1.2 s', () => {
    expect([HOLD_MS.length, MOVE_MS.length, WAVES.length]).toEqual([LAST, LAST, LAST])
    expect(HOLD_MS[0]).toBeLessThanOrEqual(1200)
    expect(positionAt(TOTAL_MS)).toBe(LAST)
  })
  it('msAt undoes positionAt', () => {
    for (let p = 0; p <= LAST; p += 0.13) expect(positionAt(msAt(p) + 1e-6)).toBeCloseTo(p, 3)
    STEPS.forEach((_, i) => expect(positionAt(msAt(i))).toBe(i))
  })
  it('never runs backwards', () => {
    let last = -1
    for (let ms = 0; ms <= TOTAL_MS; ms += 50) {
      expect(positionAt(ms)).toBeGreaterThanOrEqual(last)
      last = positionAt(ms)
    }
  })
})
