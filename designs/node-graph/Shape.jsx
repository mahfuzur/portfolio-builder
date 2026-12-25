import s from './graph.module.css'

// The mark of a kind: a disc, a square, a diamond or a dot. `size` is its width from edge to edge.
export default function Shape({ kind, size = 16, pinned }) {
  return (
    <span className={s.shape} data-kind={kind} data-small={size < 24 || undefined} style={{ '--s': `${size}px` }} aria-hidden="true">
      {pinned && <i className={s.tack} />}
    </span>
  )
}
