// The file tree: one folder with the person's name on it. Arrow keys move, Enter opens.
import { useRef, useState } from 'react'
import s from './editor.module.css'

export default function Tree({ name, files, active, seen, open, drawer, phone, onClose }) {
  const [unfolded, setUnfolded] = useState(true)
  const [focus, setFocus] = useState(null) // the item Tab lands on: the open file until the arrows move it
  const ref = useRef(null)
  const items = ['folder', ...(unfolded ? files.map((f) => f.id) : [])]
  const at = items.includes(focus) ? focus : items.includes(active) ? active : 'folder'

  const go = (id) => {
    setFocus(id)
    ref.current.querySelector(`[data-item="${id}"]`)?.focus()
  }
  const onKey = (e) => {
    if (e.key === 'Escape' && drawer) return onClose()
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const i = items.indexOf(at)
    const act = {
      ArrowDown: () => go(items[Math.min(items.length - 1, i + 1)]),
      ArrowUp: () => go(items[Math.max(0, i - 1)]),
      Home: () => go(items[0]),
      End: () => go(items.at(-1)),
      ArrowLeft: () => (at === 'folder' ? setUnfolded(false) : go('folder')),
      ArrowRight: () => at === 'folder' && (unfolded ? go(items[1]) : setUnfolded(true)),
      Enter: () => (at === 'folder' ? setUnfolded(!unfolded) : open(at)),
    }
    const run = act[e.key === ' ' ? 'Enter' : e.key]
    if (!run) return
    e.preventDefault()
    run()
  }

  return (
    <nav className={s.side} aria-label="Files" data-open={drawer || undefined} inert={phone && !drawer}>
      <button type="button" className={s.shut} onClick={onClose}>
        Close
      </button>
      <ul role="tree" aria-label="Files" ref={ref} onKeyDown={onKey}>
        <li role="treeitem" aria-expanded={unfolded} aria-label={name} data-item="folder" tabIndex={at === 'folder' ? 0 : -1} onFocus={(e) => e.target === e.currentTarget && setFocus('folder')}>
          <div className={s.folder} title={name} onClick={() => setUnfolded(!unfolded)}>
            <i aria-hidden="true" />
            <span>{name}</span>
          </div>
          {unfolded && (
            <ul role="group">
              {files.map((f) => (
                <li
                  key={f.id}
                  role="treeitem"
                  data-item={f.id}
                  data-file={f.id}
                  data-seen={seen.includes(f.id) || undefined}
                  aria-selected={f.id === active}
                  aria-label={`${f.name}, ${f.says}`}
                  tabIndex={at === f.id ? 0 : -1}
                  className={s.item}
                  onFocus={() => setFocus(f.id)}
                  onClick={() => open(f.id)}
                >
                  <i aria-hidden="true" />
                  <span>{f.name}</span>
                  <em>{f.count}</em>
                </li>
              ))}
            </ul>
          )}
        </li>
      </ul>
    </nav>
  )
}
