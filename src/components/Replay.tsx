import { useLang } from '../i18n'

const LABEL = { en: 'Replay', ja: 'もう一度再生' }

// Starts a chapter's self-playing figure again from its opening value. Not drawn under reduced motion (replay = null).
export function Replay({ id, replay }: { id: string; replay: (() => void) | null }) {
  const lang = useLang()
  if (!replay) return null
  return (
    <span className="seg">
      <button id={id} type="button" onClick={replay}>
        {LABEL[lang]}
      </button>
    </span>
  )
}
