import { CALIB, FP32, PERCENTILE, SAME_GRAPH, calib } from './content/calib'
import { useLang } from './i18n'

const f4 = (v: number) => v.toFixed(4)
const N = {
  fp32: f4(FP32.map),
  minmax: f4(calib('minmax').drop),
  percentile: f4(calib('percentile').drop),
  times: Math.round(calib('percentile').drop / calib('minmax').drop),
  box0: FP32.perClass[0].toFixed(3),
  box1: calib('percentile').perClass[0].toFixed(3),
  images: calib('minmax').images,
  pct: PERCENTILE,
}

const T = {
  en: {
    title: 'Does the calibration method matter?',
    cols: ['Range of each activation', 'mAP@[.5:.95]', 'Lost against fp32', 'AP, box', 'Graph file (SHA-256)'],
    names: { minmax: 'Smallest and largest value seen (MinMax)', entropy: 'Entropy search', percentile: `${N.pct}th percentile` },
    note: `Static INT8 needs a value range for every activation, taken from ${N.images} calibration images. Three ways of choosing it: the plain smallest and largest value, an entropy search for a tighter range, and a percentile clip. ${SAME_GRAPH ? 'MinMax and the entropy search write the same file, byte for byte: on this network the search keeps the full range everywhere.' : ''} The percentile clip loses ${N.percentile} against fp32 (${N.fp32}), ${N.times} times the ${N.minmax} of the others, almost all of it on the box class (${N.box0} → ${N.box1}). The simplest method is the one to use here.`,
    caveat: `Same validation images and fp32 reference as the table above. The percentile is set in the source repo's quantize.py. One training seed (0); one calibration set.`,
    source: 'mujoco-clutter-detect runs/quant_minmax.json, quant_entropy.json, quant_percentile.json',
  },
  ja: {
    title: 'キャリブレーション方法で変わるか',
    cols: ['各活性値の範囲の決め方', 'mAP@[.5:.95]', 'fp32 からの低下', 'AP (box)', 'グラフのファイル (SHA-256)'],
    names: { minmax: '見えた最小値と最大値 (MinMax)', entropy: 'エントロピー探索', percentile: `${N.pct} パーセンタイル` },
    note: `静的 INT8 では、すべての活性値に値の範囲が必要で、キャリブレーション画像 ${N.images} 枚から決めます。決め方は 3 つあります。見えた最小値と最大値をそのまま使う方法、より狭い範囲をエントロピーで探す方法、パーセンタイルで切る方法です。${SAME_GRAPH ? 'MinMax とエントロピー探索は、1 バイトも違わない同じファイルを出力します。このネットワークでは、探索はどこでも全範囲を残します。' : ''}パーセンタイルで切ると fp32 (${N.fp32}) から ${N.percentile} 下がり、他の方法の ${N.minmax} の ${N.times} 倍です。そのほとんどは box クラスです (${N.box0} → ${N.box1})。ここでは最も単純な方法を使えば十分です。`,
    caveat: `検証画像と fp32 の基準は上の表と同じです。パーセンタイルの値は元リポジトリの quantize.py で指定しています。学習シードは 1 つ (0)、キャリブレーション画像の組も 1 つです。`,
    source: 'mujoco-clutter-detect runs/quant_minmax.json、quant_entropy.json、quant_percentile.json',
  },
}

/** Chapter 7: three calibration methods for the same static INT8 recipe. */
export function Int8Calib() {
  const t = T[useLang()]
  return (
    <>
      <h2>{t.title}</h2>
      <div className="table-scroll">
        <table className="fu-table" id="calib-table">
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
            {CALIB.map((c) => (
              <tr key={c.id}>
                <th scope="row">{t.names[c.id]}</th>
                <td className="num">{f4(c.map)}</td>
                <td className="num">−{f4(c.drop)}</td>
                <td className="num">{c.perClass[0].toFixed(4)}</td>
                <td className="num">{c.sha.slice(0, 8)}…</td>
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
    </>
  )
}
