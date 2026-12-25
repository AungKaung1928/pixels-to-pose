// Chapter 6, "where the confident detections land". src/data/real_hope_confusion.json is a byte copy of
// mujoco-clutter-detect runs/real_hope_confusion.json (scripts/sources.json pins the commit): every detection above a
// score is matched, class ignored, at IoU 0.5 to the object it sits on, then counted by what it sits on and what the
// detector called it.
import raw from '../data/real_hope_confusion.json'
import texl from '../data/real_hope_confusion_texl.json'

export const CLASSES = ['box', 'cylinder', 'sphere'] as const
export type Cls = (typeof CLASSES)[number]
export const ON = [...CLASSES, 'ignored', 'nothing'] as const
export type On = (typeof ON)[number]
export const IMAGES = ['real', 'sim'] as const
export type Images = (typeof IMAGES)[number]
export const MODELS = ['hard', 'easy', 'texl'] as const // texl: trained again on renders with printed-label textures (its own file)
export type Model = (typeof MODELS)[number]

export const SCORE = 0.3
export const MATCH_IOU = raw.iou
type Cell = { objects: Record<Cls, number>; detections: number; table: Record<On, Record<Cls, number>> }
const KEY = { real: 'real', sim: 'sim_hard_val' } as const
export const calls = (images: Images, model: Model): Cell => {
  const key = `score>${SCORE}` as const
  if (model === 'texl') return texl[KEY[images]]['det_texl_none.pt'][key]
  return raw[KEY[images]][model === 'hard' ? 'det_hard_none.pt' : 'det_easy_none.pt'][key]
}
export const SAME_MATCHING = texl.iou === raw.iou && texl.k === raw.k

const sum = (v: number[]) => v.reduce((a, b) => a + b, 0)
/** Rows worth showing: object classes the image set has, and the ignored row only where something was ignored. */
export const rowsOf = (c: Cell): On[] => ON.filter((on) => (on === 'nothing' ? true : on === 'ignored' ? sum(Object.values(c.table.ignored)) > 0 : c.objects[on] > 0))
export const facts = (c: Cell) => {
  const found = (cls: Cls) => sum(Object.values(c.table[cls]))
  return {
    detections: c.detections,
    cells: sum(ON.flatMap((on) => Object.values(c.table[on]))),
    matched: sum(CLASSES.map(found)), // detections on a scored object
    right: sum(CLASSES.map((cls) => c.table[cls][cls])),
    nothing: sum(Object.values(c.table.nothing)),
    called: (cls: Cls) => sum(ON.map((on) => c.table[on][cls])),
    found,
  }
}
