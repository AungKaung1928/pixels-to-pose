import { EASY_N, EASY_ROWS, easyRow } from './content/easy'
import { useLang } from './i18n'

const mm = (v: number) => v.toFixed(2)
const N = {
  calibEasy: mm(easyRow('calib').easy.median),
  calibHard: mm(easyRow('calib').hard.median),
  cnnEasy: mm(easyRow('softargmax').easy.median),
  cnnHard: mm(easyRow('softargmax').hard.median),
  n: EASY_N.toLocaleString('en'),
}

const T = {
  en: {
    title: 'The easy case: one colour, one light',
    cols: ['Method', 'Fixed look, median', 'Fixed look, 95th', 'Randomised look, median', 'Randomised look, 95th'],
    names: { sat: 'OpenCV, saturation threshold', calib: 'OpenCV + one fitted scalar', softargmax: 'CNN, soft-argmax head' },
    note: `Everything above is the randomised look: random cube hue, light and table shade. Before any run, the plan said that with a fixed cube colour and a fixed light the colour-threshold baseline should win or tie. It does not: the CNN reaches ${N.cnnEasy} mm against ${N.calibEasy} mm. The OpenCV pipeline is the same on both looks (${N.calibEasy} and ${N.calibHard} mm), because its saturation rule never depended on the hue. The CNN is the one that pays for randomisation, ${N.cnnEasy} → ${N.cnnHard} mm, and it stays ahead.`,
    caveat: `Validation split, ${N.n} images per look. One network per look, each trained on its own look, training seed 0.`,
    source: 'mujoco-cube-pose-cnn runs/baseline_sat_easy, baseline_v2_easy, easy_softargmax (metrics.json)',
  },
  ja: {
    title: '簡単な場合: 色も照明も 1 つ',
    cols: ['手法', '固定の見た目、中央値', '固定の見た目、95 %点', 'ランダム化、中央値', 'ランダム化、95 %点'],
    names: { sat: 'OpenCV、彩度のしきい値', calib: 'OpenCV + フィットしたスカラー 1 つ', softargmax: 'CNN、soft-argmax ヘッド' },
    note: `ここまでの数値はすべてランダム化した見た目 (キューブの色相、照明、テーブルの明るさがランダム) のものです。計測の前に書いた計画では、キューブの色と照明を固定すれば、色のしきい値によるベースラインが勝つか並ぶはずでした。結果は違います。CNN は ${N.cnnEasy} mm、ベースラインは ${N.calibEasy} mm です。OpenCV のパイプラインはどちらの見た目でも同じです (${N.calibEasy} mm と ${N.calibHard} mm)。彩度のルールはもともと色相に依存していないからです。ランダム化の代償を払うのは CNN の方で、${N.cnnEasy} → ${N.cnnHard} mm になりますが、それでも上回ります。`,
    caveat: `検証データ、見た目ごとに ${N.n} 枚。ネットワークは見た目ごとに 1 つで、それぞれ自分の見た目で学習、学習シードは 0 です。`,
    source: 'mujoco-cube-pose-cnn runs/baseline_sat_easy、baseline_v2_easy、easy_softargmax (metrics.json)',
  },
}

/** Chapter 2: the same three methods on the fixed-look regime, next to the randomised one. */
export function DetectEasy() {
  const t = T[useLang()]
  return (
    <>
      <h2>{t.title}</h2>
      <div className="table-scroll">
        <table className="fu-table" id="easy-table">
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
            {EASY_ROWS.map((r) => (
              <tr key={r.id}>
                <th scope="row">{t.names[r.id]}</th>
                <td className="num">{mm(r.easy.median)} mm</td>
                <td className="num">{mm(r.easy.p95)} mm</td>
                <td className="num">{mm(r.hard.median)} mm</td>
                <td className="num">{mm(r.hard.p95)} mm</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">{t.note}</p>
      <p className="muted">{t.caveat}</p>
      <p className="muted">
        <a href="https://github.com/AungKaung1928/mujoco-cube-pose-cnn" lang="en">
          {t.source}
        </a>
      </p>
    </>
  )
}
