import { AP50, BY_VISIBLE, OBJECTS, PER_CLASS, SPREAD, WHOLE } from './content/hidden'
import type { Band } from './content/hidden'
import { useLang } from './i18n'

const f3 = (v: number) => v.toFixed(3)
const n = (v: number) => v.toLocaleString('en')
const hidden = BY_VISIBLE.find((b) => b.band === '0.0-0.5')!
const N = {
  classical: WHOLE.classical.toFixed(2),
  spreadC: SPREAD.classical.toFixed(2),
  spreadL: SPREAD.learned.toFixed(3),
  aware: AP50.aware.toFixed(2),
  agnostic: AP50.agnostic.toFixed(2),
  hiddenN: hidden.n,
  hiddenShare: ((hidden.n / OBJECTS) * 100).toFixed(1),
  hiddenC: f3(hidden.classical),
  hiddenL: f3(hidden.learned),
  objects: n(OBJECTS),
}

const T = {
  en: {
    title: 'What one number hides',
    cols: ['', 'Classical pipeline', 'Learned detector'],
    whole: 'mAP@[.5:.95], all objects',
    ap: (cls: string) => `AP, ${cls}`,
    bands: { '0.9-1.0': 'at least 90 % visible', '0.5-0.9': '50 to 90 % visible', '0.0-0.5': 'under 50 % visible' } as Record<Band, string>,
    recall: (band: string, count: string) => `Recall at IoU 0.5, ${band} (${count} objects)`,
    note: `The classical pipeline's ${N.classical} is an average over very different cases. Between its best and worst class there are ${N.spreadC} points of AP (the detector: ${N.spreadL}). Its boxes are mostly in the right place and the class on them is wrong: AP50 is ${N.agnostic} with the class ignored and ${N.aware} with it. And on objects that are more than half hidden its recall is ${N.hiddenC}: it does not get worse there, it stops, while the detector's recall there is ${N.hiddenL}. mAP hardly shows this, because only ${N.hiddenN} of the ${N.objects} objects (${N.hiddenShare} %) are that hidden.`,
    caveat: 'Same 2,000 validation images for both. Visibility is split by recall, not AP: a detection does not say how hidden it thinks its object is, so false positives cannot be assigned to a band. Recall is the mean of the three per-class recalls.',
    source: 'mujoco-clutter-detect runs/baseline_hard.json, runs/quant_minmax.json (fp32 reference)',
  },
  ja: {
    title: '1 つの数値が隠すもの',
    cols: ['', '古典的パイプライン', '学習した検出器'],
    whole: 'mAP@[.5:.95]、全物体',
    ap: (cls: string) => `AP (${cls})`,
    bands: { '0.9-1.0': '90 % 以上見えている', '0.5-0.9': '50〜90 % 見えている', '0.0-0.5': '見えているのは 50 % 未満' } as Record<Band, string>,
    recall: (band: string, count: string) => `IoU 0.5 での再現率、${band} (${count} 個)`,
    note: `古典的パイプラインの ${N.classical} は、まったく違う場合の平均です。最も良いクラスと最も悪いクラスの AP の差は ${N.spreadC} あります (検出器は ${N.spreadL})。ボックスの位置はほぼ合っていて、間違っているのはクラスです。AP50 はクラスを無視すると ${N.agnostic}、クラスを含めると ${N.aware} です。そして半分より多く隠れた物体では再現率が ${N.hiddenC} になります。悪くなるのではなく、そこで止まります。検出器の再現率はそこでも ${N.hiddenL} です。mAP にはほとんど現れません。そこまで隠れた物体は ${N.objects} 個のうち ${N.hiddenN} 個 (${N.hiddenShare} %) しかないからです。`,
    caveat: 'どちらも同じ検証画像 2,000 枚です。見え方による分類は AP ではなく再現率で行います。検出は、対象がどれだけ隠れているかを答えないので、誤検出をどの区分にも割り当てられないためです。再現率は 3 クラスそれぞれの再現率の平均です。',
    source: 'mujoco-clutter-detect runs/baseline_hard.json、runs/quant_minmax.json (fp32 の基準)',
  },
}

/** Chapter 4: the same two mAP numbers split by class and by how much of the object is visible. */
export function MapHidden() {
  const t = T[useLang()]
  return (
    <section className="panel" aria-labelledby="map-hidden-h">
      <h2 id="map-hidden-h">{t.title}</h2>
      <div className="table-scroll">
        <table className="fu-table" id="map-hidden">
          <thead>
            <tr>
              {t.cols.map((c, i) => (i ? <th key={c} scope="col" className="num">{c}</th> : <td key="corner" />))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">{t.whole}</th>
              <td className="num">{f3(WHOLE.classical)}</td>
              <td className="num">{f3(WHOLE.learned)}</td>
            </tr>
            {PER_CLASS.map((r) => (
              <tr key={r.cls}>
                <th scope="row">{t.ap(r.cls)}</th>
                <td className="num">{f3(r.classical)}</td>
                <td className="num">{f3(r.learned)}</td>
              </tr>
            ))}
            {BY_VISIBLE.map((r) => (
              <tr key={r.band}>
                <th scope="row">{t.recall(t.bands[r.band], n(r.n))}</th>
                <td className="num">{f3(r.classical)}</td>
                <td className="num">{f3(r.learned)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">{t.note}</p>
      <p className="muted">{t.caveat}</p>
      <p className="muted">
        <a href="https://github.com/AungKaung1928/mujoco-clutter-detect" lang="en">
          {t.source}
        </a>
      </p>
    </section>
  )
}
