import { useState } from 'react'
import { COUNTS, RETRAIN_CI, RETRAIN_TEXTURED, TEX_RENDERS, realGap, retrain, why } from './content/real'
import { Replay } from './components/Replay'
import { useAutoplay } from './lib/autoplay'
import { THRESHOLDS } from './lib/iou'
import { RealCalls } from './RealCalls'
import { RealDetail } from './RealDetail'
import { useLang } from './i18n'

const T = {
  en: {
    eyebrow: 'Sim to real',
    title: 'Same detector, real photos',
    intro:
      'The clutter detector was trained only on renders. Here it meets 50 labelled photos of toy groceries (HOPE): cans count as cylinders, cardboard packs as boxes. The photos are cropped to a centred square near the sim camera’s 45° view (42.5°, the full photo height) and resized to 192 px, and the real camera’s height and tilt are not the sim’s. Object size is not the difference: the labelled objects come out at a median 27.9 px, against about 28 px in the renders.',
    thr: 'IoU threshold',
    chart: (t: string) => `Average precision at IoU ${t}, renders against photos`,
    rows: {
      easy: 'Trained on one fixed look',
      hard: 'Trained with randomised colour, table and light',
    },
    sim: 'renders',
    real: 'photos',
    map: 'mAP@[.5:.95]',
    note: 'Randomisation is what makes the sim model robust inside the sim (0.18 → 0.91 on randomised renders). On photos both models are near zero at every threshold, and the randomised model finds only 9 % of objects at IoU 0.5 even when the class is ignored. Its boxes laid over a photo of another scene still hit 5 %, so about half of that is chance. Both detectors come from one training seed (0); the photos are a public dataset, not taken on a robot.',
    why: 'Why it fails: looks it never trained on',
    whyCols: ['Input to the randomised model', 'mAP@[.5:.95], class ignored'],
    whySim: (n: number) => `Renders (${n} per row)`,
    whyReal: (n: number) => `Photos (${n})`,
    whyRows: {
      hard: 'Plain objects, plain table, as in training',
      table: 'Plain objects, textured table',
      tex: 'Textured objects, textured table',
      texl: 'Printed-label-like objects, textured table',
      raw: 'As taken',
      grey: 'Background replaced by the sim’s grey',
      flat: 'Grey background, each object filled with its mean colour',
    },
    whyNote:
      'The model never saw a texture, and textures alone break it inside the sim, with no real image involved. There the textured table does most of the damage, and labels on the objects lower the score further. The photos behave differently: removing the background barely helps; flattening each object to one colour on top of that multiplies the score by five, and still leaves it far below the sim score, so piles and shapes matter too. The photo rows use the labels to edit the image: they are diagnostics, not fixes.',
    retrain: 'Trained again on textured renders',
    retrainCols: ['mAP@[.5:.95]', 'Plain-colour training', 'Textured training'],
    retrainRows: {
      agnostic: 'Photos, class ignored',
      perClass: 'Photos, class must match',
      plain: 'Plain-colour renders, class must match',
    },
    retrainNote: ([lo, hi]: string[], [s0, s1]: string[]) =>
      `Better, and still not usable. The gain in the first row is between ${lo} and ${hi} (95 %, whole photo scenes resampled). On textured renders the class-ignored score went from ${s0} to ${s1}, but the photos hardly followed, so most of the gap is something else. The new renders have textures on the table too, so this does not show which change helped. One training seed; the photos were scored once, under a rule written before the training.`,
    source: 'mujoco-clutter-detect docs/RESULTS.md Step 7 and runs/ap_by_iou.json, texture_shift.json, texture_shift_table.json, real_hope_gap.json, real_hope_texl.json, texture_shift_texl.json',
  },
  ja: {
    eyebrow: 'シミュレーションから実世界へ',
    title: '同じ検出器で実写真を見る',
    intro:
      'このクラッター検出器はレンダリング画像だけで学習しました。ここではおもちゃの食料品を写した 50 枚のラベル付き写真 (HOPE) で評価します。缶は円柱、紙箱は箱として数えます。写真はシミュレーションのカメラの 45° に近い中央の正方形 (写真の高さいっぱいの 42.5°) に切り出して 192 px に縮小します。実カメラの高さと傾きはシミュレーションと異なります。ただし物体の大きさは差ではありません。ラベル付き物体の中央値は 27.9 px で、レンダリング画像の約 28 px とほぼ同じです。',
    thr: 'IoU しきい値',
    chart: (t: string) => `IoU ${t} での平均適合率 (レンダリング画像と写真の比較)`,
    rows: {
      easy: '見た目を 1 つに固定して学習',
      hard: '色・テーブル・照明をランダム化して学習',
    },
    sim: 'レンダリング',
    real: '写真',
    map: 'mAP@[.5:.95]',
    note: 'ランダム化はシミュレーションの中では効きます (ランダム化したレンダリングで 0.18 → 0.91)。写真ではどちらのモデルもすべてのしきい値でほぼ 0 で、ランダム化したモデルでもクラスを無視した IoU 0.5 の再現率は 9 % です。同じ検出結果を別のシーンの写真に重ねても 5 % に達するので、その約半分は偶然です。どちらの検出器も学習シードは 1 つ (0) です。写真は公開データセットで、ロボットで撮影したものではありません。',
    why: '失敗の理由: 学習していない見た目',
    whyCols: ['ランダム化モデルへの入力', 'mAP@[.5:.95] (クラス無視)'],
    whySim: (n: number) => `レンダリング (各行 ${n} 枚)`,
    whyReal: (n: number) => `写真 (${n} 枚)`,
    whyRows: {
      hard: '物体もテーブルも単色 (学習時と同じ)',
      table: '物体は単色、テーブルにテクスチャ',
      tex: '物体にもテーブルにもテクスチャ',
      texl: '物体に印刷ラベル風、テーブルにもテクスチャ',
      raw: '撮影したまま',
      grey: '背景をシミュレーションの灰色に置換',
      flat: '灰色の背景、各物体を平均色で塗りつぶし',
    },
    whyNote:
      'このモデルはテクスチャを一度も見ていません。テクスチャだけで、実画像を使わなくてもシミュレーションの中で性能が崩れます。その大部分はテーブルのテクスチャによるもので、物体のラベルがさらにスコアを下げます。写真では様子が違い、背景を消してもほとんど改善しません。さらに各物体を 1 色に塗りつぶすとスコアは 5 倍になりますが、それでもシミュレーションのスコアよりはるかに低く、物体の重なりや形も影響しています。写真の行はラベルを使って画像を加工した診断であり、対策ではありません。',
    retrain: 'テクスチャ付きレンダリングで学習し直した結果',
    retrainCols: ['mAP@[.5:.95]', '単色で学習', 'テクスチャ付きで学習'],
    retrainRows: {
      agnostic: '写真、クラス無視',
      perClass: '写真、クラスも一致',
      plain: '単色のレンダリング、クラスも一致',
    },
    retrainNote: ([lo, hi]: string[], [s0, s1]: string[]) =>
      `改善しましたが、まだ実用にはなりません。1 行目の改善幅は ${lo} から ${hi} です (95 %、写真のシーン単位で再抽出)。テクスチャ付きレンダリングではクラス無視のスコアが ${s0} から ${s1} に上がりましたが、写真ではわずかしか上がらず、差の大部分は別の原因です。新しいレンダリングではテーブルにもテクスチャがあるため、どちらの変更が効いたかは分かりません。学習シードは 1 つです。写真での評価は、学習前に書いた判定ルールに従って 1 回だけ行いました。`,
    source: 'mujoco-clutter-detect docs/RESULTS.md Step 7 と runs/ap_by_iou.json、texture_shift.json、texture_shift_table.json、real_hope_gap.json、real_hope_texl.json、texture_shift_texl.json',
  },
}

export function RealChapter() {
  const t = T[useLang()]
  const [i, setI] = useState(0)
  // Sweeps the IoU threshold 0.50 -> 0.95 once on its own (lib/autoplay.ts) so the sim/real gap is seen moving.
  const replay = useAutoplay(i, setI, THRESHOLDS.length - 1, 900, 1200)
  const thr = THRESHOLDS[i].toFixed(2)
  return (
    <>
      <section className="intro">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </section>
      <section className="panel" aria-labelledby="real-h">
        <div className="controls">
          <label htmlFor="real-thr">
            {t.thr} <b className="num">{thr}</b>
            <input id="real-thr" type="range" min={0} max={9} step={1} value={i} onChange={(e) => setI(Number(e.target.value))} />
          </label>
          <Replay id="real-replay" replay={replay && (() => { setI(0); replay() })} />
        </div>
        <h2 id="real-h">{t.chart(thr)}</h2>
        {(['easy', 'hard'] as const).map((m) => (
          <div key={m} className="real-model">
            <h3>{t.rows[m]}</h3>
            <ul className="bars">
              {(['sim', 'real'] as const).map((k) => {
                const v = realGap[m][k][i]
                return (
                  <li key={k}>
                    <span className="bar-label">{t[k]}</span>
                    <span className="bar-track">
                      <span className={k === 'sim' ? 'bar win' : 'bar'} style={{ width: `${v * 100}%` }} />
                    </span>
                    <span className="bar-value num">{v.toFixed(4)}</span>
                  </li>
                )
              })}
            </ul>
            <p className="muted">
              {t.map}: {t.sim} <b className="num">{realGap[m].simMap.toFixed(4)}</b>, {t.real}{' '}
              <b className="num">{realGap[m].realMap.toFixed(4)}</b>
            </p>
          </div>
        ))}
        <p className="muted">{t.note}</p>
        <h2>{t.why}</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">{t.whyCols[0]}</th>
                <th scope="col" className="num">
                  {t.whyCols[1]}
                </th>
              </tr>
            </thead>
            {(['sim', 'real'] as const).map((k) => (
              <tbody key={k}>
                <tr>
                  <th scope="rowgroup" colSpan={2}>
                    {k === 'sim' ? t.whySim(TEX_RENDERS) : t.whyReal(COUNTS.real)}
                  </th>
                </tr>
                {why[k].map((r) => (
                  <tr key={r.id}>
                    <th scope="row">{t.whyRows[r.id]}</th>
                    <td className="num">{r.v.toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
        <p className="muted">{t.whyNote}</p>
        <RealCalls />
        <RealDetail />
        <h2>{t.retrain}</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {t.retrainCols.map((c, k) => (
                  <th key={c} scope="col" className={k ? 'num' : undefined}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {retrain.map((r) => (
                <tr key={r.id}>
                  <th scope="row">{t.retrainRows[r.id]}</th>
                  <td className="num">{r.before.toFixed(4)}</td>
                  <td className="num">{r.after.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{t.retrainNote(RETRAIN_CI, RETRAIN_TEXTURED)}</p>
        <p className="muted">
          <a href="https://github.com/AungKaung1928/mujoco-clutter-detect" lang="en">
            {t.source}
          </a>
        </p>
      </section>
    </>
  )
}
