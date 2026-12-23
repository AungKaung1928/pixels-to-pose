import table from '../data/table_position.json'
import texture from '../data/texture_shift.json'
import type { ChapterId } from '../lib/route'
import type { CameraData, StepId } from '../lib/pixelFall'

// The figure's data file is large, so the component loads it on its own; these are its types and the text beside it.
export interface Found {
  class: number
  score: number
  cell: number[]
  box: number[]
  xy_mm: number[]
  object: number // index into objects, -1 = no object there
  error_mm: number | null
}
export interface ShotData {
  image: string
  scores: string
  found: Found[]
}
export interface SceneData {
  val_index: number
  objects: { class: number; visible: number; box: number[]; xy_mm: number[] }[]
  plain: ShotData
  painted: ShotData
}
export interface Walkthrough {
  size: number
  stride: number
  threshold: number
  plane_z_mm: number
  camera: CameraData
  scenes: SceneData[]
}
export type Paint = 'plain' | 'painted'

export const PIXEL_FALL_SOURCE = { repo: 'AungKaung1928/mujoco-clutter-detect', commit: '79ec0103c18d8d24f1f3733daf4d5d21716dbae7', path: 'docs/RESULTS.md' }
const [open, , hidden] = table.by_visible_fraction
export const TABLE = {
  pictures: table.images,
  objects: table.objects,
  found: table.found,
  median: table.position.median_mm,
  open: open.median_mm,
  hidden: hidden.median_mm,
  perfect: table.position_from_labelled_boxes.median_mm,
}
export const PAINT_MAP = { pictures: texture.n, plain: texture.regimes.hard.mAP, painted: texture.regimes.tex.mAP }

/** Everything the text of a step needs, computed from the picture on screen. */
export interface Facts {
  pixels: number
  size: number
  stride: number
  cells: number
  threshold: number
  top: number // highest score in the picture
  objects: number
  peaks: number
  right: number // peaks on an object
  plane: number // mm
  worst: number // largest error, mm
  hidden: number // hidden share of that object, 0..1
}
export function facts(d: Walkthrough, s: SceneData, paint: Paint): Facts {
  const found = s[paint].found
  const right = found.filter((f) => f.object >= 0)
  const worst = right.reduce((a, b) => (b.error_mm! > a.error_mm! ? b : a))
  return {
    pixels: d.size * d.size, size: d.size, stride: d.stride, cells: (d.size / d.stride) ** 2, threshold: d.threshold,
    top: Math.max(...found.map((f) => f.score)), objects: s.objects.length, peaks: found.length, right: right.length,
    plane: d.plane_z_mm, worst: worst.error_mm!, hidden: 1 - s.objects[worst.object].visible,
  }
}

export interface StepText {
  name: string
  value: (f: Facts) => string
  unit: string
  text: (f: Facts, paint: Paint) => string
}
const HIDDEN = 0.1 // from this hidden share on, the text explains the error by what is hidden

export const STEP_TEXT: Record<'en' | 'ja', Record<StepId, StepText>> = {
  en: {
    picture: { name: 'Picture', value: (f) => f.pixels.toLocaleString('en'), unit: 'pixels',
      text: (f) => `One picture from a robot’s camera in simulation, ${f.size} × ${f.size}. These colours are all the network gets.` },
    cells: { name: 'Cells', value: (f) => f.cells.toLocaleString('en'), unit: 'cells',
      text: (f) => `Every ${f.stride} × ${f.stride} pixels share one cell. The network gives one answer per cell.` },
    scores: { name: 'Scores', value: (f) => f.top.toFixed(2), unit: 'highest score',
      text: (_, p) => p === 'plain'
        ? 'The answer is a score from 0 to 1: “the centre of an object is here”. The taller the tower, the surer the network.'
        : 'Same objects, same light, new paint. The network never trained on patterns, so towers also grow where nothing stands.' },
    peaks: { name: 'Peaks', value: (f) => String(f.peaks), unit: 'peaks',
      text: (f, p) => `Cut everything under ${f.threshold.toFixed(2)}. Then keep a cell only if no neighbour is higher.${p === 'painted' ? ` ${f.peaks} peaks for ${f.objects} objects.` : ''}` },
    boxes: { name: 'Boxes', value: (f) => `${f.right} / ${f.objects}`, unit: 'objects found',
      text: (f) => `At each peak the network also gives a width, a height and a small shift. That is the box.${f.peaks > f.right ? ` ${f.peaks - f.right} boxes match no object of their class.` : ''}` },
    camera: { name: 'Rays', value: () => '1', unit: 'ray per pixel',
      text: () => 'The robot’s camera took the picture from this point. A pixel is only a direction: a ray from the lens. It has no distance yet.' },
    fall: { name: 'Fall', value: (f) => `${f.plane.toFixed(0)} mm`, unit: 'above the table',
      text: () => 'So follow every ray down to one flat plane at the height of the objects’ middle. Tall objects smear away from the camera.' },
    check: { name: 'Check', value: (f) => `${f.worst.toFixed(1)} mm`, unit: 'largest error',
      text: (f, p) => p === 'painted'
        ? `Only ${f.right} of ${f.objects} objects are left to check, and the error counts only those. Over ${PAINT_MAP.pictures} new scenes per look, the detector’s mAP falls from ${PAINT_MAP.plain.toFixed(2)} plain to ${PAINT_MAP.painted.toFixed(2)} painted.`
        : f.hidden >= HIDDEN
        ? `The lower part of this object is hidden (${Math.round(f.hidden * 100)} % of it). Its box covers the rest, so the centre sits too high in the picture, and higher means farther away.`
        : 'This object is almost fully visible, so its box is good. What is left: one plane height stands for objects of different heights, and the middle of a box is not exactly the middle of an object.' },
  },
  ja: {
    picture: { name: '画像', value: (f) => f.pixels.toLocaleString('en'), unit: '画素',
      text: (f) => `シミュレーション上のロボットのカメラが撮った 1 枚の画像、${f.size} × ${f.size}。ネットワークが受け取るのはこの色だけです。` },
    cells: { name: 'セル', value: (f) => f.cells.toLocaleString('en'), unit: 'セル',
      text: (f) => `${f.stride} × ${f.stride} 画素が 1 つのセルになります。ネットワークはセルごとに 1 つ答えます。` },
    scores: { name: 'スコア', value: (f) => f.top.toFixed(2), unit: '最高スコア',
      text: (_, p) => p === 'plain'
        ? '答えは「ここに物体の中心がある」という 0 から 1 のスコアです。塔が高いほど、ネットワークの確信が強いことを表します。'
        : '物体も光も同じで、塗装だけを変えました。模様を学習していないため、何もない場所にも塔が立ちます。' },
    peaks: { name: 'ピーク', value: (f) => String(f.peaks), unit: '個のピーク',
      text: (f, p) => `${f.threshold.toFixed(2)} 未満を切り捨て、隣のどのセルよりも低くないセルだけを残します。${p === 'painted' ? `物体 ${f.objects} 個に対してピークは ${f.peaks} 個です。` : ''}` },
    boxes: { name: 'ボックス', value: (f) => `${f.right} / ${f.objects}`, unit: '検出できた物体',
      text: (f) => `ネットワークは各ピークで幅、高さ、小さなずれも出します。これがボックスになります。${f.peaks > f.right ? `${f.peaks - f.right} 個のボックスは、位置と形の種類がどの物体とも一致しません。` : ''}` },
    camera: { name: '光線', value: () => '1', unit: '画素ごとの光線',
      text: () => 'この画像は、ロボットのカメラがこの点から撮ったものです。画素が表すのは方向、つまりレンズから出る光線だけで、距離はまだ分かりません。' },
    fall: { name: '落下', value: (f) => `${f.plane.toFixed(0)} mm`, unit: 'テーブルからの高さ',
      text: () => 'そこで、すべての光線を物体の中ほどの高さの平面までたどります。背の高い物体はカメラから遠ざかる向きに伸びて写ります。' },
    check: { name: '確認', value: (f) => `${f.worst.toFixed(1)} mm`, unit: '最大の誤差',
      text: (f, p) => p === 'painted'
        ? `確認できる物体は ${f.objects} 個中 ${f.right} 個だけで、誤差もその分だけの値です。塗装ごとに新しい ${PAINT_MAP.pictures} シーンで測ると、検出器の mAP は無地の ${PAINT_MAP.plain.toFixed(2)} から模様ありの ${PAINT_MAP.painted.toFixed(2)} に下がります。`
        : f.hidden >= HIDDEN
        ? `この物体は下の部分が隠れています (全体の ${Math.round(f.hidden * 100)} %)。ボックスは残りだけを囲むので中心が画像の上にずれ、上にずれるほど遠い位置になります。`
        : 'この物体はほぼ全体が見えており、ボックスは正確です。残る誤差の原因は 2 つあります。高さの違う物体を 1 つの平面の高さで扱うことと、ボックスの中心と物体の中心が完全には一致しないことです。' },
  },
}

/** The chapter that explains a step, where one does. */
export const STEP_CHAPTER = (step: StepId, paint: Paint): ChapterId | null =>
  step === 'scores' && paint === 'painted' ? 'real' : (({ picture: 'camera', scores: 'detect', peaks: 'peaks' }) as Partial<Record<StepId, ChapterId>>)[step] ?? null
