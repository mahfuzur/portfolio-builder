// A demo that shows the visitor's own résumé when they gave one on the gallery, and the sample person otherwise.
// The page is built with the sample person. With a visitor's résumé, that built page is never shown and never
// started: it is hidden before the first paint and replaced by the design drawn afresh.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import DesignPage from './DesignPage'
import { KEY, onChange, readStored } from './tryon'

const STAGE = 'tryon-stage'
const WAIT = 'tryon-wait'

// Runs while the page is still being read, before anything is painted. If one of the page's scripts then fails,
// the built page is shown after all, because an example is better than an empty page.
const early = `(function(d){try{if(!localStorage.getItem('${KEY}'))return}catch(e){return}
var s=d.createElement('style'),t=d.title;s.id='${WAIT}';s.textContent='#${STAGE}{display:none!important}';d.head.appendChild(s);d.title='';
addEventListener('error',function(){if(s.isConnected){s.remove();d.title=t}},true)})(document)`

// Showing a photo from the résumé would ask another website for it, and so tell that website about the visit.
// Only a photo written into the file itself is kept.
const visitorResume = () => {
  const resume = readStored()?.resume
  if (!resume) return null
  const { image } = resume.basics
  return { ...resume, basics: { ...resume.basics, image: /^data:image\//i.test(image) ? image : '' } }
}

// Designs measure their text when they start. On a built page the fonts have been on their way since the page was
// read; a design drawn later would measure stand-in letters. So the fonts its text is set in are fetched first,
// for the letters the résumé uses, and waited for, but never longer than this many milliseconds.
const PATIENCE = 1500
const fontsReady = (resume) => {
  const letters = [...new Set(JSON.stringify(resume))].join('')
  const faces = new Set()
  for (const el of document.getElementById(STAGE).querySelectorAll('*')) {
    const { fontStyle, fontWeight, fontFamily } = getComputedStyle(el)
    faces.add(`${fontStyle} ${fontWeight} 16px ${fontFamily}`)
  }
  return Promise.race([Promise.allSettled([...faces].map((face) => document.fonts.load(face, letters))), new Promise((done) => setTimeout(done, PATIENCE))])
}

// A design may write what the visitor chose into the address. The part after "?" is sent to the server when the page
// is loaded again, and a choice can be a word of the résumé, so that part is left out while one is shown.
// The part after "#" is never sent. Returns a function that puts the browser's own way of writing back.
const keepAddressBare = () => {
  const { history, location } = window
  const { pushState, replaceState } = history
  const bare = (address) => {
    const url = new URL(address, location.href)
    url.search = ''
    return url.href
  }
  const wrap = (write) => (state, unused, address) => {
    // Next keeps the address a second time in the state, and goes by it when the Back button is used
    const clean = typeof state?.as === 'string' ? { ...state, as: state.as.replace(/\?[^#]*/, '') } : state
    return write.call(history, clean, unused, address === undefined || address === null ? address : bare(address))
  }
  history.pushState = wrap(pushState)
  history.replaceState = wrap(replaceState)
  if (location.search) history.replaceState(history.state, '', location.href)
  return () => {
    history.pushState = pushState
    history.replaceState = replaceState
  }
}

// Stands before the design, so its effects run before any of the design's own.
function Opening({ fresh, visitor }) {
  const done = useRef(false)
  useLayoutEffect(() => (visitor ? keepAddressBare() : undefined), [visitor])
  useLayoutEffect(() => {
    if (done.current) return
    done.current = true
    // the design measures itself when it starts, so it must be visible by then
    document.getElementById(WAIT)?.remove()
    if (!fresh) return
    // Some designs carry a small script that prepares their first look while the page is read. A browser does not
    // run a script that React adds later, so each is run here, in its own place in the page.
    for (const written of document.getElementById(STAGE).querySelectorAll('script:not([src]):not([type])')) {
      const run = document.createElement('script')
      run.textContent = written.textContent
      written.replaceWith(run)
      run.replaceWith(written)
    }
  }, [fresh])
  return null
}

export default function VisitorDemo({ design, resume }) {
  // turn counts the drawings: a new number draws the design from nothing
  const [view, setView] = useState(() => ({ turn: 0, visitor: visitorResume() }))
  const { turn, visitor } = view

  useEffect(() => {
    let latest = 0
    const draw = async () => {
      const mine = ++latest
      const next = visitorResume()
      await fontsReady(next || resume)
      // a newer résumé, or the end of the page, overtakes this one
      if (mine === latest) setView((v) => ({ turn: v.turn + 1, visitor: next }))
    }
    if (visitor) draw()
    const stop = onChange(draw)
    return () => {
      latest = -1
      stop()
    }
  }, [resume])

  // the wrapper takes no part in the layout
  const stage = { id: STAGE, style: { display: 'contents' } }
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: early }} />
      {turn === 0 && visitor ? (
        // the first drawing must match the built page; this leaves what the page holds alone, unread and hidden
        <div key={turn} {...stage} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: '' }} />
      ) : (
        <div key={turn} {...stage}>
          <Opening fresh={turn > 0} visitor={Boolean(visitor)} />
          <DesignPage design={design} resume={visitor || resume} />
        </div>
      )}
    </>
  )
}
