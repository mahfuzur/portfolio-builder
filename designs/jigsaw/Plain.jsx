// The page as it is exported: the finished picture as one column of completed clusters. It is what
// shows without scripts, and what everything else is measured against before the pieces are cut.
import { Scene } from './Scenes'
import { Words } from './Print'
import { hash } from './model'
import { PICTURES } from './Scenes'
import s from './plain.module.css'

function Panel({ tint, scene, tone = 0, seed, below, children, id }) {
  const picture = scene && (
    <div className={s.picture}>
      <Scene kind={scene} seed={seed} w={640} h={170} tone={tone} className={s.wide} />
    </div>
  )
  return (
    <section className={s.panel} style={{ '--tint': `var(--${tint})` }} id={id}>
      {!below && picture}
      {children}
      {below && picture}
    </section>
  )
}

const B = ({ type, data }) => <Words block={{ type, data }} live flow />

export default function Plain({ m }) {
  const seed = (id) => hash(`${m.name}/${id}`)
  const jobs = [...m.jobs, ...m.older]
  const projects = [...m.projects, ...m.moreProjects]
  const schools = [...m.schools, ...m.moreSchools]
  const skills = [...m.skills, ...m.moreSkills]
  return (
    <main className={s.column} dir={m.rtl ? 'rtl' : undefined}>
      <Panel tint="ink" scene="hillside" seed={seed('starter')} below>
        <B type="name" data={m} />
      </Panel>
      {m.contact.length > 0 && (
        <section className={s.label}>
          <h2>Contact</h2>
          <ul>
            {m.contact.map((c, i) => (
              <li key={i}>
                <b>{c.what}</b> <a href={c.url}>{c.text}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {m.about && (
        <Panel tint="teal">
          <B type="about" data={m.about} />
        </Panel>
      )}
      {jobs.length > 0 && (
        <Panel tint="coral" scene="desk" seed={seed('experience')}>
          <B type="heading" data={{ text: 'Experience' }} />
          {jobs.map((j) => (
            <div key={j.id} className={s.row}>
              <B type="role" data={{ ...j, said: true }} />
              {j.texts.length > 0 && <B type="done" data={j} />}
            </div>
          ))}
        </Panel>
      )}
      {projects.length > 0 && (
        <section className={s.group}>
          <h2 className={s.unseen}>Projects</h2>
          {projects.map((p, i) => (
            <Panel key={p.id} tint="mustard" scene={PICTURES[(m.seed + i) % 4]} tone={[1, 2, 0, 3][(i + (m.seed >> 4)) % 4]} seed={seed(p.id)}>
              <B type="project" data={p} />
            </Panel>
          ))}
        </section>
      )}
      {skills.length > 0 && (
        <section className={s.border}>
          <h2>Skills</h2>
          <ul>
            {skills.map((k, i) => (
              <li key={i} dir="auto">
                {k.name}
                {k.group && <small>{k.group}</small>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {schools.length > 0 && (
        <Panel tint="olive" scene="shelf" tone={3} seed={seed('education')} below>
          <B type="heading" data={{ text: 'Education' }} />
          {schools.map((e) => (
            <div key={e.id} className={s.row}>
              <B type="subject" data={e} />
              <B type="school" data={e} />
            </div>
          ))}
        </Panel>
      )}
      {m.notes.length > 0 && (
        <Panel tint="plum" scene="houses" seed={seed('notes')}>
          <B type="heading" data={{ text: m.notes.length > 1 ? 'Also in the picture' : m.notes[0].title }} />
          {m.notes.map((n) => (
            <B key={n.id} type="note" data={{ ...n, bare: m.notes.length === 1 }} />
          ))}
        </Panel>
      )}
    </main>
  )
}
