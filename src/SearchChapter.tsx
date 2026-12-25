import { useState } from 'react'
import { CARD, GRID, GROUND, GROUND_TOL_M, PARKED, RECOVER, REMOVED, RUNS, SCORES, SUBSETS, TOL, pitchOk, signed, tally, yawOk } from './content/search'
import type { Run, Score } from './content/search'
import { SearchDeskew } from './SearchDeskew'
import { useLang } from './i18n'

const W = 640
const H = 320
const M = { l: 44, r: 12, t: 26, b: 34 }
const SPAN = GRID.hi + 0.2 // a little room so dots on the grid border are drawn whole
const x = (yaw: number) => M.l + ((yaw + SPAN) / (2 * SPAN)) * (W - M.l - M.r)
const y = (pitch: number) => M.t + ((SPAN - pitch) / (2 * SPAN)) * (H - M.t - M.b)
const TICKS = [-2, -1, 0, 1, 2]
const tick = (v: number) => (v < 0 ? `−${-v}` : String(v))

const last = tally(RUNS.oriented)
const pct = (v: number) => Math.round(v * 100)
const N = {
  subsets: SUBSETS,
  tolYaw: TOL.yaw,
  tolPitch: TOL.pitch,
  grid: GRID.hi,
  step: GRID.step,
  recDrive: RECOVER.ring.drive,
  recFrames: RECOVER.ring.frames,
  maxInject: Math.max(...RECOVER.ring.rows.flatMap((r) => r.inject.map(Math.abs))),
  back: Math.max(...[RECOVER.ring, RECOVER.both].flatMap((f) => f.rows.flatMap((r) => r.fromOptimum.map(Math.abs)))),
  ringOff: Math.abs(RECOVER.ring.offset.pitch),
  bothOff: Math.abs(RECOVER.both.offset.pitch),
  n: last.n,
  yaw: last.yaw,
  pitch: last.pitch,
  firstN: CARD.n,
  firstYaw: CARD.yaw,
  firstPitch: CARD.pitch,
  groundTol: GROUND_TOL_M,
  groundMost: pct(GROUND.most.share),
  groundMostDrive: GROUND.most.drive,
  groundLeast: pct(GROUND.least.share),
  groundLeastDrive: GROUND.least.drive,
  removedDrive: REMOVED.drive,
  removedYaw: signed(REMOVED.yaw),
  removedPitch: signed(REMOVED.pitch),
  drives: RUNS.oriented.map((r) => r.drive).join(', '),
  parkedEn: PARKED.join(' and '),
  parkedJa: PARKED.join(' と '),
}

const T = {
  en: {
    eyebrow: 'Camera and LiDAR together',
    title: 'Find the error without labels',
    intro:
      'Chapters 8 and 9 measured what a calibration error costs. Could the robot find the error on its own, with no labels? One idea: a jump in LiDAR depth marks the edge of an object, so it should land on an edge in the picture. Try every yaw and pitch correction on a grid and keep the one where the two line up best. This chapter shows where that search lands on real drives, measured from the calibration that comes with the data.',
    score: 'LiDAR edges that are scored',
    scores: { ring: 'Jumps along a scan ring', both: 'Plus object tops', oriented: 'Matched by direction' },
    drive: 'Drive',
    plot: (s: string, d: string) => `Plot: where the search lands on drive ${d} with the score “${s}”, one dot per frame subset, as a yaw and pitch offset from KITTI’s calibration.`,
    legend: `Dots: the best correction on each of the ${N.subsets} frame subsets of the open drive; a larger dot is several subsets on one grid point. Centre lines: KITTI’s calibration. Frame: the prediction, within ${N.tolYaw}° in yaw and ${N.tolPitch}° in pitch. Rings: the mean of each other drive. The search grid ends at ±${N.grid}°, so a dot on the border may belong further out.`,
    xAxis: 'yaw offset (°)',
    yAxis: 'pitch offset (°)',
    yawRead: 'Yaw offset, mean ± spread',
    pitchRead: 'Pitch offset, mean ± spread',
    inside: 'Inside the prediction',
    verdict: (yaw: boolean, pitch: boolean) => `yaw ${yaw ? 'yes' : 'no'}, pitch ${pitch ? 'yes' : 'no'}`,
    speed: 'Mean speed',
    what: {
      ring: 'Jumps along a scan ring: a point counts as an edge when its range jumps from its neighbour on the same laser ring. These mark mostly vertical boundaries.',
      both: 'Plus object tops: points much closer than the point on the laser above or below them count too. These mark horizontal boundaries.',
      oriented: 'Matched by direction: ring jumps are scored only against vertical edges in the picture, object tops only against horizontal ones.',
    },
    table: 'Every drive with this score',
    cols: ['Drive', 'Mean speed', 'Predicted first', 'Yaw offset', 'Pitch offset', 'Edge points on the ground'],
    yes: 'yes',
    no: 'no',
    in: 'inside',
    out: 'outside',
    notMeasured: 'not measured',
    table2: (d: string, n: number) => `An error injected on purpose, then the search (drive ${d}, ${n} frames)`,
    cols2: ['Injected yaw, pitch', 'Yaw left', 'Pitch left', 'Pitch left, plus object tops'],
    note: `The search itself works. With an error of up to ${N.maxInject}° injected on drive ${N.recDrive}, it returns every time to the point it finds with nothing injected, to within ${N.back}° (second table). The problem is where that point lies: ${N.ringOff}° from KITTI’s pitch with ring jumps alone, ${N.bothOff}° with object tops added. Over the ${N.n} drives, which share one calibration file, the last score lands inside the prediction in yaw on ${N.yaw} of ${N.n} and in pitch on ${N.pitch} of ${N.n}. On the ${N.firstN} tests whose prediction was written before the drive was used, yaw passed ${N.firstYaw} and pitch ${N.firstPitch}. The calibration did not change between drives and the pitch optimum did, so the pitch offset belongs to the score. On most drives this search can watch yaw. It cannot set pitch.`,
    ground: `One cause the source repo found: on drive ${N.groundMostDrive}, ${N.groundMost} % of the LiDAR edge points lie within ${N.groundTol} m of the road surface, against ${N.groundLeast} % on drive ${N.groundLeastDrive}. Gravel and grass have edges everywhere in the picture, so points can slide onto them and lower the score. Dropping those points did not help: drive ${N.removedDrive}, which had been inside the prediction, then landed at ${N.removedYaw}° in yaw and ${N.removedPitch}° in pitch. The cause is only partly understood.`,
    data: `Real data: KITTI raw drives ${N.drives} of 2011-09-26, one calibration file. Each drive is split into ${N.subsets} disjoint frame subsets (every ${N.subsets}th frame); the grid is ±${N.grid}° in steps of ${N.step}°, yaw and pitch only. Drives ${N.parkedEn} are parked cars, one scene each, so their spread says nothing. Offsets are measured from KITTI’s calibration, which has an error of its own. The prediction is the one written in the source repo’s README before each new drive; it is not in a run file. “Predicted first” is per score: the third score was built after drives 0001 and 0017 had been seen.`,
    source: 'camera-lidar-perception runs/score_optimum*.json, heldout_*.json, recover_calib*.json, ground_share.json, drive_stats.json',
  },
  ja: {
    eyebrow: 'カメラと LiDAR を合わせる',
    title: 'ラベルなしで誤差を探す',
    intro:
      '第 8 章と第 9 章では、キャリブレーションの誤差で何が失われるかを測りました。では、ロボットはラベルなしで自分で誤差を見つけられるでしょうか。考え方はこうです。LiDAR の距離が急に変わる所は物体の端なので、画像でもエッジの上に落ちるはずです。ヨーとピッチの補正を格子の上ですべて試し、両者が最もよく重なる補正を選びます。この章では、その探索が実際のドライブでどこに行き着くかを、データに付属するキャリブレーションからのずれとして示します。',
    score: 'スコアに使う LiDAR のエッジ',
    scores: { ring: 'スキャンリング上の段差', both: '物体の上端も加える', oriented: '向きを合わせて照合' },
    drive: 'ドライブ',
    plot: (s: string, d: string) => `図: スコア「${s}」でドライブ ${d} を探索した結果。フレームの組ごとに点を 1 つ、KITTI のキャリブレーションからのヨーとピッチのずれで示します。`,
    legend: `点: 開いているドライブの ${N.subsets} 組のフレームそれぞれで最良だった補正。大きい点は、複数の組が同じ格子点に来たものです。中央の線: KITTI のキャリブレーション。枠: 予測の範囲 (ヨー ${N.tolYaw}° 以内、ピッチ ${N.tolPitch}° 以内)。輪: 他のドライブの平均。探索の格子は ±${N.grid}° までなので、端にある点は本当はもっと外かもしれません。`,
    xAxis: 'ヨーのずれ (°)',
    yAxis: 'ピッチのずれ (°)',
    yawRead: 'ヨーのずれ (平均 ± ばらつき)',
    pitchRead: 'ピッチのずれ (平均 ± ばらつき)',
    inside: '予測の範囲内か',
    verdict: (yaw: boolean, pitch: boolean) => `ヨー: ${yaw ? '内' : '外'}、ピッチ: ${pitch ? '内' : '外'}`,
    speed: '平均速度',
    what: {
      ring: 'スキャンリング上の段差: 同じレーザーのリング上で隣の点と距離が急に変わる点をエッジとします。主に縦の境界を表します。',
      both: '物体の上端も加える: 上下のレーザーの点よりずっと近い点もエッジとします。横の境界を表します。',
      oriented: '向きを合わせて照合: リング上の段差は画像の縦のエッジとだけ、物体の上端は横のエッジとだけ比べます。',
    },
    table: 'このスコアでのすべてのドライブ',
    cols: ['ドライブ', '平均速度', '先に予測', 'ヨーのずれ', 'ピッチのずれ', '地面上のエッジ点'],
    yes: 'はい',
    no: 'いいえ',
    in: '内',
    out: '外',
    notMeasured: '計測なし',
    table2: (d: string, n: number) => `わざと誤差を入れてから探索 (ドライブ ${d}、${n} フレーム)`,
    cols2: ['入れたヨー、ピッチ', '残ったヨー', '残ったピッチ', '残ったピッチ (物体の上端も加える)'],
    note: `探索そのものは正しく動きます。ドライブ ${N.recDrive} に最大 ${N.maxInject}° の誤差を入れても、何も入れないときと同じ点に、${N.back}° 以内で毎回戻ります (2 つ目の表)。問題はその点の位置です。リング上の段差だけでは KITTI のピッチから ${N.ringOff}°、物体の上端を加えても ${N.bothOff}° 離れています。キャリブレーションファイルが共通の ${N.n} 本のドライブのうち、最後のスコアが予測の範囲内に入ったのは、ヨーで ${N.yaw} 本、ピッチで ${N.pitch} 本です。ドライブを使う前に予測を書いた ${N.firstN} 回のテストでは、ヨーは ${N.firstYaw} 回、ピッチは ${N.firstPitch} 回合格でした。ドライブの間でキャリブレーションは変わらず、ピッチの最適点は変わったので、ピッチのずれはスコアの性質です。この探索は、多くのドライブでヨーの監視に使えます。ピッチの設定には使えません。`,
    ground: `元のリポジトリで見つかった原因の 1 つ: ドライブ ${N.groundMostDrive} では、LiDAR のエッジ点の ${N.groundMost} % が路面から ${N.groundTol} m 以内にあります。ドライブ ${N.groundLeastDrive} では ${N.groundLeast} % です。砂利や草は画像のどこにでもエッジがあるので、点がそこへずれるとスコアが下がります。その点を除いても改善しませんでした。予測の範囲内だったドライブ ${N.removedDrive} が、ヨー ${N.removedYaw}°、ピッチ ${N.removedPitch}° になりました。原因はまだ一部しか分かっていません。`,
    data: `実データ: KITTI raw の 2011-09-26 のドライブ ${N.drives}。キャリブレーションファイルは共通です。各ドライブを ${N.subsets} 組の重ならないフレーム (${N.subsets} フレームごと) に分けます。格子は ±${N.grid}°、${N.step}° 刻みで、ヨーとピッチだけを探します。ドライブ ${N.parkedJa} は駐車中の車で、それぞれ 1 つの場面なので、ばらつきに意味はありません。ずれは KITTI のキャリブレーションから測っていて、KITTI 側にも誤差があります。予測は、新しいドライブを使う前に元のリポジトリの README に書いたもので、実行結果のファイルにはありません。「先に予測」はスコアごとです。3 つ目のスコアは、ドライブ 0001 と 0017 を見たあとで作りました。`,
    source: 'camera-lidar-perception runs/score_optimum*.json, heldout_*.json, recover_calib*.json, ground_share.json, drive_stats.json',
  },
}

const spread = (v: [number, number]) => `${signed(v[0])}° ± ${v[1].toFixed(2)}°`
const pair = (v: [number, number]) => `${signed(v[0], 1)}°, ${signed(v[1], 1)}°`

export function SearchChapter() {
  const t = T[useLang()]
  const [score, setScore] = useState<Score>('both')
  const [drive, setDrive] = useState('0001')
  const runs = RUNS[score]
  // A drive the new score has no run for: fall back to its first drive.
  const open: Run = runs.find((r) => r.drive === drive) ?? runs[0]
  return (
    <>
      <section className="intro">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </section>
      <section className="panel" aria-label={t.title}>
        <div className="controls">
          <div className="seg" role="group" aria-label={t.score}>
            {SCORES.map((s) => (
              <button key={s} id={`sr-score-${s}`} type="button" aria-pressed={score === s} onClick={() => setScore(s)}>
                {t.scores[s]}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label={t.drive}>
            {runs.map((r) => (
              <button key={r.drive} id={`sr-drive-${r.drive}`} type="button" aria-pressed={open.drive === r.drive} onClick={() => setDrive(r.drive)}>
                <span className="num">{r.drive}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="table-scroll">
          <svg className="fu-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.plot(t.scores[score], open.drive)}>
            {TICKS.map((v) => (
              <g key={v}>
                <line className={v ? 'fu-grid' : 'sr-zero'} x1={x(v)} x2={x(v)} y1={M.t} y2={H - M.b} />
                <line className={v ? 'fu-grid' : 'sr-zero'} x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} />
                <text className="kp-axis" x={x(v)} y={H - M.b + 14} textAnchor="middle">
                  {tick(v)}
                </text>
                <text className="kp-axis" x={M.l - 6} y={y(v) + 4} textAnchor="end">
                  {tick(v)}
                </text>
              </g>
            ))}
            <text className="kp-axis" x={W - M.r} y={H - 4} textAnchor="end">
              {t.xAxis}
            </text>
            <text className="kp-axis" x={M.l} y={14}>
              {t.yAxis}
            </text>
            <rect className="bx-box" x={x(-TOL.yaw)} y={y(TOL.pitch)} width={x(TOL.yaw) - x(-TOL.yaw)} height={y(-TOL.pitch) - y(TOL.pitch)} />
            {runs
              .filter((r) => r !== open)
              .map((r) => (
                <g key={r.drive}>
                  <circle className="sr-other" cx={x(r.yaw[0])} cy={y(r.pitch[0])} r={5} />
                  <text className="kp-axis sr-name" x={x(r.yaw[0]) + 10} y={y(r.pitch[0]) + 4}>
                    {r.drive}
                  </text>
                </g>
              ))}
            {open.points.map((p) => (
              <circle key={`${p.yaw} ${p.pitch}`} className="sr-dot" cx={x(p.yaw)} cy={y(p.pitch)} r={3 + (p.n - 1)} />
            ))}
          </svg>
        </div>
        <p className="muted">{t.legend}</p>
        <dl className="readout">
          <div>
            <dt>{t.yawRead}</dt>
            <dd className="num">{spread(open.yaw)}</dd>
          </div>
          <div>
            <dt>{t.pitchRead}</dt>
            <dd className="num">{spread(open.pitch)}</dd>
          </div>
          <div>
            <dt>{t.inside}</dt>
            <dd>{t.verdict(yawOk(open), pitchOk(open))}</dd>
          </div>
          <div>
            <dt>{t.speed}</dt>
            <dd className="num">{open.speed.toFixed(1)} m/s</dd>
          </div>
        </dl>
        <p className="muted">{t.what[score]}</p>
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
              {runs.map((r) => (
                <tr key={r.drive} className={r === open ? 'best' : undefined}>
                  <th scope="row" className="num">
                    {r.drive}
                  </th>
                  <td className="num">{r.speed.toFixed(1)} m/s</td>
                  <td className="num">{r.first ? t.yes : t.no}</td>
                  <td className="num">
                    {spread(r.yaw)} · {yawOk(r) ? t.in : t.out}
                  </td>
                  <td className="num">
                    {spread(r.pitch)} · {pitchOk(r) ? t.in : t.out}
                  </td>
                  <td className="num">{r.ground === null ? t.notMeasured : `${pct(r.ground)} %`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{t.note}</p>
        <h2>{t.table2(RECOVER.ring.drive, RECOVER.ring.frames)}</h2>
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
              {RECOVER.ring.rows.map((r, i) => (
                <tr key={pair(r.inject)}>
                  <th scope="row" className="num">
                    {pair(r.inject)}
                  </th>
                  <td className="num">{signed(r.left[0], 1)}°</td>
                  <td className="num">{signed(r.left[1], 1)}°</td>
                  <td className="num">{signed(RECOVER.both.rows[i].left[1], 1)}°</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{t.ground}</p>
        <p className="muted">{t.data}</p>
        <p className="muted">
          <a href="https://github.com/AungKaung1928/camera-lidar-perception" lang="en">
            {t.source}
          </a>
        </p>
      </section>
      <SearchDeskew />
    </>
  )
}
