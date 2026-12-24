import checks from '../data/decode_checks.json'
import onnx from '../data/onnx.json'
// Decode time (max-pool, top-k, gather): src/data/onnx.json is a byte copy of mujoco-clutter-detect runs/onnx.json
// at DECODE_SOURCE.commit (decode_ms 0.1810), shown to 2 decimals; peaks.test.ts pins the hash.
export const DECODE_SOURCE = {
  repo: 'AungKaung1928/mujoco-clutter-detect',
  path: 'runs/onnx.json',
  commit: '3c75d1627853c60af987def0a89e08c305b470e6',
  sha256: '71f89d4ab886dbe3a813a8e8b8fe2a344724312e0532d33a83cd31e77236abf7',
}
export const DECODE_MS = Number(onnx.decode_ms.toFixed(2))

// Centre cells counted on the labels: byte copy of mujoco-clutter-detect runs/decode_checks.json (sources.json pins the commit).
// Pairs of validation objects that would break the 3 x 3 keep (same cell, or same class in neighbouring cells), and
// pairs of neighbouring kept peaks with exactly the same score in the fp32 and the static INT8 graph.
const val = checks.centre_cells.val
export const CELL_CHECK = {
  objects: val.objects,
  pairs: val.pairs_same_cell + val.pairs_neighbour_cell_same_class,
  tiesFp32: checks.graphs['detector.onnx']['tied_neighbour_pairs_above_0.02'],
  tiesInt8: checks.graphs['detector_int8_minmax.onnx']['tied_neighbour_pairs_above_0.02'],
}

// The chapter's heatmap: an illustration (the real one is 48 x 48, stride 4 on a 192 px image).
// cells per side, blob width and score threshold in cells, first centre [x, y], opening separation of the two centres.
export const PEAK_GRID = { n: 12, sigma: 1, thr: 0.3, first: [4, 6] as [number, number], sep: 0.6 }
