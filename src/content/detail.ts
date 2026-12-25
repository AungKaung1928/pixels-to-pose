// Chapter 6, "how different the pictures are". src/data/render_detail.json is a byte copy of mujoco-clutter-detect
// runs/render_detail.json (scripts/sources.json pins the commit): the same image statistics on the real photos and on
// 48 fresh renders of each sim look. Detail = variance of the Laplacian (median over images), a measure of fine
// structure; noise = Immerkaer's estimate of white-noise sigma in grey levels.
import raw from '../data/render_detail.json'

export const DETAIL_N = raw.n
export const SETS = ['real', 'hard', 'hard_aug_photo', 'tex', 'texd', 'texl'] as const
export type SetId = (typeof SETS)[number]
export interface DetailRow {
  id: SetId
  detail: number
  objects: number | null // detail inside the object boxes
  background: number | null // detail outside them
  saturation: number
  noise: number
}
const split = { real: raw.real_split, ...raw.split } as Partial<Record<SetId, { laplacian_var_objects_median: number; laplacian_var_background_median: number }>>
export const DETAIL: DetailRow[] = SETS.map((id) => {
  const s = id === 'real' ? raw.real : raw.sets[id]
  return { id, detail: s.laplacian_var_median, objects: split[id]?.laplacian_var_objects_median ?? null, background: split[id]?.laplacian_var_background_median ?? null, saturation: s.saturation_mean, noise: s.noise_sigma_median }
})
export const detail = (id: SetId) => DETAIL.find((r) => r.id === id)!
