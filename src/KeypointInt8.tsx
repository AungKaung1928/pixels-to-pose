import { CLASSICAL_MM, MECHANISM, SETUP, VARIANTS, variant } from './content/softint8'
import { rows } from './content/int8'
import { useLang } from './i18n'

const mm = (v: number) => v.toFixed(2)
const signed = (v: number) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`
const det = (id: string) => rows.find((r) => r.id === id)!.map
const N = {
  fp32: mm(variant('fp32').medianMm),
  all: mm(variant('all').medianMm),
  classical: mm(CLASSICAL_MM),
  bias: signed(variant('all').biasMm),
  softmax: mm(variant('softmax').medianMm),
  expect: mm(variant('expect').medianMm),
  head: mm(variant('head').medianMm),
  act16: mm(variant('act16').medianMm),
  act16Time: variant('act16').time.toFixed(1),
  ms0: SETUP.ms.fp32.toFixed(2),
  ms1: SETUP.ms.int8.toFixed(2),
  kb0: Math.round(variant('fp32').kb),
  kb1: Math.round(variant('all').kb),
  mechLogits: mm(MECHANISM[0].medianMm),
  mechMap: mm(MECHANISM[1].medianMm),
  mechBoth: mm(MECHANISM[2].medianMm),
  mechBias: signed(MECHANISM[2].biasMm),
  detLoss: (det('fp32') - det('int8-static')).toFixed(4),
  calib: SETUP.calib,
  val: SETUP.val.toLocaleString('en'),
  ort: SETUP.ort,
}

const T = {
  en: {
    title: 'The same network in 8-bit integers',
    cols: ['Kept in float', 'Median error', 'Radial bias', 'Time of fp32', 'Size'],
    names: {
      fp32: 'Everything (fp32)',
      all: 'Nothing (all INT8)',
      softmax: 'The softmax node alone',
      expect: 'The expectation alone (multiply, sum)',
      head: 'The whole soft-argmax',
      kp: 'Soft-argmax and the heatmap convolution',
      act16: 'Nothing, 16-bit activations',
    },
    note: `Chapter 7 quantises the detector for ${N.detLoss} mAP. The same recipe on this network moves the median error from ${N.fp32} to ${N.all} mm, worse than the hand-written baseline of chapter 2 (${N.classical} mm), and the radial bias to ${N.bias} mm: on average the estimates are pulled toward the image centre. Keeping the softmax alone in float changes nothing (${N.softmax} mm), the expectation alone gives ${N.expect} mm; the probability map has to stay float from the softmax through the sum (${N.head} mm). 16-bit activations confirm it (${N.act16} mm) but take ${N.act16Time} times the fp32 time. All of that for ${N.ms0} → ${N.ms1} ms and ${N.kb0} → ${N.kb1} KB, so this network stays fp32. What exactly goes wrong is not pinned down: rounding only the head to 8 bits in a simulation, with everything else in float, gives ${N.mechLogits} mm (the logits), ${N.mechMap} mm (the probability map) or ${N.mechBoth} mm (both) and a bias of ${N.mechBias} mm, far from the whole graph's ${N.all} mm and ${N.bias} mm.`,
    caveat: `Green: better than the chapter 2 baseline (${N.classical} mm). Static INT8 (QDQ, MinMax, per-channel), ${N.calib} training images for calibration, ${N.val} validation images, ONNX Runtime ${N.ort}, one thread. Each row's time is relative to fp32 timed in the same session. One training seed (0).`,
    source: 'mujoco-cube-pose-cnn runs/hard_softargmax/int8_report*.json, int8_mechanism.json',
  },
  ja: {
    title: '同じネットワークを 8 ビット整数にすると',
    cols: ['浮動小数点のまま残す部分', '誤差の中央値', '半径方向の偏り', 'fp32 に対する時間', 'サイズ'],
    names: {
      fp32: 'すべて (fp32)',
      all: 'なし (すべて INT8)',
      softmax: 'softmax ノードだけ',
      expect: '期待値の計算だけ (乗算と総和)',
      head: 'soft-argmax 全体',
      kp: 'soft-argmax とヒートマップの畳み込み',
      act16: 'なし、活性化は 16 ビット',
    },
    note: `第 7 章では検出器を量子化しても mAP は ${N.detLoss} しか下がりません。同じ方法をこのネットワークに使うと、誤差の中央値は ${N.fp32} mm から ${N.all} mm になり、第 2 章の手書きのベースライン (${N.classical} mm) より悪くなります。半径方向の偏りは ${N.bias} mm で、推定は平均して画像の中心側へ引かれます。softmax だけを浮動小数点に残しても変わらず (${N.softmax} mm)、期待値の計算だけなら ${N.expect} mm です。確率マップは softmax から総和まで浮動小数点のままにする必要があります (${N.head} mm)。活性化を 16 ビットにしても同じ結論 (${N.act16} mm) ですが、時間は fp32 の ${N.act16Time} 倍かかります。得られるのは ${N.ms0} → ${N.ms1} ms と ${N.kb0} → ${N.kb1} KB だけなので、このネットワークは fp32 のまま使います。何が起きているのかは、まだ特定できていません。ヘッドだけを 8 ビットに丸め、他はすべて浮動小数点のままにしたシミュレーションでは、${N.mechLogits} mm (ロジット)、${N.mechMap} mm (確率マップ)、${N.mechBoth} mm (両方)、偏りは ${N.mechBias} mm で、グラフ全体の ${N.all} mm と ${N.bias} mm には遠く及びません。`,
    caveat: `緑: 第 2 章のベースライン (${N.classical} mm) より良い行。静的 INT8 (QDQ、MinMax、チャネルごと)、キャリブレーションは学習画像 ${N.calib} 枚、検証画像 ${N.val} 枚、ONNX Runtime ${N.ort}、1 スレッド。各行の時間は、同じセッションで測った fp32 に対する比です。学習シードは 1 つ (0)。`,
    source: 'mujoco-cube-pose-cnn runs/hard_softargmax/int8_report*.json, int8_mechanism.json',
  },
}

/** Chapter 3, last part: static INT8 on the soft-argmax network, with different parts left in float. */
export function KeypointInt8() {
  const t = T[useLang()]
  return (
    <section className="panel" aria-labelledby="kp-int8-h">
      <h2 id="kp-int8-h">{t.title}</h2>
      <div className="table-scroll">
        <table className="fu-table" id="kp-int8">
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
            {VARIANTS.map((v) => (
              <tr key={v.id}>
                <th scope="row">{t.names[v.id]}</th>
                <td className={v.medianMm < CLASSICAL_MM ? 'num pass' : 'num'}>{v.medianMm.toFixed(3)} mm</td>
                <td className="num">{signed(v.biasMm)} mm</td>
                <td className="num">{Math.round(v.time * 100)} %</td>
                <td className="num">{Math.round(v.kb)} KB</td>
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
    </section>
  )
}
