import { useState } from 'react'
import { cheapest, detectPct, methods } from './content/detect'
import type { Stat } from './content/detect'
import { Steps } from './components/Steps'
import { BASELINE, SEEDS, SEED_IMAGES, SEED_MEAN, SEED_WINS, WEAKEST } from './content/seeds'
import { DetectEasy } from './DetectEasy'
import { useLang } from './i18n'

const leads = SEEDS.map((r) => r.lead)
const S = {
  n: SEEDS.length,
  more: SEEDS.length - 1,
  last: SEEDS[SEEDS.length - 1].seed,
  wins: SEED_WINS,
  images: SEED_IMAGES.toLocaleString('en'),
  min: Math.min(...leads).toFixed(2),
  max: Math.max(...leads).toFixed(2),
  mean: SEED_MEAN.toFixed(2),
  base: BASELINE.median.toFixed(2),
  weak: WEAKEST.seed,
  weakP95: WEAKEST.p95.toFixed(2),
  baseP95: BASELINE.p95.toFixed(2),
}
// Strip plot of the seed medians against the baseline: millimetres along x.
const SW = 640
const SH = 84
const S_LO = 0.45
const S_HI = 0.8
const sx = (mm: number) => 16 + ((mm - S_LO) / (S_HI - S_LO)) * (SW - 32)

const T = {
  en: {
    eyebrow: 'Detection and pose',
    title: 'Classical or learned?',
    intro:
      'Find a cube on a table and report where it is. The cube changes colour, the light and the table shade change. Set the accuracy your robot needs and see which method is the cheapest one that delivers it.',
    tol: 'Allowed position error',
    stat: 'Judged on',
    median: 'median',
    p95: '95th percentile',
    pick: 'Cheapest method that passes:',
    none: 'None. No method in this table is that accurate.',
    cols: ['Method', 'Finds the cube', 'Error, median', 'Error, p95', 'Time per image', 'Passes'],
    yes: 'yes',
    no: 'no',
    note: 'The red-hue rule looks accurate on the images where it works (3.22 mm) but only finds the cube in 10.9 % of them: a wrong assumption fails silently. Most of the CNN’s apparent lead over OpenCV was a radial bias that one scalar fitted on training data removes. Against that baseline the best CNN leads by only 1.3× (0.59 against 0.76 mm median), and the flatten head only ties it (0.75 mm). Corrected 2026-12-23: the OpenCV rows had been half a pixel off (1.91 mm instead of 0.76 mm). Times are from one laptop and move between runs (ONNX Runtime, 1 thread: 0.19 to 0.27 ms); the error columns do not.',
    source: 'mujoco-cube-pose-cnn runs/*/metrics.json and onnx_report.json; README Results for 4 rerun latencies (hard regime, 2000 validation images, CPU; CNN rows: training seed 0)',
    seedsTitle: 'Five training seeds',
    seedsPlot: `Strip plot: median position error of the CNN for each of ${S.n} training seeds, and the calibrated OpenCV baseline at ${S.base} mm.`,
    seedsLegend: 'Dots: median error of the soft-argmax CNN, one per training seed (the number above the dot). Line: OpenCV with one fitted scalar, which has no training seed.',
    seedsAxis: 'median position error (mm)',
    seedCols: ['Training seed', 'Error, median', 'Error, p95', 'Lead over OpenCV, median', '95 % interval of the lead', 'CNN closer on'],
    seedsOf: 'of images',
    seedsNote: `The CNN rows above are one trained network, seed 0. Trained again with seeds 1 to ${S.last}, the soft-argmax CNN is ahead of calibrated OpenCV with ${S.wins} of ${S.n} seeds, by ${S.min} to ${S.max} mm in the median on the same ${S.images} images. How far ahead depends on the seed: the mean of the ${S.n} medians is ${S.mean} mm against ${S.base} mm, and at the 95th percentile seed ${S.weak} is level with OpenCV (${S.weakP95} against ${S.baseP95} mm). The rule was written before the ${S.more} new runs: a seed counts as ahead when the whole 95 % interval of its lead is above zero. The table at the top, the ONNX rows and the other chapters stay those of seed 0. Seeds 1 to 4 were trained on 4 CPU threads, seed 0 on 8.`,
    seedsSource: 'mujoco-cube-pose-cnn runs/seed_spread.json and docs/SEEDS_PLAN.md (the rule)',
    steps: [
      'Set the position error your robot can accept.',
      'The cheapest method that meets it, by time per image.',
      'Every method on the same 2000 images: how often it finds the cube, its error, its time.',
      'The caveat: a method can look accurate and still miss the cube.',
    ],
  },
  ja: {
    eyebrow: '検出と姿勢推定',
    title: '古典的手法か、学習か',
    intro:
      'テーブル上のキューブを見つけ、その位置を答えます。キューブの色、照明、テーブルの明るさは毎回変わります。ロボットに必要な精度を設定し、それを満たす最も安い手法を見てください。',
    tol: '許容する位置誤差',
    stat: '判定に使う値',
    median: '中央値',
    p95: '95 パーセンタイル',
    pick: '合格する最も安い手法:',
    none: 'なし。この表にそこまで正確な手法はありません。',
    cols: ['手法', 'キューブを見つける割合', '誤差 (中央値)', '誤差 (p95)', '画像 1 枚の時間', '合格'],
    yes: '合格',
    no: '不合格',
    note: '赤色相のルールは、うまくいった画像では正確に見えます (3.22 mm) が、キューブを見つけられるのは 10.9 % の画像だけです。誤った仮定は気づかれずに失敗します。OpenCV に対する CNN の見かけの優位の大部分は、学習データでフィットしたスカラー 1 つで消える半径方向のバイアスでした。この補正をしたベースラインと比べると、最良の CNN の優位は 1.3 倍だけで (中央値 0.59 mm 対 0.76 mm)、flatten ヘッドは同程度です (0.75 mm)。2026-12-23 訂正: OpenCV の行は半ピクセルずれていました (0.76 mm を 1.91 mm と表示)。時間は 1 台のノート PC での計測で、実行ごとに変わります (ONNX Runtime 1 スレッド: 0.19〜0.27 ms)。誤差の列は変わりません。',
    source: 'mujoco-cube-pose-cnn runs/*/metrics.json と onnx_report.json、再計測の 4 つの時間は README の結果 (hard 条件、検証画像 2000 枚、CPU、CNN は学習シード 0)',
    seedsTitle: '5 つの学習シード',
    seedsPlot: `図: ${S.n} つの学習シードそれぞれでの CNN の位置誤差の中央値と、スカラーをフィットした OpenCV の ${S.base} mm。`,
    seedsLegend: '点: soft-argmax CNN の誤差の中央値。学習シードごとに 1 つで、点の上の数字がシードです。線: スカラー 1 つをフィットした OpenCV。こちらに学習シードはありません。',
    seedsAxis: '位置誤差の中央値 (mm)',
    seedCols: ['学習シード', '誤差 (中央値)', '誤差 (p95)', 'OpenCV との差 (中央値)', '差の 95 % 区間', 'CNN のほうが近い画像'],
    seedsOf: '',
    seedsNote: `上の表の CNN は、シード 0 で学習した 1 つのネットワークです。シード 1 から ${S.last} でも学習し直すと、soft-argmax CNN は ${S.n} シード中 ${S.wins} シードで、スカラーをフィットした OpenCV より良い結果でした。同じ ${S.images} 枚の画像で、中央値の差は ${S.min}〜${S.max} mm です。差の大きさはシードで変わります。${S.n} つの中央値の平均は ${S.mean} mm で、OpenCV は ${S.base} mm です。95 パーセンタイルでは、シード ${S.weak} は OpenCV と同じ水準です (${S.weakP95} mm 対 ${S.baseP95} mm)。判定のルールは、新しい ${S.more} 回の学習の前に書きました。差の 95 % 区間がすべて 0 より上にあるとき、そのシードは「良い」と数えます。一番上の表、ONNX の行、他の章の値は、シード 0 のままです。シード 1〜4 は CPU 4 スレッド、シード 0 は 8 スレッドで学習しました。`,
    seedsSource: 'mujoco-cube-pose-cnn runs/seed_spread.json と docs/SEEDS_PLAN.md (判定ルール)',
    steps: [
      'ロボットが許容できる位置誤差を設定します。',
      '条件を満たす手法のうち、画像 1 枚の時間が最も短いもの。',
      '同じ検証画像 2000 枚での各手法: キューブを見つける割合、誤差、時間。',
      '注意点: 正確に見えてもキューブを見逃す手法があります。',
    ],
  },
}

export function DetectChapter() {
  const lang = useLang()
  const t = T[lang]
  const [tol, setTol] = useState(2)
  const [stat, setStat] = useState<Stat>('median')
  const best = cheapest(tol, stat)
  const [step, setStep] = useState(0)
  const lit = (i: number) => step === i || undefined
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
          <label htmlFor="det-tol" data-lit={lit(0)}>
            {t.tol} <b className="num">{tol.toFixed(2)} mm</b>
            <input id="det-tol" type="range" min={0.5} max={7} step={0.05} value={tol} onChange={(e) => setTol(Number(e.target.value))} />
          </label>
          <div className="seg" role="group" aria-label={t.stat}>
            {(['median', 'p95'] as const).map((s) => (
              <button key={s} id={`det-stat-${s}`} type="button" aria-pressed={stat === s} onClick={() => setStat(s)}>
                {t[s]}
              </button>
            ))}
          </div>
        </div>
        <p className="verdict" data-lit={lit(1)}>
          {t.pick} <b>{best ? `${best.label[lang]}, ${best.ms.toFixed(2)} ms` : t.none}</b>
        </p>
        <div className="table-scroll" data-lit={lit(2)}>
          <table>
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
              {methods.map((m) => {
                const ok = m.detected === m.n && m[stat] <= tol
                return (
                  <tr key={m.id} className={best?.id === m.id ? 'best' : undefined}>
                    <th scope="row">{m.label[lang]}</th>
                    <td className="num">{detectPct(m)} %</td>
                    <td className="num">{m.median.toFixed(2)} mm</td>
                    <td className="num">{m.p95.toFixed(2)} mm</td>
                    <td className="num">{m.ms.toFixed(2)} ms</td>
                    <td className={ok ? 'num pass' : 'num fail'}>{ok ? t.yes : t.no}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="muted" data-lit={lit(3)}>
          {t.note}
        </p>
        <p className="muted">
          <a href="https://github.com/AungKaung1928/mujoco-cube-pose-cnn" lang="en">
            {t.source}
          </a>
        </p>
        <DetectEasy />
        <h2>{t.seedsTitle}</h2>
        <div className="table-scroll">
          <svg className="fu-plot" viewBox={`0 0 ${SW} ${SH}`} role="img" aria-label={t.seedsPlot}>
            <line className="fu-grid" x1={sx(S_LO)} x2={sx(S_HI)} y1={50} y2={50} />
            {[0.5, 0.6, 0.7, 0.8].map((mm) => (
              <text key={mm} className="kp-axis" x={sx(mm)} y={68} textAnchor="middle">
                {mm.toFixed(1)}
              </text>
            ))}
            <text className="kp-axis" x={sx(S_HI)} y={81} textAnchor="end">
              {t.seedsAxis}
            </text>
            <line className="gr-cut" x1={sx(BASELINE.median)} x2={sx(BASELINE.median)} y1={14} y2={56} />
            <text className="kp-axis" x={sx(BASELINE.median) + 6} y={22}>
              OpenCV
            </text>
            {SEEDS.map((r) => (
              <g key={r.seed}>
                <circle className="sr-dot" cx={sx(r.median)} cy={50} r={5} />
                <text className="kp-axis sr-name" x={sx(r.median)} y={38} textAnchor="middle">
                  {r.seed}
                </text>
              </g>
            ))}
          </svg>
        </div>
        <p className="muted">{t.seedsLegend}</p>
        <div className="table-scroll">
          <table className="fu-table">
            <thead>
              <tr>
                {t.seedCols.map((c, i) => (
                  <th key={c} scope="col" className={i ? 'num' : undefined}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SEEDS.map((r) => (
                <tr key={r.seed}>
                  <th scope="row" className="num">
                    {r.seed}
                  </th>
                  <td className="num">{r.median.toFixed(2)} mm</td>
                  <td className="num">{r.p95.toFixed(2)} mm</td>
                  <td className="num">{r.lead.toFixed(2)} mm</td>
                  <td className="num">
                    {r.leadCi[0].toFixed(2)}–{r.leadCi[1].toFixed(2)} mm
                  </td>
                  <td className="num">
                    {Math.round(r.closer * 100)} % {t.seedsOf}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{t.seedsNote}</p>
        <p className="muted">
          <a href="https://github.com/AungKaung1928/mujoco-cube-pose-cnn/blob/master/docs/SEEDS_PLAN.md" lang="en">
            {t.seedsSource}
          </a>
        </p>
      </section>
    </>
  )
}
