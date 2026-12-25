import { DEFAULT } from './camera'
import { HEADS } from './keypoints'
import { DECODE_MS } from './peaks'
import { methods } from './detect'
import { rows, speedup } from './int8'
import { realGap } from './real'
import { FAR, HEADLINE, rowOf } from './fusion'
import { CARD, boxRow, pct } from './box'
import { CARD as SEARCH } from './search'
import { CARD as AUGMENT } from './augment'
import { CARD as GROUND } from './ground'
import { metresPerPixel } from '../lib/camera'
import { measured } from '../lib/iou'
import type { ChapterId } from '../lib/route'

// Every value is computed from the data the chapter itself shows; nothing here is typed by hand.
const row = (id: string) => rows.find((r) => r.id === id)!
export const shift7 = measured.find((m) => m.d === 7)!
const calibrated = methods.find((m) => m.id === 'calib')!.median
const learned = methods.find((m) => m.id === 'softargmax')!.median

export const VALUE: Record<ChapterId, string> = {
  camera: `${(metresPerPixel(DEFAULT.d, DEFAULT.fov, DEFAULT.res) * 1000).toFixed(2)} mm/px`,
  detect: `${calibrated.toFixed(2)} → ${learned.toFixed(2)} mm`,
  keypoints: `${HEADS[0].median.toFixed(2)} → ${HEADS[1].median.toFixed(2)} mm`,
  map: `${shift7.ap50.toFixed(2)} / ${shift7.map.toFixed(2)}`,
  peaks: `${DECODE_MS} ms`,
  real: `${realGap.hard.simMap.toFixed(2)} → ${realGap.hard.realMap.toFixed(3)}`,
  int8: `${speedup(row('fp32'), row('int8-static')).toFixed(1)}×`,
  fusion: `${rowOf('pitch', HEADLINE.rot).shift[FAR].toFixed(1)} px`,
  box: `${pct(boxRow(CARD.axis, CARD.size).kept[1])} %`,
  search: `${SEARCH.pitch} / ${SEARCH.n}`,
  ground: `${GROUND[0]}–${GROUND[1]}`,
  augment: `${AUGMENT[0]} → ${AUGMENT[1]}`,
}
