import { useState } from 'react'
import { averagedFloor, metresPerPixel, topFacePixels } from './lib/camera'
import { Marks } from './components/Marks'
import { Steps } from './components/Steps'
import { DEFAULT, MEASURED_SILHOUETTE as SEEN, RESOLUTIONS } from './content/camera'
import { methods } from './content/detect'
import { useLang } from './i18n'

const CUBE = 0.06 // m, cube side in the mujoco-cube-pose-cnn scene (common.py CUBE_HALF = 0.03)
// Median position errors at the default setting: the calibrated OpenCV and soft-argmax CNN rows of the detect data.
const RESULTS = (['calib', 'softargmax'] as const).map((id) => methods.find((m) => m.id === id)!.median.toFixed(2))

const T = {
  en: {
    eyebrow: 'Camera model',
    title: 'How big is one pixel?',
    intro:
      'A camera looking straight down turns table millimetres into pixels at one fixed rate. That rate looks like an accuracy floor. It is not: an object covers many pixels, and a method that uses all of them can land well below one pixel.',
    dist: 'Lens to cube centre',
    fov: 'Vertical field of view',
    res: 'Image size',
    pixel: 'One pixel covers',
    count: 'The top face of the cube (6 cm) covers',
    floor: 'One pixel after averaging',
    px: 'pixels',
    results: (calib: string, cnn: string) =>
      `Measured at the default setting: OpenCV with one scalar fitted on training data ${calib}, a 27k-parameter CNN ${cnn} median position error.`,
    belowPixel: 'Both are below one pixel.',
    reset: 'Back to the measured setting',
    steps: [
      'Distance and lens fix how much table one pixel covers.',
      'The 6 cm cube covers many pixels at once.',
      'Averaging independent pixel errors divides them by √(pixels covered).',
      'At the measured setting both methods land below one pixel.',
    ],
    note: `After averaging = pixel size / √(pixels covered). It is a rule of thumb for independent pixel errors, not a hard limit; lighting, blur and the method add their own error. The camera sees the top face, 3 cm nearer the lens than the cube centre, so the face is counted at its own distance. On the ${SEEN.images.toLocaleString('en')} rendered validation images the cube covers ${SEEN.min} to ${SEEN.max} pixels (median ${SEEN.median}); the side faces show when the cube is off centre.`,
    source: 'mujoco-cube-pose-cnn docs/RESULTS.md (task definition, results), runs/silhouette_pixels.json and scene.xml camera `top`',
  },
  ja: {
    eyebrow: 'カメラモデル',
    title: '1 ピクセルはどれくらいの大きさか',
    intro:
      '真上から見下ろすカメラは、テーブル上のミリメートルを一定の割合でピクセルに変えます。この割合は精度の下限に見えますが、そうではありません。物体は多くのピクセルを覆うので、それらをすべて使う手法は 1 ピクセルよりずっと小さい誤差に届きます。',
    dist: 'レンズからキューブ中心まで',
    fov: '垂直画角',
    res: '画像サイズ',
    pixel: '1 ピクセルが覆う長さ',
    count: 'キューブの上面 (6 cm) が覆うピクセル',
    floor: '平均した後の 1 ピクセル',
    px: 'ピクセル',
    results: (calib: string, cnn: string) =>
      `既定の設定での計測値: 学習データでフィットしたスカラー 1 つを加えた OpenCV で ${calib}、27k パラメータの CNN で ${cnn} (位置誤差の中央値)。`,
    belowPixel: 'どちらも 1 ピクセル未満です。',
    reset: '計測した設定に戻す',
    steps: [
      '距離とレンズで、1 ピクセルが覆うテーブルの長さが決まります。',
      '6 cm のキューブは一度に多くのピクセルを覆います。',
      '独立したピクセル誤差を平均すると、誤差は √(覆うピクセル数) で割られます。',
      '計測した設定では、2 つの手法はどちらも 1 ピクセルより小さい誤差です。',
    ],
    note: `平均した後 = ピクセルの大きさ / √(覆うピクセル数)。独立したピクセル誤差に対する目安で、厳密な限界ではありません。照明、ぼけ、手法そのものの誤差は別に加わります。カメラに見えるのは上面で、キューブ中心より 3 cm レンズに近いので、上面はその距離で数えます。レンダリングした検証画像 ${SEEN.images.toLocaleString('en')} 枚では、キューブは ${SEEN.min}〜${SEEN.max} ピクセル (中央値 ${SEEN.median}) を覆います。中心から外れると側面も見えるためです。`,
    source: 'mujoco-cube-pose-cnn docs/RESULTS.md (タスク定義と結果)、runs/silhouette_pixels.json、scene.xml のカメラ `top`',
  },
}

export function CameraChapter() {
  const t = T[useLang()]
  const [d, setD] = useState(DEFAULT.d)
  const [fov, setFov] = useState(DEFAULT.fov)
  const [res, setRes] = useState(DEFAULT.res)
  const [step, setStep] = useState(0)
  const lit = (i: number) => step === i || undefined
  const m = metresPerPixel(d, fov, res)
  const n = topFacePixels(CUBE, d, fov, res)
  const floor = averagedFloor(m, n)
  const mm = (v: number) => `${(v * 1000).toFixed(2)} mm`
  const isDefault = d === DEFAULT.d && fov === DEFAULT.fov && res === DEFAULT.res
  return (
    <>
      <section className="intro">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </section>
      <section className="panel" aria-label={t.title}>
        <Steps texts={t.steps} i={step} setI={setStep} />
        <div className="controls">
          <label htmlFor="cam-d">
            {t.dist} <b className="num">{d.toFixed(2)} m</b>
            <input id="cam-d" type="range" min={0.2} max={1} step={0.01} value={d} onChange={(e) => setD(Number(e.target.value))} />
            <Marks min={0.2} max={1} values={[DEFAULT.d]} />
          </label>
          <label htmlFor="cam-fov">
            {t.fov} <b className="num">{fov}°</b>
            <input id="cam-fov" type="range" min={20} max={90} step={1} value={fov} onChange={(e) => setFov(Number(e.target.value))} />
            <Marks min={20} max={90} values={[DEFAULT.fov]} />
          </label>
          <div className="seg" role="group" aria-label={t.res}>
            {RESOLUTIONS.map((r) => (
              <button key={r} id={`cam-res-${r}`} type="button" aria-pressed={res === r} onClick={() => setRes(r)}>
                {r} px
              </button>
            ))}
          </div>
        </div>
        <dl className="readout">
          <div data-lit={lit(0)}>
            <dt>{t.pixel}</dt>
            <dd className="num">{mm(m)}</dd>
          </div>
          <div data-lit={lit(1)}>
            <dt>{t.count}</dt>
            <dd className="num">
              {Math.round(n)} {t.px}
            </dd>
          </div>
          <div data-lit={lit(2)}>
            <dt>{t.floor}</dt>
            <dd className="num">{mm(floor)}</dd>
          </div>
        </dl>
        <p data-lit={lit(3)}>
          {t.results(`${RESULTS[0]} mm`, `${RESULTS[1]} mm`)}{' '}
          {isDefault ? (
            t.belowPixel
          ) : (
            <button
              id="cam-reset"
              type="button"
              className="link"
              onClick={() => {
                setD(DEFAULT.d)
                setFov(DEFAULT.fov)
                setRes(DEFAULT.res)
              }}
            >
              {t.reset}
            </button>
          )}
        </p>
        <p className="muted">{t.note}</p>
        <p className="muted">
          <a href="https://github.com/AungKaung1928/mujoco-cube-pose-cnn" lang="en">
            {t.source}
          </a>
        </p>
      </section>
    </>
  )
}
