import { DETAIL, DETAIL_N, detail } from './content/detail'
import { useLang } from './i18n'

const f0 = (v: number) => Math.round(v).toLocaleString('en')
const ratio = (a: number, b: number) => Math.round(a / b)
const [real, hard, aug, texl] = [detail('real'), detail('hard'), detail('hard_aug_photo'), detail('texl')]
const N = {
  n: DETAIL_N,
  real: f0(real.detail),
  hard: f0(hard.detail),
  bgReal: f0(real.background!),
  bgHard: f0(hard.background!),
  bgTimes: ratio(real.background!, hard.background!),
  objReal: f0(real.objects!),
  objHard: f0(hard.objects!),
  objTimes: (real.objects! / hard.objects!).toFixed(1),
  noiseReal: real.noise.toFixed(2),
  noiseAug: aug.noise.toFixed(2),
  aug: f0(aug.detail),
  texlObj: f0(texl.objects!),
  texlBg: f0(texl.background!),
}

const T = {
  en: {
    title: 'How different the pictures are',
    cols: ['Images', 'Fine detail', 'Inside object boxes', 'Outside them', 'Saturation', 'Noise σ'],
    sets: {
      real: 'Real photos',
      hard: 'Randomised renders',
      hard_aug_photo: 'Randomised renders + photometric augmentation',
      tex: 'Textured objects',
      texd: 'Textured objects + distractors',
      texl: 'Printed-label textures',
    },
    note: `Fine detail is the variance of the Laplacian, a number that grows with edges and texture (median over the images). The photos have ${N.real}, the randomised renders ${N.hard}. Most of that gap is the background: ${N.bgReal} against ${N.bgHard} outside the object boxes (${N.bgTimes} times), because the sim table is nearly flat, and ${N.objReal} against ${N.objHard} inside them (${N.objTimes} times). It is texture and not sensor noise: the photometric augmentation already matches the photos' noise (σ ${N.noiseAug} against ${N.noiseReal} grey levels) and still stops at ${N.aug}. The printed-label textures used for the retraining below lift the objects to ${N.texlObj} and leave the background at ${N.texlBg}. The larger gap is the background, yet the table above shows that removing the background barely helps the detector.`,
    caveat: `${N.n} fresh renders per row, measured before any training on them. Inside the boxes the number includes object outlines, not only texture.`,
    source: 'mujoco-clutter-detect runs/render_detail.json',
  },
  ja: {
    title: '画像はどれだけ違うか',
    cols: ['画像', '細かさ', '物体ボックスの内側', '外側', '彩度', 'ノイズ σ'],
    sets: {
      real: '実写真',
      hard: 'ランダム化したレンダリング',
      hard_aug_photo: 'ランダム化したレンダリング + 測光拡張',
      tex: 'テクスチャ付きの物体',
      texd: 'テクスチャ付きの物体 + 邪魔な物体',
      texl: '印刷ラベル風のテクスチャ',
    },
    note: `細かさはラプラシアンの分散で、エッジやテクスチャが多いほど大きくなります (画像ごとの値の中央値)。写真は ${N.real}、ランダム化したレンダリングは ${N.hard} です。この差の大部分は背景です。物体ボックスの外側は ${N.bgReal} 対 ${N.bgHard} (${N.bgTimes} 倍) で、シミュレーションのテーブルがほぼ平坦だからです。内側は ${N.objReal} 対 ${N.objHard} (${N.objTimes} 倍) です。原因はテクスチャで、センサーのノイズではありません。測光拡張は写真のノイズにすでに並んでいますが (σ ${N.noiseAug} 対 ${N.noiseReal} 階調)、細かさは ${N.aug} で止まります。下の再学習に使った印刷ラベル風のテクスチャは、物体を ${N.texlObj} まで上げ、背景は ${N.texlBg} のままです。差が大きいのは背景ですが、上の表のとおり、背景を取り除いても検出器はほとんど良くなりません。`,
    caveat: `各行は新しくレンダリングした ${N.n} 枚で、学習に使う前に測りました。ボックスの内側の値には、テクスチャだけでなく物体の輪郭も含まれます。`,
    source: 'mujoco-clutter-detect runs/render_detail.json',
  },
}

/** Chapter 6: image statistics of the photos against each sim look. */
export function RealDetail() {
  const t = T[useLang()]
  return (
    <>
      <h2>{t.title}</h2>
      <div className="table-scroll">
        <table className="fu-table" id="detail-table">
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
            {DETAIL.map((r) => (
              <tr key={r.id}>
                <th scope="row">{t.sets[r.id]}</th>
                <td className="num">{f0(r.detail)}</td>
                <td className="num">{r.objects === null ? '—' : f0(r.objects)}</td>
                <td className="num">{r.background === null ? '—' : f0(r.background)}</td>
                <td className="num">{f0(r.saturation)}</td>
                <td className="num">{r.noise.toFixed(2)}</td>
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
