import { useEffect, useState } from 'react'
import { useLang } from '../i18n'

const T = {
  en: { step: 'Step', back: 'Previous step', next: 'Next step' },
  ja: { step: 'ステップ', back: '前のステップ', next: '次のステップ' },
}

// Walks the reader through a chapter's parts in order; the chapter marks the part for step i with data-lit.
// It plays on its own (first move after FIRST_MS, then one step per STEP_MS) until the reader presses any key or
// pointer, or reaches the last step. Reduced motion: no autoplay, step 1 stays as the still frame.
const FIRST_MS = 900
const STEP_MS = 2500
export function Steps({ texts, i, setI }: { texts: readonly string[]; i: number; setI: (i: number) => void }) {
  const t = T[useLang()]
  const [auto, setAuto] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (!auto || i >= texts.length - 1) return
    const stop = () => setAuto(false)
    const id = setTimeout(() => setI(i + 1), i === 0 ? FIRST_MS : STEP_MS)
    window.addEventListener('pointerdown', stop)
    window.addEventListener('keydown', stop)
    return () => {
      clearTimeout(id)
      window.removeEventListener('pointerdown', stop)
      window.removeEventListener('keydown', stop)
    }
  }, [auto, i, texts.length, setI])
  return (
    <div className="steps" role="group" aria-label={t.step}>
      <button id="step-back" type="button" aria-label={t.back} disabled={i === 0} onClick={() => setI(i - 1)}>
        ←
      </button>
      <p className="steps-text" aria-live="polite">
        <span className="steps-count">
          {t.step} {i + 1} / {texts.length}
        </span>{' '}
        {texts[i]}
      </p>
      <button id="step-next" type="button" aria-label={t.next} disabled={i === texts.length - 1} onClick={() => setI(i + 1)}>
        →
      </button>
    </div>
  )
}
