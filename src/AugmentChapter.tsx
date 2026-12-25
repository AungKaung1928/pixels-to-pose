import { useState } from 'react'
import { BUDGET, CELLS, FACTS, LOOKS } from './content/augment'
import type { Look } from './content/augment'
import { useLang } from './i18n'

const f2 = (v: number) => v.toFixed(2)
const pc = (v: number) => Math.round(v * 100)
const N = {
  fixed: f2(FACTS.fixed),
  photo: f2(FACTS.photo),
  geom: f2(FACTS.geom),
  randomised: f2(FACTS.randomised),
  closed: pc(FACTS.closed),
  onTop: FACTS.onTop.toFixed(4),
  onTopTime: pc(FACTS.onTopTime),
  geomOnTop: FACTS.geomOnTop.toFixed(3),
  randomised4: FACTS.randomised.toFixed(4),
  geomRandomised: FACTS.geomRandomised.toFixed(4),
  back: FACTS.back.toFixed(3),
  forth: f2(FACTS.forth),
  found: pc(FACTS.foundFixed),
  images: BUDGET.images.toLocaleString('en'),
  epochs: BUDGET.epochs,
  seed: BUDGET.seed,
}

const T = {
  en: {
    eyebrow: 'Sim-to-real in miniature',
    title: 'Augment or randomise?',
    intro:
      'Two ways to make a detector survive a change of colours and light: perturb the finished training images (augmentation), or change the scene before it is rendered (domain randomisation). Eight detectors were trained with one budget and each was scored on both looks.',
    scored: 'Scored on',
    looks: { hard: 'Randomised renders', easy: 'Fixed-look renders' },
    chart: 'mAP@[.5:.95] of the eight detectors',
    train: { easy: 'Fixed look', hard: 'Randomised' },
    aug: { none: 'no augmentation', photo: 'photometric', geom: 'geometric', both: 'both' },
    legend: 'Teal: trained on randomised renders. Grey: trained on the fixed look.',
    closed: 'Gap closed by photometric augmentation',
    onTop: 'Photometric augmentation on top of randomisation',
    onTopTime: 'Training time for that',
    back: 'Randomised model on the fixed look',
    table: 'All eight',
    cols: ['Trained on', 'Augmentation', 'mAP, fixed look', 'mAP, randomised', 'Training, s'],
    note: `A detector trained on one fixed look scores ${N.fixed} when object colours, table shade and light are randomised, and it finds only ${N.found} % of the objects there. Photometric augmentation (brightness, contrast, channel gain, gamma, noise) brings that to ${N.photo}: ${N.closed} % of the way to the ${N.randomised} of training on randomised renders. It applies one brightness, contrast, gamma and gain per colour channel to every pixel of an image, plus a little noise per pixel, while the randomiser gives each object its own colour and moves the light. Geometric augmentation (flip, shift) moves it only to ${N.geom}: placement was never what differed. On top of randomisation, photometric augmentation adds ${N.onTop} for ${N.onTopTime} % more training time. Geometric augmentation adds ${N.geomOnTop} there (${N.randomised4} → ${N.geomRandomised} in the table): more than the 0.01 named below, on one seed. The other direction is nearly free: the randomised model loses ${N.back} on the fixed look, the fixed-look model loses ${N.forth} on the randomised one.`,
    caveat: `Simulated cluttered table. Every detector: ${N.images} training images, ${N.epochs} epochs, the same schedule, one training seed (${N.seed}), so differences of about 0.01 are not established. A smaller budget than the detectors of the other chapters.`,
    source: 'mujoco-clutter-detect runs/ablation.json',
  },
  ja: {
    eyebrow: '小さな sim-to-real',
    title: 'データ拡張か、ランダム化か',
    intro:
      '色や照明が変わっても検出器が動くようにする方法は 2 つあります。できあがった学習画像を加工する (データ拡張) か、レンダリングする前のシーンを変える (ドメインランダム化) かです。同じ予算で 8 つの検出器を学習し、それぞれを両方の見た目で採点しました。',
    scored: '採点に使う画像',
    looks: { hard: 'ランダム化したレンダリング', easy: '見た目が固定のレンダリング' },
    chart: '8 つの検出器の mAP@[.5:.95]',
    train: { easy: '固定の見た目', hard: 'ランダム化' },
    aug: { none: '拡張なし', photo: '測光', geom: '幾何', both: '両方' },
    legend: '青緑: ランダム化したレンダリングで学習。灰色: 固定の見た目で学習。',
    closed: '測光拡張で埋まった差',
    onTop: 'ランダム化に測光拡張を追加',
    onTopTime: 'そのための学習時間',
    back: 'ランダム化モデルを固定の見た目で採点',
    table: '8 つすべて',
    cols: ['学習データ', 'データ拡張', 'mAP (固定の見た目)', 'mAP (ランダム化)', '学習時間 (秒)'],
    note: `見た目を 1 つに固定して学習した検出器は、物体の色、テーブルの明るさ、照明をランダムにすると ${N.fixed} になり、そこでは物体の ${N.found} % しか見つけません。測光拡張 (明るさ、コントラスト、チャネルごとのゲイン、ガンマ、ノイズ) で ${N.photo} になります。ランダム化したレンダリングで学習したときの ${N.randomised} までの差の ${N.closed} % です。測光拡張は 1 枚の画像のすべての画素に同じ明るさ、コントラスト、ガンマ、チャネルごとのゲインをかけ、画素ごとには小さなノイズを足すだけですが、ランダム化は物体ごとに色を変え、照明の位置も動かします。幾何拡張 (左右反転、平行移動) では ${N.geom} までしか上がりません。配置はもともと違っていませんでした。ランダム化に測光拡張を足しても、増えるのは ${N.onTop} で、学習時間は ${N.onTopTime} % 延びます。幾何拡張はそこで ${N.geomOnTop} 増やします (表の ${N.randomised4} → ${N.geomRandomised})。下に書いた 0.01 より大きい差ですが、シードは 1 つです。逆方向はほとんど失いません。ランダム化モデルは固定の見た目で ${N.back} 下がるだけですが、固定の見た目のモデルはランダム化した側で ${N.forth} 下がります。`,
    caveat: `シミュレーションの散らかったテーブル。どの検出器も学習画像 ${N.images} 枚、${N.epochs} エポック、同じスケジュール、学習シードは 1 つ (${N.seed}) なので、0.01 程度の差は確かめられていません。他の章の検出器より小さい予算です。`,
    source: 'mujoco-clutter-detect runs/ablation.json',
  },
}

/** Chapter 12: augmentation against domain randomisation, eight detectors with one budget. */
export function AugmentChapter() {
  const lang = useLang()
  const t = T[lang]
  const [look, setLook] = useState<Look>('hard')
  return (
    <>
      <section className="intro">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </section>

      <section className="panel" aria-labelledby="aug-chart-h">
        <h2 id="aug-chart-h">{t.chart}</h2>
        <div className="controls">
          <div className="seg" role="group" aria-label={t.scored}>
            {[...LOOKS].reverse().map((k) => (
              <button key={k} id={`aug-look-${k}`} type="button" aria-pressed={look === k} onClick={() => setLook(k)}>
                {t.looks[k]}
              </button>
            ))}
          </div>
        </div>
        <ul className="bars" id="aug-bars">
          {CELLS.map((c) => (
            <li key={`${c.train}-${c.aug}-${look}`}>
              <span className="bar-label">
                {t.train[c.train]}, {t.aug[c.aug]}
              </span>
              <span className="bar-track">
                <span className={c.train === 'hard' ? 'bar win' : 'bar'} style={{ width: `${c.score[look] * 100}%` }} />
              </span>
              <span className="bar-value num">{c.score[look].toFixed(4)}</span>
            </li>
          ))}
        </ul>
        <p className="muted">{t.legend}</p>
        <dl className="readout">
          <div>
            <dt>{t.closed}</dt>
            <dd className="num">{N.closed} %</dd>
          </div>
          <div>
            <dt>{t.onTop}</dt>
            <dd className="num">+{N.onTop}</dd>
          </div>
          <div>
            <dt>{t.onTopTime}</dt>
            <dd className="num">+{N.onTopTime} %</dd>
          </div>
          <div>
            <dt>{t.back}</dt>
            <dd className="num">−{N.back}</dd>
          </div>
        </dl>
        <p className="muted">{t.note}</p>
      </section>

      <section className="panel" aria-labelledby="aug-table-h">
        <h2 id="aug-table-h">{t.table}</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {t.cols.map((c, i) => (
                  <th key={c} scope="col" className={i > 1 ? 'num' : undefined}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CELLS.map((c) => (
                <tr key={`${c.train}-${c.aug}`}>
                  <th scope="row">{t.train[c.train]}</th>
                  <td>{t.aug[c.aug]}</td>
                  <td className="num">{c.score.easy.toFixed(4)}</td>
                  <td className="num">{c.score.hard.toFixed(4)}</td>
                  <td className="num">{Math.round(c.trainS)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{t.caveat}</p>
        <p className="muted">
          <a href="https://github.com/AungKaung1928/mujoco-clutter-detect" lang="en">
            {t.source}
          </a>
        </p>
      </section>
    </>
  )
}
