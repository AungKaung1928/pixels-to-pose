import { useState } from 'react'
import { CLASSES, IMAGES, MATCH_IOU, MODELS, SCORE, calls, facts, rowsOf } from './content/calls'
import type { Images, Model } from './content/calls'
import { useLang } from './i18n'

const n = (v: number) => v.toLocaleString('en')
const share = (a: number, b: number) => `${n(a)} (${Math.round((a / b) * 100)} %)`
const photo = calls('real', 'hard')
const P = facts(photo)
const S = facts(calls('sim', 'hard'))
const E = facts(calls('sim', 'easy'))
const X = facts(calls('real', 'texl'))
const N = {
  score: SCORE,
  iou: MATCH_IOU,
  dets: n(P.detections),
  box: n(P.called('box')),
  boxNothing: n(photo.table.nothing.box),
  cans: n(photo.objects.cylinder),
  cansFound: n(P.found('cylinder')),
  cansAsBox: n(photo.table.cylinder.box),
  simRight: n(S.right),
  simMatched: n(S.matched),
  texNothing: n(X.nothing),
  nothing: n(P.nothing),
  texCans: n(X.found('cylinder')),
  texCansRight: n(calls('real', 'texl').table.cylinder.cylinder),
  easyCyl: n(E.found('cylinder')),
  easyCylBox: n(calls('sim', 'easy').table.cylinder.box),
}

const T = {
  en: {
    title: 'Where the confident detections land',
    images: 'Images',
    imageNames: { real: 'Real photos', sim: 'Randomised renders' },
    model: 'Detector trained on',
    modelNames: { hard: 'Randomised', easy: 'Fixed look', texl: 'Label textures' },
    cols: ['The detection sits on', 'Called box', 'Called cylinder', 'Called sphere'],
    on: { box: 'a box', cylinder: 'a cylinder (a can, on the photos)', sphere: 'a sphere', ignored: 'an object that is not scored', nothing: 'no object' },
    dets: `Detections above ${N.score}`,
    right: 'On an object, right class',
    nothing: 'On no object',
    box: 'Called box',
    note: `Each detection scoring above ${N.score} is matched to the object it sits on at IoU ${N.iou}, with the class ignored, and then counted by what the detector called it. On the photos the randomised model makes ${N.dets} such detections and calls ${N.box} of them box; ${N.boxNothing} of those sit on no object. Of the ${N.cans} cans it finds ${N.cansFound}, and calls ${N.cansAsBox === N.cansFound ? 'every one' : N.cansAsBox} box. On its own renders the same model names ${N.simRight} of ${N.simMatched} found objects correctly. The fixed-look model shows the same habit with no photo involved: on randomised renders it calls ${N.easyCylBox} of the ${N.easyCyl} cylinders it finds box. Box is the class this detector falls back to when the look is unfamiliar. Why that class has not been measured. The detector trained again on printed-label textures (third button) puts ${N.texNothing} detections on no object instead of ${N.nothing} and finds ${N.texCans} of the cans, ${N.texCansRight} of them called cylinder.`,
    source: 'mujoco-clutter-detect runs/real_hope_confusion.json, real_hope_confusion_texl.json',
  },
  ja: {
    title: '確信度の高い検出はどこに出るか',
    images: '画像',
    imageNames: { real: '実写真', sim: 'ランダム化したレンダリング' },
    model: '検出器の学習データ',
    modelNames: { hard: 'ランダム化', easy: '固定の見た目', texl: 'ラベル風テクスチャ' },
    cols: ['検出が乗っている物', 'box と判定', 'cylinder と判定', 'sphere と判定'],
    on: { box: '箱', cylinder: '円柱 (写真では缶)', sphere: '球', ignored: '採点しない物体', nothing: '何もない所' },
    dets: `スコア ${N.score} より上の検出`,
    right: '物体の上で、クラスも正しい',
    nothing: '何もない所',
    box: 'box と判定',
    note: `スコアが ${N.score} より高い検出を、クラスを無視して IoU ${N.iou} でその下の物体に対応づけ、検出器が何と判定したかで数えます。写真では、ランダム化して学習したモデルの検出は ${N.dets} 個で、そのうち ${N.box} 個を box と判定します。その ${N.boxNothing} 個は何もない所にあります。缶は ${N.cans} 個のうち ${N.cansFound} 個しか見つからず、${N.cansAsBox === N.cansFound ? 'そのすべて' : `${N.cansAsBox} 個`}を box と判定します。自分のレンダリングでは、同じモデルは見つけた物体 ${N.simMatched} 個のうち ${N.simRight} 個のクラスを正しく答えます。見た目を固定して学習したモデルは、写真がなくても同じ癖を見せます。ランダム化したレンダリングでは、見つけた円柱 ${N.easyCyl} 個のうち ${N.easyCylBox} 個を box と判定します。見た目が見慣れないとき、この検出器は box に逃げます。なぜそのクラスなのかは、まだ測っていません。印刷ラベル風のテクスチャで学習し直した検出器 (3 つ目のボタン) では、何もない所の検出は ${N.nothing} 個から ${N.texNothing} 個に減り、缶は ${N.texCans} 個見つかって、そのうち ${N.texCansRight} 個を cylinder と判定します。`,
    source: 'mujoco-clutter-detect runs/real_hope_confusion.json, real_hope_confusion_texl.json',
  },
}

/** Chapter 6, third part: a count of the confident detections by what they sit on and what they were called. */
export function RealCalls() {
  const t = T[useLang()]
  const [images, setImages] = useState<Images>('real')
  const [model, setModel] = useState<Model>('hard')
  const c = calls(images, model)
  const f = facts(c)
  return (
    <>
      <h2>{t.title}</h2>
      <div className="controls">
        <div className="seg" role="group" aria-label={t.images}>
          {IMAGES.map((k) => (
            <button key={k} id={`calls-images-${k}`} type="button" aria-pressed={images === k} onClick={() => setImages(k)}>
              {t.imageNames[k]}
            </button>
          ))}
        </div>
        <span className="muted">{t.model}</span>
        <div className="seg" role="group" aria-label={t.model}>
          {MODELS.map((k) => (
            <button key={k} id={`calls-model-${k}`} type="button" aria-pressed={model === k} onClick={() => setModel(k)}>
              {t.modelNames[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="table-scroll">
        <table className="fu-table" id="calls-table">
          <thead>
            <tr>
              {t.cols.map((col, i) => (
                <th key={col} scope="col" className={i ? 'num' : undefined}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowsOf(c).map((on) => (
              <tr key={on}>
                <th scope="row">{t.on[on]}</th>
                {CLASSES.map((cls) => (
                  <td key={cls} className={on === cls && c.table[on][cls] > 0 ? 'num pass' : 'num'}>
                    {n(c.table[on][cls])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="readout" id="calls-readout">
        <div>
          <dt>{t.dets}</dt>
          <dd className="num">{n(f.detections)}</dd>
        </div>
        <div>
          <dt>{t.right}</dt>
          <dd className="num">{share(f.right, f.detections)}</dd>
        </div>
        <div>
          <dt>{t.nothing}</dt>
          <dd className="num">{share(f.nothing, f.detections)}</dd>
        </div>
        <div>
          <dt>{t.box}</dt>
          <dd className="num">{share(f.called('box'), f.detections)}</dd>
        </div>
      </dl>
      <p className="muted">{t.note}</p>
      <p className="muted">
        <a href="https://github.com/AungKaung1928/mujoco-clutter-detect" lang="en">
          {t.source}
        </a>
      </p>
    </>
  )
}
