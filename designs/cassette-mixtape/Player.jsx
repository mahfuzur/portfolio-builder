import Hand from './Hand'
import { Shell } from './Tape'
import s from './player.module.css'

const ICONS = {
  rewind: 'M11 5v14L2 12zM21 5v14l-9-7z',
  play: 'M6 4l14 8-14 8z',
  forward: 'M3 5l9 7-9 7zM13 5l9 7-9 7z',
  stop: 'M5 5h14v14H5z',
  flip: 'M4 10a8.5 8.5 0 0 1 15-2l2.4-1.6V13H15l2.3-2A5.8 5.8 0 0 0 7 10zM20 14a8.5 8.5 0 0 1-15 2l-2.4 1.6V11H9l-2.3 2A5.8 5.8 0 0 0 17 14z',
}

// A small top-loading player: the well under its clear lid, the counter, and five chunky keys.
export default function Player({ tape, deck, wellRef, sound, onSound, onStop }) {
  const { state, refs } = deck
  const side = tape?.sides[state.side]
  const track = side?.tracks[state.track]
  const flips = !tape || tape.sides.length > 1
  const keys = [
    ['rewind', 'Rewind', deck.rewind, state.key === 'rewind'],
    ['play', 'Play', deck.play, state.playing],
    ['forward', 'Forward', deck.forward, state.key === 'forward'],
    ['stop', state.playing || !tape ? 'Stop' : 'Eject', onStop, state.key === 'stop'],
    ['flip', 'Flip', () => deck.flip(), state.key === 'flip'],
  ]
  return (
    <section className={s.player} aria-label="Tape player" data-lid={state.lid ? 'up' : 'down'}>
      <div className={s.well} ref={wellRef}>
        <div className={s.floor}>
          <i />
          <i />
        </div>
        {tape && !state.gone && (
          <div className={s.seat} data-turning={state.turning || undefined}>
            <Shell tape={tape} letter={side.letter} reels={refs} />
          </div>
        )}
        <div className={s.lid} aria-hidden="true" />
      </div>

      <div className={s.top}>
        <div className={s.grille} aria-hidden="true" />
        <div className={s.dials}>
          <div className={s.counter} aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i}>
                <b ref={(el) => { refs.drums.current[i] = el }}>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, k) => (
                    <i key={k}>{d}</i>
                  ))}
                </b>
              </span>
            ))}
          </div>
          <span className={s.lamp} data-on={state.playing || undefined} />
          {onSound && (
            <button type="button" className={s.switch} role="switch" aria-checked={sound} onClick={onSound}>
              <span>Sound</span>
              <i />
            </button>
          )}
        </div>
      </div>

      <p className={s.strip} dir="auto">
        {tape && !state.gone ? (
          <>
            <b>
              {side.letter}
              {state.track + 1}
            </b>
            <span>
              <Hand>{track.hand}</Hand>
            </span>
          </>
        ) : (
          <span>{tape ? '' : 'pick a tape'}</span>
        )}
      </p>

      <div className={s.keys} role="group" aria-label="Keys" data-flips={flips || undefined}>
        {keys.map(([id, name, act, down]) =>
          id === 'flip' && !flips ? (
            <span key={id} className={s.plug} aria-hidden="true" />
          ) : (
            <button
              key={id}
              type="button"
              className={s.key}
              data-id={id}
              data-down={down || undefined}
              data-call={(id === 'flip' && state.ended && state.side === 0 && flips && tape) || undefined}
              aria-pressed={id === 'play' ? state.playing : undefined}
              aria-keyshortcuts={id === 'play' ? 'Space' : id === 'flip' ? 'F' : undefined}
              disabled={!tape}
              onClick={act}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={ICONS[id]} />
              </svg>
              <span>{name}</span>
            </button>
          )
        )}
      </div>
    </section>
  )
}
