// Chapter: shrinking the detector (hard/val, 2000 images, 8992 objects; model time, batch 1, one x86 box, idle).
// src/data/int8/*.json are byte copies of mujoco-clutter-detect runs/*.json at INT8_SOURCE.commit; int8.test.ts pins
// their hashes. MB = bytes / 1e6. ms4 = null where the source has no 4-thread number.
// One number has no file: the classical 2.13 ms is docs/RESULTS.md text (the re-timing note there gives 1.80 ms in one process).
import base from '../data/int8/baseline_hard.json'
import p25 from '../data/int8/prune_25.json'
import p50 from '../data/int8/prune_50.json'
import qd from '../data/int8/quant_dynamic.json'
import qm from '../data/int8/quant_minmax.json'

export const INT8_SOURCE = {
  repo: 'AungKaung1928/mujoco-clutter-detect',
  commit: '3c75d1627853c60af987def0a89e08c305b470e6',
  sha256: {
    'baseline_hard.json': '9be66d2f1e70593e8ddceaf66ebdb214057e09bf9bf9c47a2159b35c1974c281',
    'prune_25.json': 'af36b8ed707d136c2e541e5d8b64483cd6052ccadabb3997becadc1090998d28',
    'prune_50.json': 'ea8213f490767b37cf553d2a433c709e2f5cfa03b525f7431e2310d50588128c',
    'quant_dynamic.json': '1cbb0d6056f2851f08e27bbfe3ff29e6b8071c1fabbbb4516f8783b82bb1135f',
    'quant_minmax.json': 'bbc2daac78478cbffd84c2e4f46bb5b98e4b34871aa74576a31d25bd0c61457c',
  },
}
const CLASSICAL_MS_RESULTS_MD = 2.13
const MB = (bytes: number) => bytes / 1e6

export interface Row {
  id: string
  label: { en: string; ja: string }
  map: number
  ms1: number
  ms4: number | null
  mb: number | null
}

export const rows: Row[] = [
  { id: 'classical', label: { en: 'Classical pipeline (background subtraction + watershed)', ja: '古典的パイプライン (背景差分 + watershed)' }, map: base['bgsub+ws'].mAP, ms1: CLASSICAL_MS_RESULTS_MD, ms4: null, mb: null },
  { id: 'fp32', label: { en: 'fp32 detector, ONNX Runtime', ja: 'fp32 検出器、ONNX Runtime' }, map: qm.ref.score.mAP, ms1: qm.ref.latency_ms['1t'], ms4: qm.ref.latency_ms['4t'], mb: MB(qm.ref.bytes) },
  { id: 'int8-static', label: { en: 'INT8 static (calibrated activations)', ja: 'INT8 静的 (活性値をキャリブレーション)' }, map: qm.score.mAP, ms1: qm.latency_ms['1t'], ms4: qm.latency_ms['4t'], mb: MB(qm.bytes) },
  { id: 'int8-dynamic', label: { en: 'INT8 dynamic (weights only)', ja: 'INT8 動的 (重みのみ)' }, map: qd.score.mAP, ms1: qd.latency_ms['1t'], ms4: qd.latency_ms['4t'], mb: MB(qd.bytes) },
  { id: 'prune25', label: { en: 'Pruned 25 % of channels, fine-tuned', ja: 'チャネル 25 % を枝刈り、再学習' }, map: p25.score.mAP, ms1: p25.latency_ms.onnxrt_1t, ms4: null, mb: MB(p25.bytes) },
  { id: 'prune50', label: { en: 'Pruned 50 % of channels, fine-tuned', ja: 'チャネル 50 % を枝刈り、再学習' }, map: p50.score.mAP, ms1: p50.latency_ms.onnxrt_1t, ms4: null, mb: MB(p50.bytes) },
  { id: 'prune50-int8', label: { en: 'Pruned 50 % + INT8', ja: '50 % 枝刈り + INT8' }, map: p50.int8.score.mAP, ms1: p50.int8.latency_ms.onnxrt_1t, ms4: null, mb: MB(p50.int8.bytes) },
]

export const source = {
  label: 'mujoco-clutter-detect runs/*.json (quantisation, pruning, timing); docs/RESULTS.md for the classical 2.13 ms',
  ref: 'https://github.com/AungKaung1928/mujoco-clutter-detect',
}

export const speedup = (a: Row, b: Row) => a.ms1 / b.ms1
