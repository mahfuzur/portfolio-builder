// "Download your site": the visitor's own site, this design filled with their résumé, as a zip they can put online
// without a terminal. The zip is made in this browser (site-zip/pack.js), and that code is loaded on the first press.
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { onChange, readStored } from '../tryon'
import s from './gallery.module.css'

const HOST = 'https://app.netlify.com/drop'
const size = (bytes) => (bytes < 1e5 ? 'less than 0.1 MB' : `${(bytes / 1e6).toFixed(1)} MB`)

// hands the file to the browser, which saves it the way it saves any download
const save = (blob, name) => {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  // long enough for a slow device to have begun saving
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}

export default function SiteZip({ slug, design }) {
  const [person, setPerson] = useState(null) // { resume, name } when a résumé is kept in this browser
  const [busy, setBusy] = useState(false)
  const [made, setMade] = useState(null) // { size, count } of the last zip
  const [error, setError] = useState('')
  // counts up when the résumé changes or the page is left, so that a zip still in the making is not handed over
  const turn = useRef(0)

  useEffect(() => {
    const read = () => {
      turn.current++
      setPerson(readStored())
      setBusy(false)
      setMade(null)
      setError('')
    }
    read()
    const stop = onChange(read)
    return () => {
      turn.current++
      stop()
    }
  }, [])

  const photo = person?.resume.basics.image || ''
  const linked = /^https?:\/\//i.test(photo)
  // The name of a file on the person's own computer: the zip cannot hold it, and the site would ask for it in vain.
  const lost = photo && !linked && !/^data:image\//i.test(photo)
  const folder = `my-portfolio-${slug}`
  const download = async () => {
    if (busy) return
    const mine = ++turn.current
    setBusy(true)
    setMade(null)
    setError('')
    try {
      const { packSite } = await import('./site-zip/pack')
      const { resume } = person
      const { blob, count } = await packSite(slug, lost ? { ...resume, basics: { ...resume.basics, image: '' } } : resume)
      if (mine !== turn.current) return
      save(blob, `${folder}.zip`)
      setMade({ size: size(blob.size), count })
    } catch (e) {
      if (mine !== turn.current) return
      console.warn(e)
      setError(e?.message || 'unknown error')
    }
    setBusy(false)
  }

  return (
    <div className={s.zip}>
      <h3>Download your site</h3>
      <p>No terminal and no coding agent needed. You get this design filled with your résumé, as a zip that is ready to put online.</p>
      {person ? (
        <p>
          <b>Your whole résumé goes into the site’s code</b>, also the parts this design does not show, and every visitor of the site can read it there. Take out what should stay private first.{linked && ' Your photo is a link, so your site will load it from that address.'}
          {lost && ' Your photo is left out, because your résumé file only has its file name, not a web address or the picture itself.'}
        </p>
      ) : (
        <p>
          First add your résumé: press “Try with your résumé” at the top of <Link href="/">the home page</Link>, then come back here.
        </p>
      )}
      <div className={s.zipRow}>
        {/* not switched off while it works, because a button that is switched off loses the keyboard */}
        <button type="button" className={s.primary} onClick={download} disabled={!person} aria-disabled={busy || undefined}>
          Download the zip
        </button>
        {person && (
          <span>
            {design}, with the résumé of <b dir="auto">{person.name}</b>
          </span>
        )}
      </div>
      <p className={s.zipNote}>The zip is made in this browser. Your résumé is not uploaded.</p>
      <div role="status">
        {busy && <p>Making the zip…</p>}
        {made && (
          <p>
            Done: <b>{folder}.zip</b>, {made.size}, {made.count} files. It is with your downloads.
          </p>
        )}
        {error && (
          <p>
            <b>The zip could not be made.</b> Reload this page and try again, or use another way on this page. What went wrong: {error}
          </p>
        )}
      </div>
      {made && (
        <div className={s.zipSteps}>
          <h4>Put it online with Netlify</h4>
          <p>Do this on a computer: dragging a folder does not work well on a phone.</p>
          <ol>
            <li>Unzip the file, if your browser has not done so already. You get a folder with your site. It only works on a host, not by opening its files on your computer.</li>
            <li>
              Open{' '}
              <a href={HOST} target="_blank" rel="noreferrer">
                app.netlify.com/drop
              </a>{' '}
              and drop the folder there. Netlify puts it online and shows its address.
            </li>
            <li>Sign up or log in at Netlify within an hour, to keep the site. Until then a temporary password protects it, so others cannot open it.</li>
            <li>Check that your site is public before you send anyone its address. In newer Netlify accounts a new project starts as private, and then only you can open the site. If yours is private, make it public under “Project configuration”, “General”, “Visitor access”, “Project visibility”, and save.</li>
            <li>To change something later, make a new zip and drop its folder under “Production deploys” on your project’s page at Netlify.</li>
          </ol>
        </div>
      )}
    </div>
  )
}
