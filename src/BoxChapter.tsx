import { useState } from 'react'
import { BOX_DRIVE, COUNTS, OBJECTS, SKETCH_KINDS, SPLIT_M, TABLE_ROWS, boxRow, boxSizes, boxWidthPx, isRot, pct, rangeOf, shiftPx, shiftShare } from './content/box'
import type { BoxRow, ObjectId, SketchKind } from './content/box'
import { F_PX } from './content/fusion'
import { useLang } from './i18n'

const W = 640
const H = 190
const K = 2 // sketch units per image pixel
const BOX_H = 110
const Z_MIN = 5
const Z_MAX = 60
// 12 x 5 dots spread evenly over the box, edge to edge: positions as shares of its width and height.
const DOTS = Array.from({ length: 60 }, (_, i) => [((i % 12) + 0.5) / 12, (Math.floor(i / 12) + 0.5) / 5] as const)

const lost = (axis: BoxRow['axis'], size: number, i: number) => 100 - pct(boxRow(axis, size).kept[i])
const m = (axis: BoxRow['axis'], size: number) => boxRow(axis, size).depthErr[1].toFixed(2)
// The errors the note under the table quotes; its sentences print these same values.
const NOTE = { yaw: 2, pitch: 1, tx: 0.1 }
const N = {
  f: F_PX.toFixed(1),
  split: SPLIT_M,
  yaw: NOTE.yaw,
  pitch: NOTE.pitch,
  txCm: NOTE.tx * 100,
  farPlus: lost('yaw', NOTE.yaw, 1),
  farMinus: lost('yaw', -NOTE.yaw, 1),
  nearPlus: lost('yaw', NOTE.yaw, 0),
  nearMinus: lost('yaw', -NOTE.yaw, 0),
  txKept: Math.floor(Math.min(...[NOTE.tx, -NOTE.tx].flatMap((s) => boxRow('tx', s).kept)) * 100),
  depth0: m('none', 0),
  depthPlus: m('pitch', NOTE.pitch),
  depthMinus: m('pitch', -NOTE.pitch),
  objects: COUNTS.objects,
  frames: COUNTS.instances,
  min: COUNTS.minPoints,
  van: COUNTS.byType.Van,
  car: COUNTS.byType.Car,
  cyclist: COUNTS.byType.Cyclist,
  pedestrian: COUNTS.byType.Pedestrian,
}

const T = {
  en: {
    eyebrow: 'Camera and LiDAR together',
    title: 'What the box keeps',
    intro:
      'The simplest fusion: the camera finds an object and draws a box, and the LiDAR points that land inside the box give its distance. With a calibration error the points slide, and some leave the box. How many depends on how wide the box is in the image, so the same rotation error costs a far object more than a near one.',
    kind: 'Error in the calibration',
    kinds: { yaw: 'Yaw (turn left or right)', tx: 'Sideways offset' },
    object: 'Object',
    objects: { person: (w: number) => `Person, ${w} m wide`, car: (w: number) => `Car from behind, ${w} m wide` },
    size: 'Size of the error',
    sign: 'Direction',
    depth: 'Distance to the object',
    plot: (o: string, z: number, s: string) => `Sketch: the camera box of the object (${o}) at ${z} m and its LiDAR points after an error of ${s}. Points that left the box are hollow.`,
    legend:
      'Frame: the camera box, its width to scale (the height is not). Dots: the object’s LiDAR points after the error; hollow dots have left the box. The dots are spread evenly from edge to edge and real points are not, so this is a sketch of the geometry, not a prediction.',
    width: 'Box width in the image',
    shift: 'Shift of the points',
    share: 'Shift as a share of the box width',
    measured: (far: boolean, s: string) => `Measured: points kept, objects ${far ? `at ${N.split} m or more` : `under ${N.split} m`}, ${s}`,
    rule: {
      rot: `Rotation: the points shift by f × tan(angle), the same at every distance, and the box is f × width / distance wide (f = ${N.f} px). The share is distance × tan(angle) / width: the focal length drops out, the distance stays.`,
      trans: `Sideways offset: the points shift by f × offset / distance and the box is f × width / distance wide. The share is offset / width: the distance drops out too.`,
    },
    table: `Measured on ${N.objects} real objects: how much of an object stays in its box`,
    cols: ['Error', `Points kept, under ${N.split} m`, `Points kept, ${N.split} m or more`, `Depth off, under ${N.split} m`, `Depth off, ${N.split} m or more`],
    none: 'none',
    axes: { yaw: 'yaw', pitch: 'pitch', roll: 'roll', tx: 'x (sideways)', ty: 'y (up-down)', tz: 'z (forward)' },
    note: `A rotation error costs far objects more, in both directions: at ${N.yaw}° of yaw, ${N.farPlus} % and ${N.farMinus} % of a far object’s points leave its box, against ${N.nearPlus} % and ${N.nearMinus} % under ${N.split} m. A ${N.txCm} cm sideways offset keeps over ${N.txKept} % at both ranges: near and far lose about the same, as the rule says. The depth columns are what this fusion would report: the median distance of every LiDAR point inside the box, compared with the true median of the object’s own points. With the true calibration it is already ${N.depth0} m off for far objects, because a box also holds points of the background. At +${N.pitch}° of pitch it is ${N.depthPlus} m off: the points now inside the box lie on the road or behind the object. That depends on the direction: at −${N.pitch}° it is ${N.depthMinus} m.`,
    data: `Real data: KITTI raw drive ${BOX_DRIVE}, ${N.frames} object-frames of ${N.objects} labelled objects (${N.van} van, ${N.car} car, ${N.cyclist} cyclist, ${N.pedestrian} pedestrian), each with at least ${N.min} LiDAR points. Frames of the same object are not independent, so read this as ${N.objects} objects, not ${N.frames} samples. The camera box is the labelled 3D box projected with the true calibration, which is a perfect detector; a real detector’s boxes are not this exact. The two object widths in the sketch are examples, not measurements.`,
    source: 'camera-lidar-perception runs/box_fusion.json',
  },
  ja: {
    eyebrow: 'カメラと LiDAR を合わせる',
    title: 'ボックスに残る点',
    intro:
      '最も単純なフュージョンでは、カメラが物体を見つけてボックスを描き、その中に落ちた LiDAR の点から距離を求めます。キャリブレーションに誤差があると点がずれ、一部はボックスの外に出ます。どれだけ出るかは画像上のボックスの幅で決まるので、同じ回転の誤差でも遠い物体のほうが大きく影響を受けます。',
    kind: 'キャリブレーションの誤差',
    kinds: { yaw: 'ヨー (左右の向き)', tx: '横方向のずれ' },
    object: '物体',
    objects: { person: (w: number) => `人、幅 ${w} m`, car: (w: number) => `後ろから見た車、幅 ${w} m` },
    size: '誤差の大きさ',
    sign: '向き',
    depth: '物体までの距離',
    plot: (o: string, z: number, s: string) => `略図: ${z} m 先の物体 (${o}) のカメラのボックスと、誤差 ${s} を入れたあとの LiDAR の点。ボックスの外に出た点は白抜きです。`,
    legend:
      '枠: カメラのボックス。幅は縮尺どおりで、高さは違います。点: 誤差を入れたあとの物体の LiDAR 点。白抜きの点はボックスの外に出ています。ここでは点を端から端まで均等に並べていますが、実際の点はそうではありません。これは予測ではなく、幾何の略図です。',
    width: '画像上のボックスの幅',
    shift: '点のずれ',
    share: 'ボックスの幅に対するずれの割合',
    measured: (far: boolean, s: string) => `計測値: 残った点の割合、${far ? `${N.split} m 以上` : `${N.split} m 未満`}の物体、${s}`,
    rule: {
      rot: `回転: 点のずれは f × tan(角度) で、どの距離でも同じです。ボックスの幅は f × 物体の幅 / 距離です (f = ${N.f} px)。割合は 距離 × tan(角度) / 物体の幅 になり、焦点距離は消えて距離が残ります。`,
      trans: `横方向のずれ: 点のずれは f × オフセット / 距離、ボックスの幅は f × 物体の幅 / 距離です。割合は オフセット / 物体の幅 になり、距離も消えます。`,
    },
    table: `実際の物体 ${N.objects} 個での計測: 物体の点がボックスにどれだけ残るか`,
    cols: ['誤差', `残った点 (${N.split} m 未満)`, `残った点 (${N.split} m 以上)`, `距離の誤差 (${N.split} m 未満)`, `距離の誤差 (${N.split} m 以上)`],
    none: 'なし',
    axes: { yaw: 'ヨー', pitch: 'ピッチ', roll: 'ロール', tx: 'x (横)', ty: 'y (上下)', tz: 'z (前後)' },
    note: `回転の誤差は、どちらの向きでも遠い物体に大きく効きます。ヨー ${N.yaw}° では、遠い物体の点の ${N.farPlus} % と ${N.farMinus} % がボックスの外に出ます。${N.split} m 未満では ${N.nearPlus} % と ${N.nearMinus} % です。横に ${N.txCm} センチずれても、どちらの距離でも ${N.txKept} % より多く残ります。近くても遠くてもほぼ同じで、上の式のとおりです。距離の誤差の列は、このフュージョンが出す値です。ボックスの中に入ったすべての LiDAR 点の距離の中央値を、物体自身の点の中央値と比べます。正しいキャリブレーションでも、遠い物体ではすでに ${N.depth0} m ずれています。ボックスには背景の点も入るからです。ピッチが +${N.pitch}° ずれると ${N.depthPlus} m ずれます。ボックスに入った点が路面や物体の後ろのものになるためです。これは向きで変わり、−${N.pitch}° では ${N.depthMinus} m です。`,
    data: `実データ: KITTI raw のドライブ ${BOX_DRIVE}。ラベル付き物体 ${N.objects} 個の、のべ ${N.frames} 個の物体フレーム (バン ${N.van}、乗用車 ${N.car}、自転車 ${N.cyclist}、歩行者 ${N.pedestrian})。それぞれ LiDAR 点が ${N.min} 個以上あります。同じ物体のフレームは独立ではないので、${N.frames} サンプルではなく ${N.objects} 個の物体として読んでください。カメラのボックスは、ラベルの 3D ボックスを正しいキャリブレーションで投影したもの、つまり完全な検出器です。実際の検出器のボックスはここまで正確ではありません。略図の 2 つの物体の幅は例であり、計測値ではありません。`,
    source: 'camera-lidar-perception runs/box_fusion.json',
  },
}

const sizeText = (axis: BoxRow['axis'], size: number) => (isRot(axis) ? `${size > 0 ? '+' : '−'}${Math.abs(size)}°` : `${size > 0 ? '+' : '−'}${Math.abs(size) * 100} cm`)

export function BoxChapter() {
  const t = T[useLang()]
  const [kind, setKind] = useState<SketchKind>('yaw')
  const [obj, setObj] = useState<ObjectId>('car')
  const [si, setSi] = useState(1) // second of the three measured sizes: 1 degree, 10 cm
  const [sign, setSign] = useState(1)
  const [z, setZ] = useState(30)
  const size = boxSizes(kind)[si]
  const row = boxRow(kind, sign * size)
  const far = rangeOf(z)
  const w = boxWidthPx(OBJECTS[obj], z)
  const s = shiftPx(kind, size, z)
  const share = shiftShare(kind, size, OBJECTS[obj], z)
  const [bw, x0, y0] = [w * K, (W - w * K) / 2, (H - BOX_H) / 2]
  const text = sizeText(kind, sign * size)
  return (
    <>
      <section className="intro">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </section>
      <section className="panel" aria-label={t.title}>
        <div className="controls">
          <label htmlFor="bx-depth">
            {t.depth} <b className="num">{z} m</b>
            <input id="bx-depth" type="range" min={Z_MIN} max={Z_MAX} step={1} value={z} onChange={(e) => setZ(Number(e.target.value))} />
          </label>
          <div className="seg" role="group" aria-label={t.object}>
            {(Object.keys(OBJECTS) as ObjectId[]).map((o) => (
              <button key={o} id={`bx-obj-${o}`} type="button" aria-pressed={obj === o} onClick={() => setObj(o)}>
                {t.objects[o](OBJECTS[o])}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label={t.kind}>
            {SKETCH_KINDS.map((k) => (
              <button key={k} id={`bx-kind-${k}`} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
                {t.kinds[k]}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label={t.size}>
            {boxSizes(kind).map((v, i) => (
              <button key={v} id={`bx-size-${i}`} type="button" aria-pressed={si === i} onClick={() => setSi(i)}>
                {isRot(kind) ? `${v}°` : `${v * 100} cm`}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label={t.sign}>
            {[1, -1].map((v) => (
              <button key={v} id={`bx-sign-${v > 0 ? 'plus' : 'minus'}`} type="button" aria-pressed={sign === v} onClick={() => setSign(v)}>
                {v > 0 ? '+' : '−'}
              </button>
            ))}
          </div>
        </div>
        <div className="table-scroll">
          <svg className="fu-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.plot(t.objects[obj](OBJECTS[obj]), z, text)}>
            <rect className="bx-box" x={x0} y={y0} width={bw} height={BOX_H} />
            {DOTS.map(([fx, fy], i) => {
              const out = fx * w + sign * s < 0 || fx * w + sign * s > w
              const cx = Math.max(4, Math.min(W - 4, x0 + (fx * w + sign * s) * K))
              return <circle key={i} className={out ? 'bx-dot out' : 'bx-dot'} cx={cx} cy={y0 + fy * BOX_H} r={Math.max(1.5, Math.min(4, bw / 30))} />
            })}
          </svg>
        </div>
        <p className="muted">{t.legend}</p>
        <dl className="readout">
          <div>
            <dt>{t.width}</dt>
            <dd className="num">{w.toFixed(1)} px</dd>
          </div>
          <div>
            <dt>{t.shift}</dt>
            <dd className="num">{s.toFixed(1)} px</dd>
          </div>
          <div>
            <dt>{t.share}</dt>
            <dd className="num">{Math.round(share * 100)} %</dd>
          </div>
          <div>
            <dt>{t.measured(far === 1, text)}</dt>
            <dd className="num">{(row.kept[far] * 100).toFixed(1)} %</dd>
          </div>
        </dl>
        <p className="muted">{kind === 'tx' ? t.rule.trans : t.rule.rot}</p>
        <h2>{t.table}</h2>
        <div className="table-scroll">
          <table className="fu-table">
            <thead>
              <tr>
                {t.cols.map((c, i) => (
                  <th key={c} scope="col" className={i ? 'num' : undefined}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TABLE_ROWS.map(([a, v]) => boxRow(a, v)).map((r) => (
                <tr key={`${r.axis}${r.size}`} className={r.axis === kind && r.size === sign * size ? 'best' : undefined}>
                  <th scope="row">{r.axis === 'none' ? t.none : <>{t.axes[r.axis]} <span className="num">{sizeText(r.axis, r.size)}</span></>}</th>
                  <td className="num">{(r.kept[0] * 100).toFixed(1)} %</td>
                  <td className="num">{(r.kept[1] * 100).toFixed(1)} %</td>
                  <td className="num">{r.depthErr[0].toFixed(2)} m</td>
                  <td className="num">{r.depthErr[1].toFixed(2)} m</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{t.note}</p>
        <p className="muted">{t.data}</p>
        <p className="muted">
          <a href="https://github.com/AungKaung1928/camera-lidar-perception" lang="en">
            {t.source}
          </a>
        </p>
      </section>
    </>
  )
}
