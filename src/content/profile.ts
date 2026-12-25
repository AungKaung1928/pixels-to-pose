// Chapter 7, last part: where one thread's time goes, per operator. src/data/int8/op_profile.json is a byte copy of
// mujoco-clutter-detect runs/op_profile.json (scripts/sources.json pins the commit): ONNX Runtime's own profiler on
// 200 validation images. A separate session from the table above it, so its times differ a little.
import raw from '../data/int8/op_profile.json'

export const PROFILE = { images: Number(raw.images.match(/\d+/g)!.pop()), threads: raw.threads, ort: raw.ort, load: raw.load1 }
const GRAPHS = { fp32: 'detector.onnx', prune50: 'detector_pruned_50.onnx', 'int8-static': 'detector_int8_minmax.onnx', 'int8-dynamic': 'detector_int8_dynamic.onnx' } as const
export type ProfileId = keyof typeof GRAPHS
export interface ProfileRow {
  id: ProfileId
  ms: number // median time of one run
  convShare: number // share of the kernel time spent in convolution operators of any kind
  macs: number | null // multiply-adds the convolutions executed, where the profiler could count them
}
const isConv = (op: string) => /conv/i.test(op)
export const profile: ProfileRow[] = (Object.keys(GRAPHS) as ProfileId[]).map((id) => {
  const g = raw.graphs[GRAPHS[id]]
  const ops = Object.entries(g.by_op_ms as Record<string, number>)
  const total = ops.reduce((a, [, ms]) => a + ms, 0)
  return { id, ms: g.run_ms_median, convShare: ops.filter(([op]) => isConv(op)).reduce((a, [, ms]) => a + ms, 0) / total, macs: g.conv_macs_executed }
})
export const prof = (id: ProfileId) => profile.find((r) => r.id === id)!
/** A graph's value as a share of the fp32 graph's. */
export const ofFp32 = (id: ProfileId, key: 'ms' | 'macs') => prof(id)[key]! / prof('fp32')[key]!
