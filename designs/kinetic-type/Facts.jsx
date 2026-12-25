import s from './kinetic.module.css'

// Long addresses may break after a slash, a dot or an at sign before they break inside a word.
export const Address = ({ text }) => (
  <bdi dir="ltr">
    {text.split(/(?<=[/@.])/).map((part, i) => (
      <span key={i}>
        {i > 0 && <wbr />}
        {part}
      </span>
    ))}
  </bdi>
)

// One fact under the word: a job, a project, a group of skills, a school, a link or a piece of the opening text.
export default function Fact({ fact }) {
  const { kind, title, url, lines, text, address } = fact
  if (kind === 'text') return <p dir="auto">{text}</p>
  if (kind === 'lead') {
    return (
      <p className={s.lead} dir="auto">
        {title}
      </p>
    )
  }
  const label = address ? <Address text={title} /> : title
  const Title = kind === 'project' ? 'h3' : 'p'
  return (
    <>
      {title && (
        <Title className={kind === 'link' ? s.big : s.title} dir="auto">
          {url ? (
            <a className={s.link} href={url}>
              {label}
            </a>
          ) : (
            label
          )}
        </Title>
      )}
      {lines.map((line, i) => (
        <p key={i} className={kind === 'project' ? s.cut : undefined} dir="auto">
          {line}
        </p>
      ))}
    </>
  )
}
