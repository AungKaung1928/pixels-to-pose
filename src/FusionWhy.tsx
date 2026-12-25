import { BANDS, BEST, UNMATCHED, WHY_DRIVE, at, band } from './content/pitchwhy'
import { useLang } from './i18n'

const pc = (v: number) => Math.round(v * 100)
const px = (v: number) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)} px`
const N = {
  s0: at(0).score.toFixed(2),
  sMinus: at(-1).score.toFixed(2),
  sPlus: at(1).score.toFixed(2),
  best: BEST.pitch.toFixed(0).replace('-', '−'),
  worseMinus: pc(at(-1).worse),
  worsePlus: pc(at(1).worse),
  far: UNMATCHED.px,
  farPoints: pc(UNMATCHED.points),
  farScore: pc(UNMATCHED.score),
  high: pc(band('high').share),
  highMinus: Math.abs(band('high').minus).toFixed(1),
  highPlus: band('high').plus.toFixed(1),
  drive: WHY_DRIVE.id,
  frames: WHY_DRIVE.frames,
}

const T = {
  en: {
    title: 'Why one direction of pitch is missed',
    cols: ['Height above the ground', 'Share of edge points', 'Distance change at −1°', 'Distance change at +1°'],
    bands: { low: 'Below 0.3 m', mid: '0.3 to 1.5 m', high: 'Above 1.5 m' },
    note: `The edge score is the mean distance from a LiDAR depth edge to the nearest edge in the image, so lower is better. On this drive it is ${N.s0} px with the true calibration, ${N.sPlus} px at +1° of pitch and ${N.sMinus} px at −1°: the wrong calibration scores better, and the lowest value of the sweep is at ${N.best}°. That is why −1° looks worse in only ${N.worseMinus} % of the frames and +1° in ${N.worsePlus} %. It is not a cropping effect: points that stay in the image at every pitch give the same curve. Two things bias the score. ${N.farPoints} % of the edge points are more than ${N.far} px from any image edge, so they have no real match, yet they make up ${N.farScore} % of the score. And the pull comes from high points: the ${N.high} % above 1.5 m get ${N.highMinus} px closer to an image edge at −1° and ${N.highPlus} px farther at +1°, while the lower points are best at 0°.`,
    caveat: `One drive (KITTI raw drive ${N.drive}, ${N.frames} frames). Which image edges the high points drift toward was not examined. The three changes to the score described above were attempts to fix the missed direction.`,
    source: 'camera-lidar-perception runs/pitch_diagnose.json',
  },
  ja: {
    title: 'ピッチの片方向を見逃す理由',
    cols: ['地面からの高さ', 'エッジ点の割合', '−1° での距離の変化', '+1° での距離の変化'],
    bands: { low: '0.3 m 未満', mid: '0.3〜1.5 m', high: '1.5 m より上' },
    note: `エッジスコアは、LiDAR の距離のエッジから画像の最も近いエッジまでの距離の平均なので、小さいほど良い値です。この走行では、正しいキャリブレーションで ${N.s0} px、ピッチ +1° で ${N.sPlus} px、−1° で ${N.sMinus} px になります。間違ったキャリブレーションの方がスコアが良く、掃引した範囲の最小値は ${N.best}° にあります。そのため −1° が悪く見えるフレームは ${N.worseMinus} % だけで、+1° は ${N.worsePlus} % です。画像の端で点が切れる影響ではありません。どのピッチでも画像内に残る点だけで計算しても同じ曲線になります。スコアを偏らせる要因は 2 つあります。エッジ点の ${N.farPoints} % は、どの画像エッジからも ${N.far} px より離れていて本当の対応先がないのに、スコアの ${N.farScore} % を占めます。そして偏りは高い点から来ます。1.5 m より上の ${N.high} % の点は、−1° で画像エッジに ${N.highMinus} px 近づき、+1° で ${N.highPlus} px 遠ざかります。低い点は 0° が最良です。`,
    caveat: `走行は 1 本 (KITTI raw ${N.drive}、${N.frames} フレーム)。高い点がどの画像エッジに寄っていくのかは調べていません。上で述べたスコアへの 3 つの変更は、見逃す方向を直そうとした試みです。`,
    source: 'camera-lidar-perception runs/pitch_diagnose.json',
  },
}

/** Chapter 8, last part: the edge score is biased toward −1° of pitch on the chapter's drive, and where that comes from. */
export function FusionWhy() {
  const t = T[useLang()]
  return (
    <section className="panel" aria-labelledby="fu-why-h">
      <h2 id="fu-why-h">{t.title}</h2>
      <div className="table-scroll">
        <table className="fu-table" id="fu-why">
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
            {BANDS.map((b) => (
              <tr key={b.id}>
                <th scope="row">{t.bands[b.id]}</th>
                <td className="num">{pc(b.share)} %</td>
                <td className="num">{px(b.minus)}</td>
                <td className="num">{px(b.plus)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">{t.note}</p>
      <p className="muted">{t.caveat}</p>
      <p className="muted">
        <a href="https://github.com/AungKaung1928/camera-lidar-perception" lang="en">
          {t.source}
        </a>
      </p>
    </section>
  )
}
