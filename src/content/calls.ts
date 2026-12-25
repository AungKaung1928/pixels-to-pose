// Chapter 6, "where the confident detections land". src/data/real_hope_confusion.json is a byte copy of
// mujoco-clutter-detect runs/real_hope_confusion.json (scripts/sources.json pins the commit): every detection above a
// score is matched, class ignored, at IoU 0.5 to the object it sits on, then counted by what it sits on and what the
// detector called it.
import raw from '../data/real_hope_confusion.json'

export const CLASSES = ['box', 'cylinder', 'sphere'] as const
export type Cls = (typeof CLASSES)[number]
export const ON = [...CLASSES, 'ignored', 'nothing'] as const
export type On = (typeof ON)[number]
export const IMAGES = ['real', 'sim'] as const
export type Images = (typeof IMAGES)[number]
export const MODELS = ['hard', 'easy'] as const
export type Model = (typeof MODELS)[number]

export const SCORE = 0.3
export const MATCH_IOU = raw.iou
type Cell = { objects: Record<Cls, number>; detections: number; table: Record<On, Record<Cls, number>> }
const FILE = { real: raw.real, sim: raw.sim_hard_val }
const CKPT = { hard: 'det_hard_none.pt', easy: 'det_easy_none.pt' } as const
export const calls = (images: Images, model: Model): Cell => FILE[images][CKPT[model]][`score>${SCORE}`]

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
