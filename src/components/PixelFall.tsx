import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { PIXEL_FALL_SOURCE, STEP_CHAPTER, STEP_TEXT, TABLE, facts } from '../content/pixelFall'
import type { Paint, SceneData, Walkthrough } from '../content/pixelFall'
import { useLang } from '../i18n'
import { flatDrawer, glDrawer } from '../lib/fallDraw'
import type { Drawer } from '../lib/fallDraw'
import { LAST, LAYOUTS, LAYOUT_OF, STEPS, TOWER, WAVES, layout, matrix, msAt, onPicture, onTable, positionAt, ramp, robotCamera, toScreen, viewAt, views } from '../lib/pixelFall'
import type { Eye, Layout, LayoutId, Rgb, V3 } from '../lib/pixelFall'
import { CHAPTER_IDS } from '../lib/route'
import './pixel-fall.css'

const TEXT = {
  en: {
    title: 'Pixel Fall', intro: 'Follow one picture through the network, down to millimetres on the table.',
    fig: 'Animation: the pixels of one picture become scores, boxes and positions on the table', loading: 'Loading the picture…',
    play: 'Play', pause: 'Pause', again: 'Play again', next: 'Next step', restart: 'Back to step 1', scrub: 'Position in the animation', step: (i: number) => `Step ${i} of ${STEPS.length}`,
    picture: 'Picture', pictureN: (i: number) => `Picture ${i}`, paint: 'Paint', plain: 'Plain', painted: 'Patterned',
    network: 'network', truth: 'true position', nothing: 'no match: nothing there, or wrong shape class', grid: 'grid: 50 mm', chapter: (n: number) => `Chapter ${n} explains this step`,
    still: '3D is missing or too slow in this browser, so the steps are still pictures.',
    all: `All ${TABLE.pictures.toLocaleString('en')} test pictures: ${TABLE.found.toLocaleString('en')} of ${TABLE.objects.toLocaleString('en')} objects found, median error ${TABLE.median.toFixed(2)} mm, ${TABLE.open.toFixed(2)} mm for objects in full view and ${TABLE.hidden.toFixed(2)} mm for objects at least 30 % hidden. With perfect boxes it is still ${TABLE.perfect.toFixed(2)} mm: the limit is the step from box to table, not the network.`,
    source: 'Data and method',
  },
  ja: {
    title: 'ピクセル・フォール', intro: '1 枚の画像がネットワークを通り、テーブル上の位置 (mm) になるまでを追います。',
    fig: 'アニメーション: 1 枚の画像の画素がスコア、ボックス、テーブル上の位置に変わる', loading: '画像を読み込み中…',
    play: '再生', pause: '一時停止', again: 'もう一度再生', next: '次のステップ', restart: 'ステップ 1 に戻る', scrub: 'アニメーションの位置', step: (i: number) => `ステップ ${i} / ${STEPS.length}`,
    picture: '画像', pictureN: (i: number) => `画像 ${i}`, paint: '塗装', plain: '無地', painted: '模様あり',
    network: 'ネットワーク', truth: '本当の位置', nothing: '一致なし（物体がない、または形の種類が違う）', grid: 'マス目: 50 mm', chapter: (n: number) => `このステップは第 ${n} 章で説明します`,
    still: 'このブラウザでは 3D が使えないか遅いため、各ステップを静止画で表示します。',
    all: `テスト画像 ${TABLE.pictures.toLocaleString('en')} 枚全体: 物体 ${TABLE.objects.toLocaleString('en')} 個中 ${TABLE.found.toLocaleString('en')} 個を検出、誤差の中央値は ${TABLE.median.toFixed(2)} mm、全体が見える物体で ${TABLE.open.toFixed(2)} mm、30 % 以上隠れた物体で ${TABLE.hidden.toFixed(2)} mm です。完全なボックスを使っても ${TABLE.perfect.toFixed(2)} mm なので、限界はネットワークではなく、ボックスからテーブルへの変換にあります。`,
    source: 'データと方法',
  },
}

const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
const hex = (c: string): Rgb => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as unknown as Rgb

async function pixels(url: string, size: number): Promise<Uint8ClampedArray> {
  const img = new Image()
  await new Promise((ok, no) => {
    img.onload = ok
    img.onerror = no
    img.src = url
  })
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  g.drawImage(img, 0, 0)
  return g.getImageData(0, 0, size, size).data
}

type Layouts = Record<LayoutId, Layout>

/** Decodes one shot and lays its tiles out for every step. Kept per picture and paint, so switching back is instant. */
function useLayouts(d: Walkthrough | null, cam: Eye | null, scene: number, paint: Paint) {
  const cache = useRef(new Map<string, Layouts>())
  const [ready, setReady] = useState<Layouts | null>(null)
  useEffect(() => {
    if (!d || !cam) return
    let live = true
    const key = `${scene}-${paint}`
    const load = async () => {
      let got = cache.current.get(key)
      if (!got) {
        const shot = d.scenes[scene][paint]
        const css = getComputedStyle(document.querySelector('.fall')!)
        const pal = { score: hex(css.getPropertyValue('--fall-score').trim()), peak: hex(css.getPropertyValue('--fall-net').trim()) }
        const s = { rgb: await pixels(shot.image, d.size), scores: bytes(shot.scores), peaks: shot.found.map((f) => [f.cell[0], f.cell[1]] as const) }
        got = Object.fromEntries(LAYOUTS.map((k) => [k, layout(k, cam, s, d.stride, d.plane_z_mm / 1000, pal)])) as Layouts
        cache.current.set(key, got)
      }
      if (live) setReady(got)
    }
    void load()
    return () => {
      live = false
    }
  }, [d, cam, scene, paint])
  return ready
}

export function PixelFall() {
  const lang = useLang()
  const T = TEXT[lang]
  const [d, setD] = useState<Walkthrough | null>(null)
  useEffect(() => {
    let live = true
    void import('../data/walkthrough.json').then((m) => live && setD(m.default as Walkthrough))
    return () => {
      live = false
    }
  }, [])
  const cam = useMemo(() => (d ? robotCamera(d.camera, d.size) : null), [d])
  const [scene, setScene] = useState(0)
  const [paint, setPaint] = useState<Paint>('plain')
  const layouts = useLayouts(d, cam, scene, paint)

  // Playhead: 0 = first step, LAST = last. Reduced motion opens on the answer and jumps between steps.
  const [still] = useState(reduced)
  const [pos, setPos] = useState(still ? LAST : 0)
  const [playing, setPlaying] = useState(!still)
  const [glide, setGlide] = useState<number | null>(null)
  const now = useRef(pos) // the playhead between renders; only put() writes it, so a late render cannot pull it back
  const put = useCallback((p: number) => {
    now.current = p
    setPos(p)
  }, [])
  const [flat, setFlat] = useState(false)
  const slow = useRef(0)
  const ready = !!layouts
  useEffect(() => {
    if (!ready || (!playing && glide === null)) return
    let last = performance.now()
    let ms = msAt(now.current)
    let id = 0
    const frame = (t: number) => {
      // Six slow frames in a row = 3D without a graphics chip: still pictures from here on.
      slow.current = t - last > 250 ? slow.current + 1 : 0
      if (slow.current >= 6) setFlat(true)
      const dt = Math.max(0, Math.min(100, t - last)) // a tab that was asleep continues where it stopped
      last = t
      let p: number
      if (glide !== null) {
        const left = glide - now.current
        const move = (dt / 1100) * Math.max(1, Math.abs(left)) // one step takes about a second, far steps go by faster
        p = Math.abs(left) <= move ? glide : now.current + Math.sign(left) * move
        if (p === glide) setGlide((g) => (g === glide ? null : g))
      } else {
        ms += dt
        p = positionAt(ms)
        if (p >= LAST) setPlaying(false)
      }
      put(p)
      if (p !== (glide ?? LAST)) id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [ready, playing, glide, put])

  const go = useCallback((to: number) => {
    setPlaying(false)
    if (still) put(to)
    else setGlide(to)
  }, [still, put])
  const seek = (p: number) => {
    setPlaying(false)
    setGlide(null)
    put(still ? Math.round(p) : p)
  }
  const toggle = () => {
    setGlide(null)
    if (still) return put(pos >= LAST ? 0 : Math.floor(pos) + 1)
    if (!playing && pos >= LAST) put(0)
    setPlaying(!playing)
  }
  const at = Math.round(glide ?? pos)
  const onKey = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return // Alt + left is the browser's Back
    const from = glide ?? pos // while moving, count from the step it is moving to, so quick presses add up
    const [next, back] = [Math.min(LAST, Math.floor(from + 1e-6) + 1), Math.max(0, Math.ceil(from - 1e-6) - 1)]
    const to = { ArrowRight: next, ArrowUp: next, ArrowLeft: back, ArrowDown: back, Home: 0, End: LAST }[e.key]
    if (to === undefined) return
    e.preventDefault()
    go(to)
  }

  const s = d?.scenes[scene]
  const f = d && s ? facts(d, s, paint) : null
  const step = STEPS[at]
  const words = STEP_TEXT[lang][step]
  const chapter = STEP_CHAPTER(step, paint)
  return (
    <section className="fall" id="pixel-fall" aria-labelledby="fall-title">
      <div className="fall-head">
        <h1 id="fall-title">{T.title}</h1>
        <p>{T.intro}</p>
      </div>
      <div className="fall-room" role="group" aria-label={T.fig}>
        <div className="fall-stage" data-step={step} data-pos={pos.toFixed(2)}>
          {d && cam && s && layouts ? <Stage d={d} s={s} paint={paint} cam={cam} layouts={layouts} pos={pos} still={still} flat={flat} setFlat={setFlat} /> : <p className="fall-loading">{T.loading}</p>}
        </div>
        <div className="fall-text">
          <p className="fall-count">{T.step(at + 1)}</p>
          <h2>{words.name}</h2>
          {f && (
            <>
              <p className="fall-value"><b className="num">{words.value(f)}</b> <span>{words.unit}</span></p>
              <p className="fall-say">{words.text(f, paint)}</p>
              {step === 'check' && (
                <ul className="fall-key">
                  <li className="net">{T.network}</li>
                  <li className="true">{T.truth}</li>
                  {f.peaks > f.right && <li className="none">{T.nothing}</li>}
                  <li className="grid">{T.grid}</li>
                </ul>
              )}
              {chapter && <a className="fall-more" href={`#/${chapter}`}>{T.chapter(CHAPTER_IDS.indexOf(chapter) + 1)}</a>}
            </>
          )}
        </div>
        <div className="fall-bar">
          <button id="fall-play" type="button" className="fall-play" onClick={toggle}>{still ? (pos >= LAST ? T.restart : T.next) : playing ? T.pause : pos >= LAST ? T.again : T.play}</button>
          <input id="fall-scrub" type="range" min={0} max={LAST} step={0.01} value={pos} aria-label={T.scrub} aria-valuetext={`${T.step(at + 1)}: ${words.name}`}
            onKeyDown={onKey} onChange={(e) => seek(Number(e.target.value))} />
          <ol className="fall-steps">
            {STEPS.map((id, i) => (
              <li key={id}>
                <button id={`fall-${id}`} type="button" aria-current={i === at ? 'step' : undefined} aria-label={`${i + 1} ${STEP_TEXT[lang][id].name}`} onClick={() => go(i)}>
                  <span className="num">{i + 1}</span> <span className="wide">{STEP_TEXT[lang][id].name}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="fall-pick">
          <div role="group" aria-label={T.picture} className="fall-sheet">
            <span className="fall-label">{T.picture}</span>
            {d?.scenes.map((x, i) => (
              <button key={x.val_index} id={`fall-scene-${i + 1}`} type="button" aria-label={T.pictureN(i + 1)} aria-pressed={i === scene} onClick={() => setScene(i)}>
                <img src={x[paint].image} alt="" width={56} height={56} />
              </button>
            ))}
          </div>
          <div role="group" aria-label={T.paint} className="fall-paint">
            <span className="fall-label">{T.paint}</span>
            <span className="seg">
              {(['plain', 'painted'] as const).map((p) => (
                <button key={p} id={`fall-${p}`} type="button" aria-pressed={p === paint} onClick={() => setPaint(p)}>{T[p]}</button>
              ))}
            </span>
          </div>
        </div>
      </div>
      {flat && <p className="fall-note">{T.still}</p>}
      <p className="fall-note">
        {T.all} <a href={`https://github.com/${PIXEL_FALL_SOURCE.repo}/blob/${PIXEL_FALL_SOURCE.commit}/${PIXEL_FALL_SOURCE.path}#from-box-to-table-position-measured-2026-12-23`}>{T.source}</a>
      </p>
    </section>
  )
}

interface StageProps {
  d: Walkthrough
  s: SceneData
  paint: Paint
  cam: Eye
  layouts: Layouts
  pos: number
  still: boolean
  flat: boolean
  setFlat: (v: boolean) => void
}

const SWAP_MS = 700

function Stage({ d, s, paint, cam, layouts, pos, still, flat, setFlat }: StageProps) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawer = useRef<Drawer | null>(null)
  const [size, setSize] = useState<[number, number]>([0, 0])
  useEffect(() => {
    const el = box.current!
    const read = () => setSize([el.clientWidth, el.clientHeight])
    read()
    const o = new ResizeObserver(read)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  useEffect(() => {
    const el = canvas.current!
    const made = flat ? flatDrawer(el, cam) : glDrawer(el, cam)
    if (!made && !flat) return setFlat(true)
    drawer.current = made
    const lost = () => setFlat(true)
    el.addEventListener('webglcontextlost', lost)
    return () => {
      el.removeEventListener('webglcontextlost', lost)
      made?.dispose()
      drawer.current = null
    }
  }, [cam, flat, setFlat])

  // A new picture or paint: the tiles move from the old shot to the new one at the same step.
  const shown = useRef(layouts)
  const [swap, setSwap] = useState<{ from: Layouts; k: number } | null>(null)
  useEffect(() => {
    const from = shown.current
    shown.current = layouts
    if (from === layouts || still) return
    const t0 = performance.now()
    let id = 0
    const frame = (t: number) => {
      const k = (t - t0) / SWAP_MS
      setSwap(k < 1 ? { from, k: Math.max(0, k) } : null)
      if (k < 1) id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(id)
      setSwap(null)
    }
  }, [layouts, still])

  const [w, h] = size
  const all = useMemo(() => views(cam), [cam])
  const drawAt = flat ? Math.round(pos) : pos
  const m = useMemo(() => matrix(viewAt(all, drawAt), w && h ? w / h : 1), [all, drawAt, w, h])
  useEffect(() => {
    if (!w || !h || !drawer.current) return
    const el = canvas.current!
    const r = Math.min(2, window.devicePixelRatio || 1)
    const [cw, ch] = [Math.round(w * r), Math.round(h * r)]
    if (el.width !== cw || el.height !== ch) [el.width, el.height] = [cw, ch]
    const i = Math.min(LAST - 1, Math.floor(drawAt))
    const near = layouts[LAYOUT_OF[STEPS[Math.round(drawAt)]]]
    if (swap) drawer.current.draw({ a: swap.from[LAYOUT_OF[STEPS[Math.round(drawAt)]]], b: near, k: swap.k, wave: [0, 0, 0], spread: 0, m })
    else drawer.current.draw({ a: layouts[LAYOUT_OF[STEPS[i]]], b: layouts[LAYOUT_OF[STEPS[i + 1]]], k: drawAt - i, wave: WAVES[i], spread: 0.55, m })
  }, [layouts, swap, drawAt, m, w, h, flat])

  return (
    <div className="fall-view" ref={box}>
      <canvas key={flat ? '2d' : 'gl'} ref={canvas} data-flat={flat || undefined} />
      {w > 0 && <Marks d={d} s={s} paint={paint} cam={cam} pos={drawAt} m={m} w={w} h={h} />}
    </div>
  )
}

/** Lines and dots over the tiles: the cut, the boxes, the rays, and the landing points against the true positions. */
function Marks({ d, s, paint, cam, pos, m, w, h }: { d: Walkthrough; s: SceneData; paint: Paint; cam: Eye; pos: number; m: Float32Array; w: number; h: number }) {
  const z = d.plane_z_mm / 1000
  const at = (p: V3) => toScreen(m, p, w, h)
  const path = (ps: V3[]) => ps.map((p) => at(p).slice(0, 2).map((v) => v.toFixed(1)).join()).join(' ')
  const n = cam.size
  const found = s[paint].found
  const cut = ramp(pos, 2.05, 2.45) * (1 - ramp(pos, 3.05, 3.4))
  const boxes = ramp(pos, 3.55, 4) * (1 - ramp(pos, 5.05, 5.4))
  const table = ramp(pos, 4.35, 5)
  const lens = table * (1 - ramp(pos, 6.05, 6.6))
  const reach = 0.12 + 0.88 * ramp(pos, 4.75, 5) // the rays leave the picture as the pixels are about to follow
  const land = ramp(pos, 5.7, 6)
  const truth = ramp(pos, 6.55, 7)
  const worst = found.reduce((a, b) => ((b.error_mm ?? -1) > (a.error_mm ?? -1) ? b : a))
  const lift = d.threshold * TOWER
  const lines = [-0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15]
  const corners = [[0, 0], [n, 0], [n, n], [0, n]] as const
  return (
    <svg className="fall-marks" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {table > 0 && (
        <g className="grid" opacity={table}>
          {lines.map((v) => (
            <g key={v}>
              <polyline points={path([[v, -0.15, z], [v, 0.15, z]])} />
              <polyline points={path([[-0.15, v, z], [0.15, v, z]])} />
            </g>
          ))}
        </g>
      )}
      {cut > 0 && <polygon className="cut" opacity={cut} points={path(corners.map(([u, v]) => onPicture(cam, u, v, lift)))} />}
      {lens > 0 && (
        <g className="lens" opacity={lens}>
          {corners.map(([u, v]) => <polyline key={`${u}-${v}`} points={path([cam.pos, onPicture(cam, u, v)])} />)}
          <polygon points={path(corners.map(([u, v]) => onPicture(cam, u, v)))} />
          <circle cx={at(cam.pos)[0]} cy={at(cam.pos)[1]} r={5} />
        </g>
      )}
      {boxes > 0 && found.map((f, i) => {
        const c = [(f.cell[0] + 0.5) * d.stride, (f.cell[1] + 0.5) * d.stride]
        const e = f.box.map((v, k) => c[k % 2] + (v - c[k % 2]) * boxes)
        return <polygon key={i} className={f.object < 0 ? 'box none' : 'box'} opacity={Math.min(1, boxes * 2)} points={path([[e[0], e[1]], [e[2], e[1]], [e[2], e[3]], [e[0], e[3]]].map(([u, v]) => onPicture(cam, u, v)))} />
      })}
      {lens > 0 && found.map((f, i) => {
        const [u, v] = [(f.box[0] + f.box[2]) / 2, (f.box[1] + f.box[3]) / 2]
        const end = onTable(cam, u, v, z)
        const tip: V3 = [0, 1, 2].map((k) => cam.pos[k] + (end[k] - cam.pos[k]) * reach) as unknown as V3
        return <polyline key={i} className="ray" opacity={lens} points={path([cam.pos, tip])} />
      })}
      {land > 0 && found.map((f, i) => {
        const p = at([f.xy_mm[0] / 1000, f.xy_mm[1] / 1000, z])
        if (f.object < 0) return <path key={i} className="miss" opacity={land} d={`M${p[0] - 5} ${p[1] - 5}l10 10m0 -10l-10 10`} />
        const o = s.objects[f.object]
        const q = at([o.xy_mm[0] / 1000, o.xy_mm[1] / 1000, z])
        return (
          <g key={i}>
            <line className="gap" opacity={truth} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} />
            <circle className="hit" opacity={land} cx={p[0]} cy={p[1]} r={4.5} />
          </g>
        )
      })}
      {truth > 0 && s.objects.map((o, i) => {
        const q = at([o.xy_mm[0] / 1000, o.xy_mm[1] / 1000, z])
        return <circle key={i} className="truth" opacity={truth} cx={q[0]} cy={q[1]} r={8} />
      })}
      {truth > 0 && worst.error_mm !== null && (() => {
        const p = at([worst.xy_mm[0] / 1000, worst.xy_mm[1] / 1000, z])
        const right = p[0] < w - 110
        return <text className="worst" opacity={truth} x={p[0] + (right ? 14 : -14)} y={p[1] - 8} textAnchor={right ? 'start' : 'end'}>{worst.error_mm.toFixed(1)} mm</text>
      })()}
    </svg>
  )
}
