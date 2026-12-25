// A line in lit dots. It is real text in the Doto face, which draws round dots on a grid of ten to the em;
// the unlit dots behind it are a background on the same grid, so the two fall exactly on each other.
// Text the dot face has no letters for is set in Noto Sans, in the same amber, without a grid.
import { inDots } from './model'
import s from './scoreboard.module.css'

export default function Lit({ text, as: Tag = 'span', className = '', ...rest }) {
  return (
    <Tag className={`${inDots(text) ? s.lit : s.plain} ${className}`} dir="auto" {...rest}>
      {text}
    </Tag>
  )
}
