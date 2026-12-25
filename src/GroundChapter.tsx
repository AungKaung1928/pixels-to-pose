import { useState } from 'react'
import { BAND_M, CUT_Z, ITERATIONS, MOUNT_M, PITCH, SCANS, STEPS_M, crossM, range, riseM, scan } from './content/ground'
import { useLang } from './i18n'

const W = 640
const H = 230
const M = { l: 48, r: 12, t: 14, b: 34 }
const D_MAX = 40
const Z_TOP = 0.4
const Z_BOTTOM = -2.2
const x = (d: number) => M.l + (d / D_MAX) * (W - M.l - M.r)
const y = (z: number) => M.t + ((Z_TOP - z) / (Z_TOP - Z_BOTTOM)) * (H - M.t - M.b)

const pct = (v: number) => (v * 100).toFixed(1)
const span = (v: [number, number], digits: number) => `${v[0].toFixed(digits)}–${v[1].toFixed(digits)}`
const worst = PITCH[PITCH.length - 1]
const first = PITCH.find((p) => p.kept > 0)!
const agree = range((s) => s.agree)
const N = {
  scans: SCANS.length,
  band: BAND_M,
  mount: MOUNT_M,
  cut: Math.abs(CUT_Z),
  cutShare: span(range((s) => s.cut.share * 100), 1),
  planeShare: span(range((s) => s.plane.share * 100), 1),
  agree: span(agree, 2),
  oneIn: Math.round(1 / (1 - (agree[0] + agree[1]) / 2)),
  cutMs: span(range((s) => s.cut.ms), 2),
  planeMs: `${Math.round(Math.min(...SCANS.map((s) => s.plane.ms)))}–${Math.round(Math.max(...SCANS.map((s) => s.plane.ms)))}`,
  tilt: span(range((s) => s.tiltDeg), 1),
  height: span(range((s) => s.heightM), 2),
  steps: span([Math.min(...STEPS_M), Math.max(...STEPS_M)], 2),
  iters: `${Math.min(...ITERATIONS)}–${Math.max(...ITERATIONS)}`,
  points: Math.round(SCANS.reduce((a, s) => a + s.points, 0) / SCANS.length / 1000),
  firstPitch: first.pitch,
  firstKept: first.kept.toLocaleString('en'),
  firstFloor: first.floor.toLocaleString('en'),
  worstPitch: worst.pitch,
  worstKept: worst.kept.toLocaleString('en'),
  worstFloor: worst.floor.toLocaleString('en'),
  level: Math.max(...PITCH.map((p) => p.levelKept)),
}

const T = {
  en: {
    eyebrow: 'LiDAR alone',
    title: 'Where is the ground?',
    intro:
      'Before a robot can look for obstacles in a LiDAR scan, it has to take the ground out. On the scans below, about half of all points are ground. The cheapest way is a height cut: everything below a fixed height is ground. That assumes a level sensor on a flat road. This chapter measures how far the assumption holds on real scans, against a plane fitted to each scan.',
    scan: 'Scan',
    dist: 'Distance from the sensor',
    plot: (id: string, tilt: string) => `Side view of scan ${id}: the level height cut and the ground at the ${tilt}° tilt of the fitted plane, out to ${D_MAX} m.`,
    legend: `Side view, heights stretched. Dot: the sensor. Dashed line: the height cut, level with the sensor; everything under it is called ground. Solid line: the ground as the plane fit found it on this scan, drawn in the direction it rises fastest (on these scans that is mostly sideways, not ahead). Past the point where the lines cross (shaded), the cut keeps bare ground as an obstacle.`,
    xAxis: 'distance (m)',
    yAxis: 'height in the sensor frame (m)',
    tilt: 'Tilt of the fitted plane',
    rise: (d: number) => `Ground rises over ${d} m`,
    bands: 'That rise, in bands of the cut',
    cross: 'Ground reaches the cut height at',
    rule: `Rise = distance × tan(tilt). The cut allows a band of ${N.band} m above a flat road ${N.mount} m under the sensor, so a tilt of a degree or two uses up the band within a few metres.`,
    table: (n: number) => `${n} real scans, both methods`,
    cols: ['Scan', 'Ground, height cut', 'Ground, plane fit', 'Agreement', 'Plane tilt', 'Time, cut', 'Time, plane fit'],
    note: `Both methods call about half of every scan ground (${N.cutShare} % and ${N.planeShare} %), yet they agree on only ${N.agree} of those points: about 1 ground point in ${N.oneIn} is ground for one method and not for the other. The fitted plane lies ${N.height} m under the sensor, tilted ${N.tilt}° from the sensor’s horizontal, and a fixed cut cannot follow a tilt. The plane fit costs ${N.planeMs} ms a scan against ${N.cutMs} ms. There are no labels here, so this shows where the two differ, not which one is right.`,
    table2: 'A walking robot pitches: floor points that pass the cut (model)',
    cols2: ['Body pitch', 'Floor points kept as obstacles', 'Of floor points', 'Kept with the cloud levelled first'],
    note2: `The cut comes from a quadruped’s perception node, where the sensor tilts with the body. In a ray-cast model of its test world, ${N.firstKept} of ${N.firstFloor} floor points pass the cut at ${N.firstPitch}° of body pitch and ${N.worstKept} of ${N.worstFloor} at ${N.worstPitch}°. Turning the cloud level with the robot’s attitude before the cut brings that to ${N.level} in the model. That option was checked with a launch test and this model only, not in a simulator run and not on a robot, and it does not solve slopes or stairs: those need a ground fit.`,
    data: `Real data: ${N.scans} KITTI Velodyne scans (HDL-64E, about ${N.points}k points each), neighbours on one road, ${N.steps} m apart, so one place and not ${N.scans}. Cut: ground is everything more than ${N.cut} m under the sensor. Plane: RANSAC with the same ${N.band} m as its inlier distance; it stopped after ${N.iters} iterations. Time: the filter call plus one label per point, one thread, median of 7 runs, on a laptop CPU, not a Jetson. The tilt is computed here from the plane the run file stores, rounded to four decimals.`,
    source: 'go2-perception-pipeline runs/kitti6_r1.json, claims_2026-12-24.json',
  },
  ja: {
    eyebrow: 'LiDAR だけで',
    title: '地面はどこか',
    intro:
      'LiDAR のスキャンから障害物を探す前に、ロボットは地面を取り除く必要があります。下のスキャンでは、点の約半分が地面です。最も安い方法は高さで切ることです。決めた高さより下はすべて地面とします。これは、センサーが水平で道路が平らだと仮定しています。この章では、その仮定が実際のスキャンでどこまで成り立つかを、スキャンごとに当てはめた平面と比べて測ります。',
    scan: 'スキャン',
    dist: 'センサーからの距離',
    plot: (id: string, tilt: string) => `スキャン ${id} の側面図: 水平な高さの切り口と、当てはめた平面の傾き ${tilt}° での地面。${D_MAX} m まで。`,
    legend: `側面図 (高さ方向を引き伸ばしています)。点: センサー。破線: 高さの切り口。センサーに対して水平で、これより下はすべて地面とします。実線: このスキャンで平面の当てはめが見つけた地面。最も急に上がる向きに描いています (これらのスキャンでは前ではなく、ほぼ横向きです)。2 本の線が交わる所より先 (塗った部分) では、切り口は何もない地面を障害物として残します。`,
    xAxis: '距離 (m)',
    yAxis: 'センサー座標での高さ (m)',
    tilt: '当てはめた平面の傾き',
    rise: (d: number) => `${d} m 先で地面が上がる量`,
    bands: 'その量は切り口の幅の何倍か',
    cross: '地面が切り口の高さに届く距離',
    rule: `上がる量 = 距離 × tan(傾き)。切り口は、センサーの ${N.mount} m 下にある平らな道路の上に ${N.band} m の幅を見込んでいます。傾きが 1〜2 度あると、数メートルでその幅を使い切ります。`,
    table: (n: number) => `実際のスキャン ${n} 本での 2 つの方法`,
    cols: ['スキャン', '地面 (高さの切り口)', '地面 (平面の当てはめ)', '一致', '平面の傾き', '時間 (切り口)', '時間 (平面)'],
    note: `どちらの方法も各スキャンの約半分を地面とします (${N.cutShare} % と ${N.planeShare} %)。それでも一致するのはその点の ${N.agree} だけです。地面の点のおよそ ${N.oneIn} 個に 1 個は、片方の方法でだけ地面になります。当てはめた平面はセンサーの ${N.height} m 下にあり、センサーの水平から ${N.tilt}° 傾いています。固定の切り口は傾きに追従できません。平面の当てはめは 1 スキャンあたり ${N.planeMs} ms、切り口は ${N.cutMs} ms です。ここにはラベルがないので、分かるのは 2 つの方法の違いであり、どちらが正しいかではありません。`,
    table2: '歩くロボットは前後に傾く: 切り口を通ってしまう床の点 (モデル)',
    cols2: ['胴体のピッチ', '障害物として残る床の点', '床の点の総数', '点群を先に水平にした場合'],
    note2: `この切り口は四足ロボットの知覚ノードのもので、センサーは胴体と一緒に傾きます。そのテスト用ワールドのレイキャストモデルでは、ピッチ ${N.firstPitch}° で床の点 ${N.firstFloor} 個のうち ${N.firstKept} 個が、${N.worstPitch}° では ${N.worstFloor} 個のうち ${N.worstKept} 個が切り口を通ります。切る前にロボットの姿勢で点群を水平に戻すと、モデルでは ${N.level} 個になります。この方法を確かめたのは launch テストとこのモデルだけです。シミュレータでの走行でもロボットでも試していません。坂や階段は解決できず、地面の当てはめが必要です。`,
    data: `実データ: KITTI の Velodyne スキャン ${N.scans} 本 (HDL-64E、各およそ ${N.points}k 点)。同じ道路の隣り合うスキャンで、間隔は ${N.steps} m です。つまり ${N.scans} か所ではなく 1 か所です。切り口: センサーより ${N.cut} m 以上低い点はすべて地面。平面: RANSAC。インライア距離は同じ ${N.band} m で、${N.iters} 回の反復で止まりました。時間: フィルタの呼び出しと点ごとのラベル付け、1 スレッド、7 回の中央値、ノート PC の CPU での値で、Jetson ではありません。傾きは、実行結果のファイルにある平面 (小数 4 桁) からここで計算しています。`,
    source: 'go2-perception-pipeline runs/kitti6_r1.json, claims_2026-12-24.json',
  },
}

export function GroundChapter() {
  const t = T[useLang()]
  const [id, setId] = useState(SCANS[0].id)
  const [d, setD] = useState(20)
  const s = scan(id)
  const rise = riseM(s.tiltDeg, d)
  const cross = crossM(s)
  const ground = (dist: number) => -s.heightM + riseM(s.tiltDeg, dist)
  return (
    <>
      <section className="intro">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </section>
      <section className="panel" aria-label={t.title}>
        <div className="controls">
          <label htmlFor="gr-dist">
            {t.dist} <b className="num">{d} m</b>
            <input id="gr-dist" type="range" min={1} max={D_MAX} step={1} value={d} onChange={(e) => setD(Number(e.target.value))} />
          </label>
          <div className="seg" role="group" aria-label={t.scan}>
            {SCANS.map((sc) => (
              <button key={sc.id} id={`gr-scan-${sc.id}`} type="button" aria-label={`${t.scan} ${sc.id}`} aria-pressed={id === sc.id} onClick={() => setId(sc.id)}>
                <span className="num">{sc.id.slice(-2)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="table-scroll">
          <svg className="fu-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.plot(s.id, s.tiltDeg.toFixed(1))}>
            {[0, -1, -2].map((z) => (
              <g key={z}>
                <line className="fu-grid" x1={M.l} x2={W - M.r} y1={y(z)} y2={y(z)} />
                <text className="kp-axis" x={M.l - 6} y={y(z) + 4} textAnchor="end">
                  {z < 0 ? `−${-z}` : z}
                </text>
              </g>
            ))}
            {[0, 10, 20, 30, 40].map((m) => (
              <text key={m} className="kp-axis" x={x(m)} y={H - M.b + 14} textAnchor="middle">
                {m}
              </text>
            ))}
            <text className="kp-axis" x={W - M.r} y={H - 4} textAnchor="end">
              {t.xAxis}
            </text>
            <text className="kp-axis" x={M.l} y={10}>
              {t.yAxis}
            </text>
            <path className="gr-kept" d={`M${x(cross)} ${y(CUT_Z)} L${x(D_MAX)} ${y(ground(D_MAX))} L${x(D_MAX)} ${y(CUT_Z)} Z`} />
            <line className="gr-cut" x1={M.l} x2={W - M.r} y1={y(CUT_Z)} y2={y(CUT_Z)} />
            <line className="fu-curve" x1={x(0)} x2={x(D_MAX)} y1={y(ground(0))} y2={y(ground(D_MAX))} />
            <line className="kp-true" x1={x(d)} x2={x(d)} y1={y(ground(0))} y2={y(ground(d))} />
            <circle className="sr-dot" cx={x(0)} cy={y(0)} r={4} />
          </svg>
        </div>
        <p className="muted">{t.legend}</p>
        <dl className="readout">
          <div>
            <dt>{t.tilt}</dt>
            <dd className="num">{s.tiltDeg.toFixed(1)}°</dd>
          </div>
          <div>
            <dt>{t.rise(d)}</dt>
            <dd className="num">{rise.toFixed(2)} m</dd>
          </div>
          <div>
            <dt>{t.bands}</dt>
            <dd className="num">{(rise / BAND_M).toFixed(1)}×</dd>
          </div>
          <div>
            <dt>{t.cross}</dt>
            <dd className="num">{cross.toFixed(1)} m</dd>
          </div>
        </dl>
        <p className="muted">{t.rule}</p>
        <h2>{t.table(SCANS.length)}</h2>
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
              {SCANS.map((r) => (
                <tr key={r.id} className={r.id === id ? 'best' : undefined}>
                  <th scope="row" className="num">
                    {r.id}
                  </th>
                  <td className="num">{pct(r.cut.share)} %</td>
                  <td className="num">{pct(r.plane.share)} %</td>
                  <td className="num">{r.agree.toFixed(2)}</td>
                  <td className="num">{r.tiltDeg.toFixed(1)}°</td>
                  <td className="num">{r.cut.ms.toFixed(2)} ms</td>
                  <td className="num">{r.plane.ms.toFixed(0)} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{t.note}</p>
        <h2>{t.table2}</h2>
        <div className="table-scroll">
          <table className="fu-table">
            <thead>
              <tr>
                {t.cols2.map((c, i) => (
                  <th key={c} scope="col" className={i ? 'num' : undefined}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PITCH.map((p) => (
                <tr key={p.pitch}>
                  <th scope="row" className="num">
                    {p.pitch}°
                  </th>
                  <td className="num">{p.kept.toLocaleString('en')}</td>
                  <td className="num">{p.floor.toLocaleString('en')}</td>
                  <td className="num">{p.levelKept.toLocaleString('en')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{t.note2}</p>
        <p className="muted">{t.data}</p>
        <p className="muted">
          <a href="https://github.com/AungKaung1928/go2-perception-pipeline" lang="en">
            {t.source}
          </a>
        </p>
      </section>
    </>
  )
}
