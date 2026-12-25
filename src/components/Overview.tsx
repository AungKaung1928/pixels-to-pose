import { chapterKind } from '../content/pipeline'
import { DEFAULT } from '../content/camera'
import { VALUE, shift7 } from '../content/overview'
import { HEADLINE } from '../content/fusion'
import { CARD } from '../content/box'
import { CARD as SEARCH, TOL } from '../content/search'
import { FACTS } from '../content/augment'
import { SCANS } from '../content/ground'
import { useLang } from '../i18n'
import { PixelFall } from './PixelFall'
import { Thumb } from './Thumb'
import { CHAPTER_IDS } from '../lib/route'
import type { ChapterId } from '../lib/route'


const TEXT = {
  en: {
    intro: 'Course 1, Pixels to Pose: seven steps from camera pixels to a scored pose, then four steps with a LiDAR and one on what goes into the training images. Each card shows one number, measured except the pixel size (chapter 1, a formula); open a chapter to change the setting behind it.',
    note: {
      camera: `width one pixel covers on the cube-centre plane ${DEFAULT.d} m from the lens, ${DEFAULT.res} px (pinhole formula)`,
      detect: 'median error: OpenCV with one fitted scalar → learned',
      keypoints: 'median error: flatten head → soft-argmax',
      map: `AP50 / mAP for a ${shift7.d} px box shift`,
      peaks: 'to decode peaks with a max-pool',
      real: 'mAP: renders → real photos',
      int8: 'faster with INT8, one CPU thread',
      fusion: `shift of far LiDAR points in the image for ${HEADLINE.rot}° of pitch error (real KITTI drive)`,
      box: `of a far object’s LiDAR points still land in its camera box at ${CARD.size}° of yaw error (real KITTI drive)`,
      search: `held-out drives where a label-free search found the pitch calibration within ${TOL.pitch}° (yaw within ${TOL.yaw}°: ${SEARCH.yaw} of ${SEARCH.n}; real KITTI drives)`,
      ground: `share of ground points on which a fixed height cut and a fitted plane agree (${SCANS.length} real KITTI LiDAR scans)`,
      augment: `mAP on randomised renders: fixed-look training, then with photometric augmentation (randomised training: ${FACTS.randomised.toFixed(2)})`,
    },
  },
  ja: {
    intro: 'コース 1「Pixels to Pose」: カメラの画素から評価済みの姿勢までの 7 ステップと、LiDAR を使う 4 ステップ、最後に学習画像の作り方の 1 ステップ。各カードは数値を 1 つ示します (第 1 章の画素サイズは式から計算、他は計測値)。章を開くと、その数値の設定を変えられます。',
    note: {
      camera: `レンズから ${DEFAULT.d} m のキューブ中心の平面で、${DEFAULT.res} px のとき 1 画素が覆う幅 (ピンホールの式)`,
      detect: '誤差の中央値: スカラー 1 つをフィットした OpenCV → 学習',
      keypoints: '誤差の中央値: flatten ヘッド → soft-argmax',
      map: `ボックスを ${shift7.d} px ずらしたときの AP50 / mAP`,
      peaks: 'max-pool でピークをデコードする時間',
      real: 'mAP: レンダリング → 実写真',
      int8: 'INT8 での高速化、CPU 1 スレッド',
      fusion: `ピッチが ${HEADLINE.rot}° ずれたとき、遠い LiDAR 点が画像上で動く量 (KITTI の実データ)`,
      box: `ヨーが ${CARD.size}° ずれたとき、遠い物体の LiDAR 点がカメラのボックスに残る割合 (KITTI の実データ)`,
      search: `ラベルなしの探索がピッチのキャリブレーションを ${TOL.pitch}° 以内で見つけた、未使用ドライブの数 (ヨーは ${TOL.yaw}° 以内が ${SEARCH.n} 本中 ${SEARCH.yaw} 本、KITTI の実データ)`,
      ground: `固定の高さの切り口と当てはめた平面で、地面の判定が一致する点の割合 (KITTI の実際の LiDAR スキャン ${SCANS.length} 本)`,
      augment: `ランダム化したレンダリングでの mAP: 固定の見た目で学習 → 測光拡張を追加 (ランダム化して学習: ${FACTS.randomised.toFixed(2)})`,
    },
  },
}

export function Overview({ title, labels }: { title: string; labels: Record<ChapterId, string> }) {
  const lang = useLang()
  const t = TEXT[lang]
  return (
    <section className="overview" id="overview">
      <PixelFall />
      <h2>{title}</h2>
      <p>{t.intro}</p>
      <ol className="ov-grid">
        {CHAPTER_IDS.map((id, i) => (
          <li key={id}>
            <a id={`card-${id}`} className={`ov-card k-${chapterKind(id)}`} href={`#/${id}`}>
              <Thumb id={id} />
              <span className="ov-index">{String(i + 1).padStart(2, '0')}</span>
              <span className="ov-title">{labels[id]}</span>
              <span className="ov-value num">{VALUE[id]}</span>
              <span className="ov-note">{t.note[id]}</span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  )
}
