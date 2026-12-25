// Signwriter's capitals: Bungee with its own shade layer painted under it. The shade is drawn by the style sheet
// from the same word, so the text is on the page once.
import s from './letters.module.css'

const LATIN = /^[\u0020-\u024f\u1e00-\u1eff\u2000-\u206f]*$/

export default function Letters({ text }) {
  return String(text)
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => (
      <span key={i}>
        {i > 0 && ' '}
        <span className={LATIN.test(w) ? s.word : `${s.word} ${s.other}`} data-t={w}>
          {w}
        </span>
      </span>
    ))
}
