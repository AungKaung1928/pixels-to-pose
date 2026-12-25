import { useState } from 'react'
import { BINS, DRIVE, FAR, FLIPPED, FRAMES, F_PX, HEADLINE, KINDS, NEAR, OTHER_DRIVES, PLOT_MAX_M, binOf, flipped, headline, isRotation, otherSeen, predicted, rowOf, third, sizesOf } from './content/fusion'
import type { Axis, Kind } from './content/fusion'
import { FusionWhy } from './FusionWhy'
import { useLang } from './i18n'

const W = 640
const H = 220
const M = { l: 44, r: 12, t: 12, b: 30 }
const Z_MIN = 3

const px = (v: number) => v.toFixed(1)
const far = (axis: Axis, sign: number) => rowOf(axis, sign * (isRotation(axis) ? HEADLINE.rot : HEADLINE.trans))
const N = {
  pitchFar: px(far('pitch', 1).shift[FAR]),
  yawFar: px(far('yaw', 1).shift[FAR]),
  yawNear: px(far('yaw', 1).shift[NEAR]),
  txNear: px(far('tx', 1).shift[NEAR]),
  txFar: px(far('tx', 1).shift[FAR]),
  yawPlus: far('yaw', 1).worsePct,
  yawMinus: far('yaw', -1).worsePct,
  pitchPlus: far('pitch', 1).worsePct,
  pitchMinus: far('pitch', -1).worsePct,
  f: F_PX.toFixed(1),
  drives: OTHER_DRIVES,
  oYawPlus: otherSeen('yaw +1'),
  oYawMinus: otherSeen('yaw -1'),
  oPitchPlus: otherSeen('pitch +1'),
  oPitchMinus: otherSeen('pitch -1'),
  flipDrive: FLIPPED.split('_')[4],
  flipPlus: flipped.plus,
  flipMinus: flipped.minus,
  win: third.frames,
  rollWas: third.rollSeen[0],
  rollNow: third.rollSeen[1],
  fresh: third.fresh.length,
}

const T = {
  en: {
    eyebrow: 'Camera and LiDAR together',
    title: 'One degree off',
    intro:
      'A LiDAR point gets its pixel through one fixed transform between the two sensors: the extrinsic calibration. If that transform is wrong by a small angle or a few centimetres, every point lands on the wrong pixel. A rotation error moves a point by almost the same number of pixels at every depth. A translation error fades with distance.',
    kind: 'Error in the calibration',
    kinds: { pitch: 'Pitch (tilt up or down)', yaw: 'Yaw (turn left or right)', tx: 'Sideways offset' },
    size: 'Size of the error',
    sign: 'Direction',
    depth: 'Depth of the point',
    plot: (k: string, s: string) => `Pixel shift against depth for ${k}, ${s}. Line: the formula for a point on the optical axis. Bars: the mean shift measured in each depth range.`,
    legend: 'Teal line: formula for a point on the optical axis. Dark bars: mean shift measured in each depth range. Dashed line: the depth you picked.',
    xAxis: 'depth (m)',
    yAxis: 'shift (px)',
    formula: 'Formula at this depth',
    measured: (lo: number, hi: number) => `Measured, points ${lo} to ${hi} m`,
    measuredOpen: (lo: number) => `Measured, points beyond ${lo} m`,
    worse: 'Edge check: frames that get worse',
    rule: {
      rot: `Rotation: shift = f × tan(angle), with f = ${N.f} px the focal length. Depth does not appear.`,
      trans: `Translation: shift = f × offset / depth, with f = ${N.f} px. Twice as far, half the shift.`,
    },
    table: `Measured: one error at a time, ${HEADLINE.rot}° or ${HEADLINE.trans * 100} cm, both directions`,
    cols: ['Error', 'Shift, under 10 m', 'Shift, 20 to 40 m', 'Edge score change', 'Frames worse'],
    axes: { yaw: 'yaw', pitch: 'pitch', roll: 'roll', tx: 'x (sideways)', ty: 'y (up-down)', tz: 'z (forward)' },
    note: `One degree of pitch moves far points ${N.pitchFar} px, the formula's value; near points sit off the optical axis and move a little more. One degree of yaw moves them ${N.yawFar} px (near points ${N.yawNear} px), more than the formula: the image is wide, and a point far from its centre moves further. Ten centimetres sideways moves near points ${N.txNear} px and far points ${N.txFar} px, so a far pedestrian hardly feels a translation error and fully feels a rotation error. The edge check needs no labels: it asks whether jumps in LiDAR depth land on edges in the image, and counts the frames where an injected error makes that worse. It sees one degree of yaw in ${N.yawPlus} % and ${N.yawMinus} % of frames. For pitch it depends on the direction: ${N.pitchPlus} % one way, ${N.pitchMinus} % the other, which is no better than a coin toss, so that error goes unnoticed.`,
    limit: `Limit: all of the above is one drive. On ${N.drives} other moving drives the same check is weaker: it sees one degree of yaw in ${N.oYawPlus} % and ${N.oYawMinus} % of frames and one degree of pitch in ${N.oPitchPlus} % and ${N.oPitchMinus} %, and on drive ${N.flipDrive} the blind direction is the opposite one (${N.flipPlus} % against ${N.flipMinus} %). Three changes to the edge score were tried, each with its pass rule written before the other drives were scored. The first two were chosen on this drive; the third reuses the second and adds a window whose length was fixed without data. All three failed that rule. With the first two the missed pitch direction was seen more often and the other one less often. The third, one decision from ${N.win} frames in a row, kept both pitch directions but saw one degree of roll in one direction in ${N.rollNow} % instead of ${N.rollWas} %; it passed on ${N.fresh === 1 ? 'one' : N.fresh} fresh drive, and the rule needed both. The check is unchanged.`,
    data: `Real data: KITTI raw drive ${DRIVE}, ${FRAMES} frames, Velodyne points projected into the rectified colour camera. Roll and forward offset are in the table but have no single on-axis formula.`,
    source: 'camera-lidar-perception runs/calib_sensitivity.json, pitch_decide.json, pitch_decide_local.json, pitch_decide_window.json',
  },
  ja: {
    eyebrow: 'カメラと LiDAR を合わせる',
    title: '1 度のずれ',
    intro:
      'LiDAR の点は、2 つのセンサーの間の固定された変換 (外部パラメータのキャリブレーション) を通って画素に対応づけられます。この変換が小さな角度や数センチだけ間違っていると、すべての点が間違った画素に落ちます。回転の誤差は、どの距離の点もほぼ同じ画素数だけ動かします。並進の誤差は、遠くなるほど小さくなります。',
    kind: 'キャリブレーションの誤差',
    kinds: { pitch: 'ピッチ (上下の傾き)', yaw: 'ヨー (左右の向き)', tx: '横方向のずれ' },
    size: '誤差の大きさ',
    sign: '向き',
    depth: '点までの距離',
    plot: (k: string, s: string) => `${k}、${s} のときの、距離に対する画素のずれ。線: 光軸上の点に対する式。棒: 各距離範囲で計測した平均のずれ。`,
    legend: '青緑の線: 光軸上の点に対する式。黒い棒: 各距離範囲で計測した平均のずれ。破線: 選んだ距離。',
    xAxis: '距離 (m)',
    yAxis: 'ずれ (px)',
    formula: 'この距離での式の値',
    measured: (lo: number, hi: number) => `計測値、${lo}〜${hi} m の点`,
    measuredOpen: (lo: number) => `計測値、${lo} m より遠い点`,
    worse: 'エッジ検査: 悪化したフレーム',
    rule: {
      rot: `回転: ずれ = f × tan(角度)。f = ${N.f} px は焦点距離です。距離は式に現れません。`,
      trans: `並進: ずれ = f × オフセット / 距離。f = ${N.f} px。距離が 2 倍になると、ずれは半分になります。`,
    },
    table: `計測: 誤差を 1 つずつ、${HEADLINE.rot}° または ${HEADLINE.trans * 100} cm、両方向`,
    cols: ['誤差', 'ずれ (10 m 未満)', 'ずれ (20〜40 m)', 'エッジスコアの変化', '悪化したフレーム'],
    axes: { yaw: 'ヨー', pitch: 'ピッチ', roll: 'ロール', tx: 'x (横)', ty: 'y (上下)', tz: 'z (前後)' },
    note: `ピッチ 1 度で遠い点は ${N.pitchFar} px 動き、式の値と一致します。近い点は光軸から外れているので、少し多く動きます。ヨー 1 度では遠い点が ${N.yawFar} px (近い点は ${N.yawNear} px) 動き、式の値より大きくなります。画像は横に広く、中心から離れた点ほど大きく動くためです。横に 10 センチずれると、近い点は ${N.txNear} px、遠い点は ${N.txFar} px 動きます。遠くの歩行者は並進の誤差をほとんど受けず、回転の誤差はそのまま受けます。エッジ検査にラベルは要りません。LiDAR の距離の段差が画像のエッジに重なるかを調べ、誤差を入れたときに悪化したフレームを数えます。ヨー 1 度は ${N.yawPlus} % と ${N.yawMinus} % のフレームで検出できます。ピッチは向きで変わり、一方は ${N.pitchPlus} %、逆は ${N.pitchMinus} % です。これはコイン投げと変わらないので、その誤差は見逃されます。`,
    limit: `限界: ここまでの結果はすべて 1 本のドライブのものです。別の走行ドライブ ${N.drives} 本では同じ検査は弱くなります。ヨー 1 度を検出できるのは ${N.oYawPlus} % と ${N.oYawMinus} % のフレーム、ピッチ 1 度は ${N.oPitchPlus} % と ${N.oPitchMinus} % で、ドライブ ${N.flipDrive} では見逃す向きが逆になります (${N.flipPlus} % 対 ${N.flipMinus} %)。エッジスコアの変更を 3 つ試しました。どれも、合格ルールは他のドライブを評価する前に書きました。最初の 2 つはこのドライブで選びました。3 つ目は 2 つ目にフレームの窓を加えたもので、窓の長さはデータを使わずに決めました。3 つとも不合格でした。最初の 2 つでは、見逃していた向きのピッチは検出が増えましたが、逆向きは減りました。3 つ目は連続する ${N.win} フレームから 1 回判定する方法で、ピッチは両方向とも保ちましたが、一方の向きのロール 1 度の検出が ${N.rollWas} % から ${N.rollNow} % に下がりました。新しいドライブ ${N.fresh} 本では合格しましたが、ルールは両方を求めていました。検査は変えていません。`,
    data: `実データ: KITTI raw のドライブ ${DRIVE}、${FRAMES} フレーム、Velodyne の点を平行化済みカラーカメラに投影。ロールと前後のずれは表にありますが、光軸上の単一の式はありません。`,
    source: 'camera-lidar-perception runs/calib_sensitivity.json、pitch_decide.json、pitch_decide_local.json、pitch_decide_window.json',
  },
}

const sizeText = (kind: Axis, size: number) => (isRotation(kind) ? `${size > 0 ? '+' : '−'}${Math.abs(size)}°` : `${size > 0 ? '+' : '−'}${Math.abs(size) * 100} cm`)

export function FusionChapter() {
  const t = T[useLang()]
  const [kind, setKind] = useState<Kind>('pitch')
  const [si, setSi] = useState(2) // third of the four measured sizes: 1 degree, 10 cm
  const [sign, setSign] = useState(1)
  const [z, setZ] = useState(30)
  const size = sizesOf(kind)[si]
  const row = rowOf(kind, sign * size)
  const top = Math.max(predicted(kind, size, Z_MIN), ...row.shift) * 1.1
  const x = (m: number) => M.l + (m / PLOT_MAX_M) * (W - M.l - M.r)
  const y = (v: number) => M.t + (1 - Math.min(v, top) / top) * (H - M.t - M.b)
  const curve = Array.from({ length: 58 }, (_, i) => Z_MIN + i).map((m, i) => `${i ? 'L' : 'M'}${x(m).toFixed(1)} ${y(predicted(kind, size, m)).toFixed(1)}`).join('')
  const bin = binOf(z)
  const [lo, hi] = BINS[bin]
  return (
    <>
      <section className="intro">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </section>
      <section className="panel" aria-label={t.title}>
        <div className="controls">
          <label htmlFor="fu-depth">
            {t.depth} <b className="num">{z} m</b>
            <input id="fu-depth" type="range" min={Z_MIN} max={PLOT_MAX_M} step={1} value={z} onChange={(e) => setZ(Number(e.target.value))} />
          </label>
          <div className="seg" role="group" aria-label={t.kind}>
            {KINDS.map((k) => (
              <button key={k} id={`fu-kind-${k}`} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
                {t.kinds[k]}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label={t.size}>
            {sizesOf(kind).map((s, i) => (
              <button key={s} id={`fu-size-${i}`} type="button" aria-pressed={si === i} onClick={() => setSi(i)}>
                {isRotation(kind) ? `${s}°` : `${s * 100} cm`}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label={t.sign}>
            {[1, -1].map((s) => (
              <button key={s} id={`fu-sign-${s > 0 ? 'plus' : 'minus'}`} type="button" aria-pressed={sign === s} onClick={() => setSign(s)}>
                {s > 0 ? '+' : '−'}
              </button>
            ))}
          </div>
        </div>
        <div className="table-scroll">
          <svg className="fu-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.plot(t.kinds[kind], sizeText(kind, sign * size))}>
            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <line className="fu-grid" x1={M.l} x2={W - M.r} y1={y(top * f)} y2={y(top * f)} />
                <text className="kp-axis" x={M.l - 6} y={y(top * f) + 4} textAnchor="end">
                  {(top * f).toFixed(0)}
                </text>
              </g>
            ))}
            {[0, 10, 20, 40, 60].map((m) => (
              <text key={m} className="kp-axis" x={x(m)} y={H - 8} textAnchor="middle">
                {m}
              </text>
            ))}
            {BINS.map(([a, b], i) => (
              <line key={a} className={i === bin ? 'fu-meas on' : 'fu-meas'} x1={x(a) + 2} x2={x(b) - 2} y1={y(row.shift[i])} y2={y(row.shift[i])} />
            ))}
            <path className="fu-curve" d={curve} />
            <line className="kp-true" x1={x(z)} x2={x(z)} y1={M.t} y2={H - M.b} />
          </svg>
        </div>
        <p className="muted">
          {t.legend} {t.xAxis}, {t.yAxis}.
        </p>
        <dl className="readout">
          <div>
            <dt>{t.formula}</dt>
            <dd className="num">{px(predicted(kind, size, z))} px</dd>
          </div>
          <div>
            <dt>{bin === BINS.length - 1 ? t.measuredOpen(lo) : t.measured(lo, hi)}</dt>
            <dd className="num">{px(row.shift[bin])} px</dd>
          </div>
          <div>
            <dt>{t.worse}</dt>
            <dd className="num">
              {row.worsePct} % ({sizeText(kind, sign * size)})
            </dd>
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
              {headline.map((r) => (
                <tr key={`${r.axis}${r.size}`} className={r.axis === kind && r.size === sign * size ? 'best' : undefined}>
                  <th scope="row">
                    {t.axes[r.axis]} <span className="num">{sizeText(r.axis, r.size)}</span>
                  </th>
                  <td className="num">{px(r.shift[NEAR])} px</td>
                  <td className="num">{px(r.shift[FAR])} px</td>
                  <td className="num">
                    {r.edgePct >= 0 ? '+' : '−'}
                    {Math.abs(r.edgePct).toFixed(1)} %
                  </td>
                  <td className="num">{r.worsePct} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{t.note}</p>
        <p className="muted" id="fu-limit">{t.limit}</p>
        <p className="muted">{t.data}</p>
        <p className="muted">
          <a href="https://github.com/AungKaung1928/camera-lidar-perception" lang="en">
            {t.source}
          </a>
        </p>
      </section>
      <FusionWhy />
    </>
  )
}
