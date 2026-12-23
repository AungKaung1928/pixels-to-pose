import { FLOATS, clamp01, toScreen } from './pixelFall'
import type { Eye, Layout, V3 } from './pixelFall'

// Draws the tiles of the Pixel Fall figure: 36,864 small boxes between two layouts. WebGL 2 without a library;
// without WebGL 2 a 2D canvas draws the layout at rest.

export interface Frame {
  a: Layout
  b: Layout
  k: number // 0 = a, 1 = b
  wave: V3 // start delay = wave.x * u + wave.y * v + wave.z
  spread: number // share of the move the delays take up
  m: Float32Array
}
export interface Drawer {
  draw: (f: Frame) => void
  dispose: () => void
}

const VERT = `#version 300 es
layout(location=0) in vec3 corner;      // x, y in -1..1, z in 0..1
layout(location=1) in float shade;
layout(location=2) in vec3 posA; layout(location=3) in vec3 sizeA; layout(location=4) in vec3 colA;
layout(location=5) in vec3 posB; layout(location=6) in vec3 sizeB; layout(location=7) in vec3 colB;
uniform mat4 m; uniform mat3 axesA, axesB; uniform vec3 wave; uniform float k, spread, n;
out vec3 col;
void main() {
  vec2 uv = vec2(mod(float(gl_InstanceID), n), floor(float(gl_InstanceID) / n)) / n;
  float late = clamp(wave.x * uv.x + wave.y * uv.y + wave.z, 0.0, 1.0) * spread;
  float t = clamp((k - late) / (1.0 - spread), 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  vec3 size = mix(sizeA, sizeB, t);
  vec3 local = corner * size;
  vec3 p = mix(posA, posB, t) + mix(axesA * local, axesB * local, t);
  col = mix(colA, colB, t) * shade;
  gl_Position = m * vec4(p, 1.0);
}`
const FRAG = `#version 300 es
precision mediump float; in vec3 col; out vec4 o; void main() { o = vec4(col, 1.0); }`

// Top face, then the three sides a viewer can see (near side and both flanks). Two triangles each.
const quad = (a: number[], b: number[], c: number[], d: number[], shade: number) => [a, b, c, a, c, d].flatMap((p) => [...p, shade])
const TOP = quad([-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], 1)
const SIDES = [
  ...quad([-1, -1, 0], [1, -1, 0], [1, -1, 1], [-1, -1, 1], 0.62),
  ...quad([1, -1, 0], [1, 1, 0], [1, 1, 1], [1, -1, 1], 0.44),
  ...quad([-1, 1, 0], [-1, -1, 0], [-1, -1, 1], [-1, 1, 1], 0.8),
]
const axes = (c: Eye, onTable: boolean) => (onTable ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : [...c.right, ...c.up, ...c.back])

export function glDrawer(canvas: HTMLCanvasElement, cam: Eye): Drawer | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!gl) return null
  const prog = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)
    if (!s) return null
    gl.shaderSource(s, src)
    gl.compileShader(s)
    gl.attachShader(prog, s)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  const at = (name: string) => gl.getUniformLocation(prog, name)
  const u = { m: at('m'), axesA: at('axesA'), axesB: at('axesB'), wave: at('wave'), k: at('k'), spread: at('spread'), n: at('n') }
  gl.enable(gl.DEPTH_TEST)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...TOP, ...SIDES]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12)
  for (let loc = 2; loc < 8; loc++) {
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribDivisor(loc, 1)
  }
  const buffers = new Map<Layout, WebGLBuffer>()
  const bind = (l: Layout, first: number) => {
    let b = buffers.get(l)
    if (b) gl.bindBuffer(gl.ARRAY_BUFFER, b)
    else {
      b = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.bufferData(gl.ARRAY_BUFFER, l.tiles, gl.STATIC_DRAW)
      buffers.set(l, b)
    }
    for (let i = 0; i < 3; i++) gl.vertexAttribPointer(first + i, 3, gl.FLOAT, false, FLOATS * 4, i * 12)
  }
  return {
    draw({ a, b, k, wave, spread, m }) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      bind(a, 2)
      bind(b, 5)
      gl.uniformMatrix4fv(u.m, false, m)
      gl.uniformMatrix3fv(u.axesA, false, axes(cam, a.onTable))
      gl.uniformMatrix3fv(u.axesB, false, axes(cam, b.onTable))
      gl.uniform3f(u.wave, ...wave)
      gl.uniform1f(u.k, k)
      gl.uniform1f(u.spread, spread)
      gl.uniform1f(u.n, cam.size)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, a.towers || b.towers ? 24 : 6, a.tiles.length / FLOATS)
    },
    dispose() {
      for (const b of buffers.values()) gl.deleteBuffer(b)
      gl.deleteProgram(prog)
    },
  }
}

/** Still pictures only: the nearer of the two layouts, far tiles first, each tower as a stroke from its foot to its top. */
export function flatDrawer(canvas: HTMLCanvasElement, cam: Eye): Drawer | null {
  const g = canvas.getContext('2d')
  if (!g) return null
  return {
    draw({ a, b, k, m }) {
      const l = k < 0.5 ? a : b
      const [w, h] = [canvas.width, canvas.height]
      const ax = axes(cam, l.onTable)
      const t = l.tiles
      const order = Array.from({ length: t.length / FLOATS }, (_, i) => {
        const o = i * FLOATS
        return { o, c: toScreen(m, [t[o], t[o + 1], t[o + 2]], w, h) }
      }).sort((p, q) => q.c[2] - p.c[2])
      g.clearRect(0, 0, w, h)
      for (const { o, c } of order) {
        const corner = (x: number, y: number, z: number) =>
          toScreen(m, [0, 1, 2].map((i) => t[o + i] + ax[i] * x * t[o + 3] + ax[3 + i] * y * t[o + 4] + ax[6 + i] * z * t[o + 5]) as unknown as V3, w, h)
        const top = [corner(-1, -1, 1), corner(1, -1, 1), corner(1, 1, 1), corner(-1, 1, 1)]
        const rgb = [6, 7, 8].map((i) => Math.round(clamp01(t[o + i]) * 255))
        if (t[o + 5] > 0.001) {
          g.strokeStyle = `rgb(${rgb.map((v) => Math.round(v * 0.62)).join()})`
          g.lineWidth = Math.abs(top[1][0] - top[0][0]) + 1
          g.beginPath()
          g.moveTo(c[0], c[1])
          const tip = corner(0, 0, 1)
          g.lineTo(tip[0], tip[1])
          g.stroke()
        }
        g.fillStyle = `rgb(${rgb.join()})`
        g.beginPath()
        top.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))
        g.fill()
      }
    },
    dispose() {},
  }
}
