import { useEffect, useState } from 'react'
import { BoxChapter } from './BoxChapter'
import { CameraChapter } from './CameraChapter'
import { DetectChapter } from './DetectChapter'
import { FusionChapter } from './FusionChapter'
import { AugmentChapter } from './AugmentChapter'
import { GroundChapter } from './GroundChapter'
import { Int8Chapter } from './Int8Chapter'
import { KeypointChapter } from './KeypointChapter'
import { MapChapter } from './MapChapter'
import { PeakChapter } from './PeakChapter'
import { RealChapter } from './RealChapter'
import { SearchChapter } from './SearchChapter'
import { ChapterNav } from './components/ChapterNav'
import { Overview } from './components/Overview'
import { Pipeline } from './components/Pipeline'
import { LangContext, initialLang, saveLang } from './i18n'
import type { Lang } from './i18n'
import { CHAPTER_IDS, parseRoute } from './lib/route'
import type { ChapterId } from './lib/route'

const T = {
  en: {
    lang: 'Language',
    contents: 'Chapters',
    toc: {
      camera: 'How big is one pixel?',
      detect: 'Classical or learned?',
      keypoints: 'Ask for a coordinate',
      map: 'What mAP sees',
      peaks: 'Max-pool is the NMS',
      real: 'Same detector, real photos',
      int8: 'Shrink the detector',
      fusion: 'One degree off',
      box: 'What the box keeps',
      search: 'Find the error without labels',
      ground: 'Where is the ground?',
      augment: 'Augment or randomise?',
    },
  },
  ja: {
    lang: '表示言語',
    contents: '章',
    toc: {
      camera: '1 ピクセルの大きさ',
      detect: '古典的手法か、学習か',
      keypoints: '座標を出させる',
      map: 'mAP に見えるもの',
      peaks: 'Max-pool が NMS になる',
      real: '同じ検出器で実写真',
      int8: '検出器を小さくする',
      fusion: '1 度のずれ',
      box: 'ボックスに残る点',
      search: 'ラベルなしで誤差を探す',
      ground: '地面はどこか',
      augment: 'データ拡張か、ランダム化か',
    },
  },
}


const CHAPTERS: Record<ChapterId, () => React.JSX.Element> = {
  camera: CameraChapter,
  detect: DetectChapter,
  keypoints: KeypointChapter,
  map: MapChapter,
  peaks: PeakChapter,
  real: RealChapter,
  int8: Int8Chapter,
  fusion: FusionChapter,
  box: BoxChapter,
  search: SearchChapter,
  ground: GroundChapter,
  augment: AugmentChapter,
}

export default function App() {
  const [open, setOpen] = useState<ChapterId | null>(() => parseRoute(location.hash))
  useEffect(() => {
    const onHash = () => {
      setOpen(parseRoute(location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  // On a phone the contents list is one sideways row: keep the open chapter in view, also on first load.
  useEffect(() => {
    document.querySelector('.toc [aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [open])
  const Open = open ? CHAPTERS[open] : null
  // The chapter whose controls the reader has moved; its first-slider drag hint is hidden from then on.
  const [touched, setTouched] = useState<ChapterId | null>(null)
  const [lang, setLang] = useState<Lang>(initialLang)
  const t = T[lang]
  // Also on first load: a Japanese browser opens in Japanese, so <html lang> must follow before any click.
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  const pick = (l: Lang) => {
    setLang(l)
    saveLang(l)
  }
  return (
    <LangContext.Provider value={lang}>
      <div className="page">
        <header className="top">
          <p className="brand">Robot Perception</p>
          <span className="frame-count num" aria-hidden="true">
            {open ? String(CHAPTER_IDS.indexOf(open) + 1).padStart(2, '0') : '--'} / {String(CHAPTER_IDS.length).padStart(2, '0')}
          </span>
          <div className="lang" role="group" aria-label={t.lang}>
            {(['en', 'ja'] as const).map((l) => (
              <button key={l} id={`lang-${l}`} type="button" aria-pressed={lang === l} onClick={() => pick(l)}>
                {l === 'en' ? 'EN' : '日本語'}
              </button>
            ))}
          </div>
        </header>
        <nav aria-label={t.contents}>
          <ol className="toc">
            {CHAPTER_IDS.map((id) => (
              <li key={id}>
                <a href={`#/${id}`} aria-current={id === open ? 'page' : undefined}>
                  {t.toc[id]}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <main>
          {open && Open ? (
            <>
              <Pipeline open={open} title={t.toc[open]} />
              <div className="chapter" id={open} data-touched={touched === open || undefined} onInput={() => setTouched(open)}>
                <Open />
              </div>
              <ChapterNav open={open} labels={t.toc} />
            </>
          ) : (
            <Overview title={t.contents} labels={t.toc} />
          )}
        </main>
      </div>
    </LangContext.Provider>
  )
}
