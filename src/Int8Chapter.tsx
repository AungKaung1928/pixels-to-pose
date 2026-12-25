import { useState } from 'react'
import { rows, source } from './content/int8'
import { PROFILE, ofFp32, prof, profile } from './content/profile'
import { Int8Calib } from './Int8Calib'
import { useLang } from './i18n'

const share = (v: number) => Math.round(v * 100)
const P = {
  conv: share(prof('fp32').convShare),
  pruneMacs: share(ofFp32('prune50', 'macs')),
  pruneMs: share(ofFp32('prune50', 'ms')),
  int8Ms: share(ofFp32('int8-static', 'ms')),
  images: PROFILE.images,
  ort: PROFILE.ort,
  load: PROFILE.load.toFixed(2),
}

const T = {
  en: {
    eyebrow: 'Edge deployment',
    title: 'Shrink the detector',
    intro:
      'A learned detector finds objects in clutter far better than a hand-written pipeline, but on one CPU thread it is slower. Quantising it to 8-bit integers wins the time back. Pruning channels is the other lever, and it costs more accuracy.',
    threads: 'CPU threads',
    one: '1 thread',
    four: '4 threads',
    chart: 'Model time per image, milliseconds',
    classical: 'Dashed line: classical pipeline, 2.13 ms. Teal bars are faster than it.',
    noValue: 'not measured',
    table: 'All variants',
    cols: ['Variant', 'mAP@[.5:.95]', 'ms, 1 thread', 'ms, 4 threads', 'MB'],
    profTitle: 'Where the time goes, one thread',
    profCols: ['Variant', 'ms per image', 'Time of fp32', 'Time in convolutions', 'Multiply-adds of fp32'],
    profNames: { fp32: 'fp32 detector', prune50: 'Pruned 50 % of channels', 'int8-static': 'INT8 static', 'int8-dynamic': 'INT8 dynamic' },
    profNote: `Profiled per operator: convolutions take ${P.conv} % of the fp32 detector’s time, so nothing else is worth tuning. Pruning half the channels leaves ${P.pruneMacs} % of the multiply-adds and still ${P.pruneMs} % of the time, because the narrower convolutions run less efficiently. Static INT8 keeps every channel and runs in ${P.int8Ms} % of the time. This is a separate session from the table above (${P.images} images, ONNX Runtime ${P.ort}, machine load ${P.load} while it ran), so its times differ a little. The profiler counts multiply-adds only for float convolutions.`,
    profSource: 'mujoco-clutter-detect runs/op_profile.json',
    caveat:
      'Simulated cluttered table, 2000 validation images, 8992 objects; one training seed (0), validation images rendered from a separate seed. Model time only, batch 1, one idle x86 CPU; decoding adds 0.18 ms. Not measured on a Jetson or any accelerator. The classical time comes from another session: timed together in one Python process, classical took 1.80 ms, INT8 1.56 ms as a model and 1.94 ms end to end, so in Python INT8 wins as a model but not end to end. With the same INT8 graph and the decode written in C++, INT8 end to end was under the classical pipeline in all six timing runs, by 0.5–7.8 %.',
  },
  ja: {
    eyebrow: 'エッジへの展開',
    title: '検出器を小さくする',
    intro:
      '学習した検出器は、手書きのパイプラインよりはるかによく散らかった物体を見つけますが、CPU 1 スレッドでは遅くなります。8 ビット整数への量子化でその時間を取り戻せます。もう 1 つの手段であるチャネルの枝刈りは、より多くの精度を失います。',
    threads: 'CPU スレッド数',
    one: '1 スレッド',
    four: '4 スレッド',
    chart: '画像 1 枚あたりのモデル時間 (ミリ秒)',
    classical: '破線: 古典的パイプライン 2.13 ms。青緑の棒はそれより速い構成です。',
    noValue: '未計測',
    table: 'すべての構成',
    cols: ['構成', 'mAP@[.5:.95]', 'ms (1 スレッド)', 'ms (4 スレッド)', 'MB'],
    profTitle: '時間の内訳 (1 スレッド)',
    profCols: ['構成', '画像 1 枚の ms', 'fp32 に対する時間', '畳み込みの時間', 'fp32 に対する積和演算'],
    profNames: { fp32: 'fp32 検出器', prune50: 'チャネル 50 % を枝刈り', 'int8-static': 'INT8 静的', 'int8-dynamic': 'INT8 動的' },
    profNote: `演算子ごとに計測すると、fp32 検出器の時間の ${P.conv} % は畳み込みです。他の部分を調整しても意味がありません。チャネルの半分を枝刈りすると、積和演算は ${P.pruneMacs} % に減りますが、時間は ${P.pruneMs} % 残ります。幅の狭い畳み込みは効率が落ちるためです。静的 INT8 はチャネルをすべて残したまま、${P.int8Ms} % の時間で動きます。これは上の表とは別のセッションでの計測 (画像 ${P.images} 枚、ONNX Runtime ${P.ort}、計測中のマシン負荷 ${P.load}) なので、時間は少し違います。プロファイラが積和演算を数えるのは、浮動小数点の畳み込みだけです。`,
    profSource: 'mujoco-clutter-detect runs/op_profile.json',
    caveat:
      'シミュレーションの散らかったテーブル、検証画像 2000 枚、物体 8992 個。学習シードは 1 つ (0)、検証画像は別のシードで生成しています。モデル時間のみ、バッチ 1、アイドル状態の x86 CPU 1 台。デコードに 0.18 ms 加わります。Jetson やアクセラレータでは計測していません。古典的手法の時間は別のセッションで計測したものです。1 つの Python プロセスで同時に計測すると、古典的手法 1.80 ms、INT8 はモデルのみで 1.56 ms、end-to-end で 1.94 ms でした。Python では INT8 はモデル単体では速いものの、end-to-end では古典的手法より遅くなります。同じ INT8 グラフでデコードを C++ で書くと、6 回の計測すべてで INT8 の end-to-end は古典的手法より速く、差は 0.5–7.8 % でした。',
  },
}

const MAX_MS = 4
const CLASSICAL_MS = rows.find((r) => r.id === 'classical')!.ms1

export function Int8Chapter() {
  const lang = useLang()
  const t = T[lang]
  const [four, setFour] = useState(false)
  const learned = rows.filter((r) => r.id !== 'classical')
  const pct = (ms: number) => `${(ms / MAX_MS) * 100}%`
  return (
    <>
    <section className="intro">
      <p className="eyebrow">{t.eyebrow}</p>
      <h1>{t.title}</h1>
      <p>{t.intro}</p>
    </section>

    <section className="panel" aria-labelledby="chart-h">
      <h2 id="chart-h">{t.chart}</h2>
      <div className="seg" role="group" aria-label={t.threads}>
        <button id="threads-1" type="button" aria-pressed={!four} onClick={() => setFour(false)}>
          {t.one}
        </button>
        <button id="threads-4" type="button" aria-pressed={four} onClick={() => setFour(true)}>
          {t.four}
        </button>
      </div>
      <ul className="bars">
        {learned.map((r) => {
          const ms = four ? r.ms4 : r.ms1
          return (
            <li key={r.id}>
              <span className="bar-label">{r.label[lang]}</span>
              <span className="bar-track">
                {!four && <span className="bar-ref" style={{ left: pct(CLASSICAL_MS) }} />}
                {ms !== null && <span className={ms < CLASSICAL_MS ? 'bar win' : 'bar'} style={{ width: pct(ms) }} />}
              </span>
              <span className="bar-value num">{ms === null ? t.noValue : `${ms.toFixed(2)} ms`}</span>
            </li>
          )
        })}
      </ul>
      {!four && <p className="muted">{t.classical}</p>}
    </section>

    <section className="panel" aria-labelledby="table-h">
      <h2 id="table-h">{t.table}</h2>
      <div className="table-scroll">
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
            {rows.map((r) => (
              <tr key={r.id}>
                <th scope="row">{r.label[lang]}</th>
                <td className="num">{r.map.toFixed(4)}</td>
                <td className="num">{r.ms1.toFixed(2)}</td>
                <td className="num">{r.ms4 === null ? '—' : r.ms4.toFixed(2)}</td>
                <td className="num">{r.mb === null ? '—' : r.mb.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">{t.caveat}</p>
      <p className="muted">
        <a href={source.ref} lang="en">
          {source.label}
        </a>
      </p>
      <Int8Calib />
      <h2>{t.profTitle}</h2>
      <div className="table-scroll">
        <table className="fu-table">
          <thead>
            <tr>
              {t.profCols.map((c, i) => (
                <th key={c} scope="col" className={i ? 'num' : undefined}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {profile.map((r) => (
              <tr key={r.id}>
                <th scope="row">{t.profNames[r.id]}</th>
                <td className="num">{r.ms.toFixed(2)}</td>
                <td className="num">{share(ofFp32(r.id, 'ms'))} %</td>
                <td className="num">{share(r.convShare)} %</td>
                <td className="num">{r.macs === null ? '—' : `${share(ofFp32(r.id, 'macs'))} %`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">{t.profNote}</p>
      <p className="muted">
        <a href={source.ref} lang="en">
          {t.profSource}
        </a>
      </p>
    </section>
    </>
  )
}
