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

// The chapter's heatmap: an illustration (the real one is 48 x 48, stride 4 on a 192 px image).
// cells per side, blob width and score threshold in cells, first centre [x, y], opening separation of the two centres.
export const PEAK_GRID = { n: 12, sigma: 1, thr: 0.3, first: [4, 6] as [number, number], sep: 0.6 }
