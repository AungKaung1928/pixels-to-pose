import { useAutoplay } from '../lib/autoplay'
import { useLang } from '../i18n'

const T = {
  en: { step: 'Step', back: 'Previous step', next: 'Next step' },
  ja: { step: 'ステップ', back: '前のステップ', next: '次のステップ' },
}

// Walks the reader through a chapter's parts in order; the chapter marks the part for step i with data-lit.
// It plays on its own (lib/autoplay.ts): first move after 0.9 s, then one step per 2.5 s.
export function Steps({ texts, i, setI }: { texts: readonly string[]; i: number; setI: (i: number) => void }) {
  const t = T[useLang()]
  useAutoplay(i, setI, texts.length - 1, 900, 2500)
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
