// Chapter order is the reading order; every chapter list in the app is keyed by these ids.
export const CHAPTER_IDS = ['camera', 'detect', 'keypoints', 'map', 'peaks', 'real', 'int8', 'fusion', 'box', 'search', 'ground', 'augment'] as const
export type ChapterId = (typeof CHAPTER_IDS)[number]

// "#/<chapter>" opens that chapter; anything else (empty, "#/", unknown id) is the overview, returned as null.
export function parseRoute(hash: string): ChapterId | null {
  const id = hash.match(/^#\/([a-z0-9]+)$/)?.[1]
  return CHAPTER_IDS.find((c) => c === id) ?? null
}

// Previous / next chapter, or the overview past either end.
export function neighbours(open: ChapterId): [ChapterId | null, ChapterId | null] {
  const i = CHAPTER_IDS.indexOf(open)
  return [CHAPTER_IDS[i - 1] ?? null, CHAPTER_IDS[i + 1] ?? null]
}
