import css from './lantern.module.css'

// Everything here is a thin line drawing. Shapes marked `f` take a warm tone
// when their room is lit; parts marked `part` move a little when it opens.
const f = css.fill
const Part = ({ open, shut, at, children }) => (
  <g className={css.part} style={{ '--open': open, '--shut': shut, transformOrigin: at }}>
    {children}
  </g>
)

/* ---- a room of the house, 168 wide and 144 high, floor at 138 ---- */

const FURNITURE = {
  desk: (
    <>
      <path className={f} d="M28 98h104v5H28z" />
      <path d="M34 103v35M126 103v35" />
      <path className={f} d="M94 103h28v28H94z" />
      <path d="M94 117h28M106 110h4M106 124h4" />
      <path className={f} d="M44 98l5-9h26l5 9z" />
      <path d="M62 89v9M50 92h8M66 92h8" />
      <path d="M106 98v-3h14v3M113 95l-8-17 13-10" />
      <path className={f} d="M114 63l12 8-5 9-14-6z" />
      <path className={f} d="M52 118h26v4H52z" />
      <path d="M54 122v16M76 122v16M52 118v-10" />
    </>
  ),
  counter: (
    <>
      <path className={f} d="M20 90h126v6H20z" />
      <path className={f} d="M26 96h114v42H26z" />
      <path d="M54 96v42M83 96v42M112 96v42M26 104h114" />
      <path className={f} d="M32 66h32v24H32z" />
      <path d="M36 60h24v6H36zM37 72h22M38 78h4M46 78h4M54 78h4M38 84h4M46 84h4M54 84h4" />
      <path className={f} d="M76 90a10 10 0 0 1 20 0z" />
      <path d="M86 80v-4M83 76h6" />
      <path className={f} d="M108 72h12v18h-12zM124 76h12v14h-12z" />
      <path d="M107 72h14M123 76h14M108 79h12M124 82h12" />
    </>
  ),
  workbench: (
    <>
      <path className={f} d="M22 96h124v7H22z" />
      <path d="M32 103v35M136 103v35M32 126h104" />
      <path className={f} d="M52 114h22v12H52zM94 110h30v16H94z" />
      <path d="M94 117h30M60 114v-4h6v4" />
      <path className={f} d="M30 96V82h12v14z" />
      <path d="M42 88h12v-4h4v12h-4v-4H42M20 88h10" />
      <path className={f} d="M70 96l8-6h52l-6 6z" />
      <path d="M92 90c4-8 12-8 14-2" />
      <path d="M72 60h70M80 60v20M74 60v8h12v-8M102 60v5M95 65h26l-3 9H97zM132 60v22M129 82h6v-8h-6z" />
    </>
  ),
  table: (
    <>
      <path className={f} d="M20 102h128v5H20z" />
      <path d="M30 107v31M138 107v31" />
      <path className={f} d="M40 118h16v4H40zM76 118h16v4H76zM112 118h16v4h-16z" />
      <path d="M41 122v16M55 122v16M77 122v16M91 122v16M113 122v16M127 122v16" />
      <path className={f} d="M34 102l4-5h24l4 5zM104 102l4-5h22l4 5z" />
      <path className={f} d="M78 102V90h13v12z" />
      <path d="M91 93c6 0 6 6 0 6M81 86c-2-3 2-4 0-8M87 86c-2-3 2-4 0-8" />
      <path d="M84 14v28" />
      <path className={f} d="M68 54c0-16 32-16 32 0z" />
    </>
  ),
  easel: (
    <>
      <path d="M72 56v-8M56 138l14-90M90 138L74 48M73 104v34" />
      <path className={f} d="M40 58h64v44H40z" />
      <path d="M36 102h72v5H36zM46 94l14-18 10 10 9-14 18 22" />
      <circle cx="90" cy="70" r="4" />
      <path className={f} d="M118 114h26v5h-26z" />
      <path d="M121 119l-3 19M141 119l3 19M119 129h24" />
      <path className={f} d="M125 103h11v11h-11z" />
      <path d="M127 103l-4-13M131 103V87M134 103l4-11" />
    </>
  ),
  sink: (
    <>
      <path className={f} d="M22 94h124v5H22z" />
      <path className={f} d="M26 99h116v39H26z" />
      <path d="M96 99v39M66 118v20M36 118h60M104 106h30M104 116h30M104 126h30M61 124v5M71 124v5" />
      <path className={f} d="M40 94h50v18H40z" />
      <path d="M65 94V76c0-9 14-9 14 0v5M60 86h10M79 86v3" />
      <path className={f} d="M104 94V82h24v12z" />
      <path d="M102 82h28M116 82v-4M113 78h6M128 86h7v4h-7" />
      <path d="M24 60h50M32 60v6M31 66a7 7 0 1 0 2 0M52 60v8M46 68h12c0 10-12 10-12 0" />
    </>
  ),
}

// Small things for the wall: some hang left, some right.
const WALL = [
  <g key="window">
    <path className={f} d="M0 0h34v38H0z" />
    <path d="M17 0v38M0 19h34M-4 38h42" />
  </g>,
  <g key="shelf">
    <path d="M-2 30h40M2 30v6M34 30v6" />
    <path className={f} d="M2 30V14h6v16zM8 30V10h5v20zM13 30V16h6v14z" />
    <path d="M22 30l6-15 5 2-5 13" />
  </g>,
  <g key="picture">
    <path className={f} d="M2 6h32v26H2z" />
    <path d="M6 10h24v18H6zM8 26l7-9 5 5 4-4 5 8M18 6V0" />
  </g>,
  <g key="clock">
    <circle className={f} cx="18" cy="16" r="14" />
    <path d="M18 16V7M18 16l6 4M18 4v1M18 27v1M6 16h1M29 16h1" />
  </g>,
  <g key="plant">
    <path className={f} d="M10 26h18l-3 12H13z" />
    <path d="M6 38h26M19 26c0-12-4-18-12-20 0 8 4 14 12 16M19 22c2-10 6-14 13-15 0 8-5 13-13 15M19 18c-2-8 0-12 2-16" />
  </g>,
  <g key="calendar">
    <path className={f} d="M4 6h28v30H4z" />
    <path d="M4 14h28M11 3v6M25 3v6M10 20h3M17 20h3M24 20h3M10 26h3M17 26h3M24 26h3M10 32h3M17 32h3" />
  </g>,
]

// `seed` picks what hangs on the wall. Under the roof there is no wall to hang it on.
export function Furniture({ piece, seed, attic }) {
  const a = seed % WALL.length
  const b = (a + 1 + ((seed >>> 5) % (WALL.length - 1))) % WALL.length
  const low = piece === 'workbench' || piece === 'sink' || piece === 'table'
  return (
    <>
      {FURNITURE[piece]}
      {!attic && !low && (
        <>
          <g transform={`translate(${piece === 'easel' ? 110 : 34} 14)`}>{WALL[a]}</g>
          {piece !== 'easel' && <g transform="translate(92 14)">{WALL[b]}</g>}
        </>
      )}
      {!attic && low && piece !== 'table' && <g transform={`translate(${piece === 'sink' ? 96 : 26} ${piece === 'sink' ? 18 : 16})`}>{WALL[a]}</g>}
      {!attic && piece === 'table' && (
        <>
          <g transform="translate(24 40)">{WALL[a]}</g>
          <g transform="translate(110 40)">{WALL[b]}</g>
        </>
      )}
    </>
  )
}

/* ---- nine things on a shelf, 120 by 120, standing at 118 ---- */

export const OBJECTS = [
  // a jar of fireflies
  <>
    <path className={f} d="M40 46c-7 4-9 10-9 18v46c0 5 3 8 8 8h42c5 0 8-3 8-8V64c0-8-2-14-9-18Z" />
    <path d="M42 46v-8h36v8M38 66v36" />
    <Part at="82px 38px" open="translate(3px,-7px) rotate(20deg)">
      <rect className={f} x="38" y="27" width="44" height="11" rx="3" />
      <path d="M46 27v11M54 27v11M62 27v11M70 27v11" />
    </Part>
    <g className={css.spark}>
      <circle cx="50" cy="92" r="2.600" />
      <circle cx="68" cy="80" r="2.200" />
      <circle cx="58" cy="64" r="2.800" />
      <circle cx="76" cy="100" r="2" />
      <circle cx="70" cy="20" r="2.200" />
    </g>
  </>,
  // a chest with the key in it
  <>
    <path className={f} d="M20 72h80v46H20z" />
    <path d="M20 84h80M32 72v46M88 72v46" />
    <Part at="20px 72px" open="rotate(-26deg)">
      <path className={f} d="M20 72c0-18 8-28 22-28h36c14 0 22 10 22 28z" />
      <path d="M32 72c0-14 4-24 14-28M88 72c0-14-4-24-14-28" />
    </Part>
    <path d="M53 78h14v14H53zM60 86v12" />
    <circle cx="60" cy="104" r="6" />
    <path className={css.sparkLine} d="M60 62V46M44 64l-8-12M78 62l8-14" />
  </>,
  // a hand bell
  <>
    <Part at="60px 24px" open="rotate(13deg)">
      <path className={f} d="M55 14c0-5 10-5 10 0l-1 22h-8z" />
      <path className={f} d="M60 36c-17 0-20 16-22 38-1 14-6 20-11 25h66c-5-5-10-11-11-25-2-22-5-38-22-38z" />
      <path d="M36 88h48M27 99v6h66v-6" />
      <circle className={f} cx="60" cy="110" r="6" />
    </Part>
    <path className={css.sparkLine} d="M104 62c5 10 5 20 1 30M112 54c8 15 8 32 1 46M15 62c-5 10-5 20-1 30M7 54c-8 15-8 32-1 46" />
  </>,
  // a book that falls open
  <>
    <path d="M22 118h76M34 118l8-10h36l8 10" />
    <Part at="60px 108px" shut="scaleX(.3)" open="scaleX(1)">
      <path className={f} d="M60 48C48 38 28 37 12 42v62c16-5 36-4 48 6z" />
      <path d="M20 54c10-2 22-1 32 4M20 66c10-2 22-1 32 4M20 78c10-2 22-1 32 4M20 90c8-2 16-1 24 2" />
    </Part>
    <Part at="60px 108px" shut="scaleX(.3)" open="scaleX(1)">
      <path className={f} d="M60 48c12-10 32-11 48-6v62c-16-5-36-4-48 6z" />
      <path d="M100 54c-10-2-22-1-32 4M100 66c-10-2-22-1-32 4M100 78c-10-2-22-1-32 4M100 90c-8-2-16-1-24 2" />
    </Part>
  </>,
  // a lantern
  <>
    <circle cx="60" cy="16" r="9" />
    <path className={f} d="M32 48l28-23 28 23z" />
    <path className={f} d="M36 48h48v60H36zM30 108h60v10H30z" />
    <path className={css.sparkFlame} d="M60 62c10 12 12 20 8 28-3 6-13 6-16 0-4-8 2-16 8-28Z" />
    <path d="M52 108v-8h16v8" />
    <Part at="36px 78px" open="scaleX(.32)">
      <path d="M40 52h40v52H40zM60 52v52M40 78h40" />
    </Part>
  </>,
  // a teapot
  <>
    <path className={f} d="M32 80c0-17 12-25 29-25s29 8 29 25c0 16-9 30-19 34H51c-10-4-19-18-19-34z" />
    <path className={f} d="M34 92C20 92 20 74 12 64l8-4c7 6 8 14 13 14" />
    <path d="M89 68c20-6 22 28-5 30M48 114v4h26v-4" />
    <Part at="78px 56px" open="translate(3px,-8px) rotate(16deg)">
      <path className={f} d="M44 57c2-11 32-11 34 0z" />
      <circle cx="61" cy="44" r="4" />
    </Part>
    <path className={css.sparkLine} d="M14 54c-5-7 5-9 0-18M24 50c-4-6 4-8 0-15" />
  </>,
  // a mantel clock
  <>
    <path className={f} d="M24 112V66c0-24 14-40 36-40s36 16 36 40v46zM18 112h84v6H18z" />
    <circle cx="60" cy="64" r="24" />
    <path d="M60 44v4M60 80v4M40 64h4M76 64h4M60 64V50M60 64l10 7" />
    <Part at="44px 100px" open="scaleX(.3)">
      <path className={f} d="M44 94h32v14H44z" />
    </Part>
    <path className={css.sparkLine} d="M60 94v8" />
    <circle className={css.sparkFlame} cx="60" cy="103" r="3.400" />
  </>,
  // a vase, and something that flowers at night
  <>
    <path className={f} d="M49 74c-13 8-15 18-13 28 1 9 6 16 11 16h26c5 0 10-7 11-16 2-10 0-20-13-28v-8H49z" />
    <path d="M36 96c14 5 34 5 48 0M60 66V40M60 58c-10 0-15-5-17-12 9 0 15 4 17 12M60 62c9-1 14-6 16-13-9 0-14 5-16 13" />
    <Part at="60px 38px" shut="scale(.45,.8)" open="scale(1)">
      <path className={f} d="M60 40c-12-4-18-12-18-22 10 2 16 8 18 22zM60 40c12-4 18-12 18-22-10 2-16 8-18 22zM60 40c-8-10-8-22 0-32 8 10 8 22 0 32z" />
    </Part>
  </>,
  // a letter
  <>
    <Part at="60px 90px" open="translateY(-26px)">
      <path className={f} d="M24 62h72v44H24z" />
      <path d="M34 72h40M34 80h52M34 88h46" />
    </Part>
    <path className={css.pocket} d="M14 64l46 32 46-32v54H14z" />
    <path className={f} d="M14 64l46 32 46-32v54H14z" />
    <path d="M14 118l34-30M106 118L72 88" />
    <circle className={css.sparkFlame} cx="60" cy="97" r="6" />
  </>,
]

/* ---- whole rooms, seen from inside ---- */

const Candle = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle className={css.candleGlow} cy="-64" r="150" fill="url(#lh-glow)" stroke="none" />
    <path className={f} d="M-7 0v-46H7V0z" />
    <path d="M-20 0h40c0-7-5-9-10-9H-10c-5 0-10 2-10 9zM0-46v-7" />
    <path className={css.candleFlame} d="M0-82C10-69 11-60 7-54 4-50-4-50-7-54-11-60-6-68 0-82Z" />
  </g>
)

export const Hall = () => (
  <svg viewBox="0 0 560 520" className={css.interior}>
    <path d="M0 500h560" />
    <path className={f} d="M60 500V160a75 75 0 0 1 150 0v340z" />
    <path d="M60 160h150M135 160V85M135 160L82 107M135 160l53-53" />
    <path d="M70 168h130v332H70zM84 184h44v110H84zM142 184h44v110h-44zM84 330h44v150H84zM142 330h44v150h-44z" />
    <path className={f} d="M116 306h38v9h-38z" />
    <circle className={f} cx="190" cy="322" r="5" />
    <path className={f} d="M250 190h132v12H250z" />
    <path d="M268 202v12M300 202v10M332 202v12M364 202v8" />
    <path className={f} d="M300 212c-17 7-25 16-27 34l-7 96h68l-7-96c-2-18-10-27-27-34z" />
    <path d="M300 214v128M282 252l-6 66M318 252l6 66M306 244h1M306 266h1M306 288h1" />
    <path className={f} d="M345 224h40c0 5-40 5-40 0zM353 222c0-15 3-21 12-21s12 6 12 21z" />
    <path className={f} d="M256 500l-6-72h46l-6 72z" />
    <path d="M250 440h46M264 428l-6-94M282 428l8-86c1-11 13-9 12 1" />
    <path className={f} d="M400 384h132v8H400z" />
    <path className={f} d="M414 392h104v22H414z" />
    <path d="M414 414v86M518 414v86M414 470h104" />
    <circle cx="466" cy="403" r="3" />
    <ellipse className={f} cx="466" cy="236" rx="46" ry="64" />
    <ellipse cx="466" cy="236" rx="38" ry="56" />
    <path d="M446 214l22-26M448 236l34-42" />
    <path className={f} d="M494 384v-8h26v8zM498 376v-7h20v7z" />
    <Candle x={446} y={384} />
  </svg>
)

export const FirstRoom = () => (
  <svg viewBox="0 0 620 500" className={css.interior}>
    <path d="M0 480h620" />
    <path className={f} d="M52 66h136v172H52z" />
    <path d="M120 66v172M52 152h136M40 238h160M46 246h148" />
    <path className={css.moon} d="M166 88a18 18 0 1 0 8 30 22 22 0 0 1-8-30z" />
    <path d="M268 178h296M284 178v12M548 178v12" />
    <path className={f} d="M286 178v-62h18v62zM304 178v-76h14v76zM318 178v-54h20v54zM338 178v-70h15v70z" />
    <path d="M362 178l20-60 15 5-18 55M290 128h10M290 134h10M322 136h12M322 142h12" />
    <path className={f} d="M430 178c-14-12-14-40 10-40s24 28 10 40z" />
    <path d="M426 158c10 4 20 4 30 0M440 138v40M412 178h56" />
    <path className={f} d="M492 178v-46h40v46zM498 138h28v34h-28z" />
    <path className={f} d="M206 322h352v12H206z" />
    <path d="M224 334v146M540 334v146" />
    <path className={f} d="M430 334h96v106h-96z" />
    <path d="M430 388h96M470 360h16M470 414h16" />
    <path className={f} d="M96 400h92v10H96z" />
    <path d="M102 410v70M182 410v70M102 452h80M102 400V286M96 300h12M96 330h12M96 360h12" />
    <path className={f} d="M466 322v-14h70v14zM472 308v-12h58v12zM468 296v-13h54v13z" />
    <path d="M476 315h20M482 302h16M478 290h14" />
    <Candle x={418} y={322} />
    <path d="M252 322l16-12h96l16 12" />
    <g className={css.book} data-opens>
      <Part at="316px 310px" shut="scaleX(.55)" open="scaleX(1)">
        <path className={f} d="M316 252c-20-14-52-15-78-8v58c26-7 58-6 78 8z" />
        <path d="M250 260c18-3 36-1 54 6M250 272c18-3 36-1 54 6M250 284c18-3 36-1 54 6" />
      </Part>
      <Part at="316px 310px" shut="scaleX(.55)" open="scaleX(1)">
        <path className={f} d="M316 252c20-14 52-15 78-8v58c-26-7-58-6-78 8z" />
        <path d="M382 260c-18-3-36-1-54 6M382 272c-18-3-36-1-54 6M382 284c-18-3-36-1-54 6" />
      </Part>
    </g>
  </svg>
)

export const Fireside = () => (
  <svg viewBox="0 0 640 500" className={css.interior}>
    <path d="M0 480h640" />
    <circle className={css.candleGlow} cx="230" cy="420" r="260" fill="url(#lh-glow)" stroke="none" />
    <path className={f} d="M52 170h356v18H52z" />
    <path className={f} d="M74 188h312v292h-66V318c0-46-180-46-180 0v162H74z" />
    <path d="M60 480v-12h340v12M88 206h284M88 206v256M372 206v256" />
    <path d="M168 452h124M176 452v14M284 452v14M172 440v12M288 440v12" />
    <path className={f} d="M176 442c-6-8 0-14 8-13l92 12c4 1 4 9-2 9h-88c-5 0-8-4-10-8z" />
    <path className={css.fire} d="M230 340c18 30 48 44 40 78-4 18-20 26-40 26s-38-8-41-26c-3-20 12-28 16-46 6 6 10 10 12 18 10-14 14-30 13-50Z" />
    <path className={css.fireHeart} d="M231 384c10 16 22 22 18 40-3 12-9 16-19 16s-17-5-18-15c-1-10 7-16 9-24 3 3 5 5 6 9 4-8 5-16 4-26Z" />
    <path className={f} d="M196 170v-34c0-14 10-22 34-22s34 8 34 22v34z" />
    <circle cx="230" cy="142" r="16" />
    <path d="M230 142v-10M230 142l7 5" />
    <path className={f} d="M92 170v-30h12v30zM356 170v-22h12v22z" />
    <path d="M84 170h28M98 140v-6M348 170h28M362 148v-6M300 170v-26h26v26M306 144c0-10 14-10 14 0" />
    <path className={f} d="M488 404v-104c0-44 108-44 108 0v104z" />
    <path className={f} d="M470 460v-74c0-18 26-18 26 0v26h92v-26c0-18 26-18 26 0v74z" />
    <path d="M478 460v20M606 460v20M496 412v48M588 412v48M516 318h1M542 312h1M568 318h1M516 346h1M542 342h1M568 346h1" />
    <path className={f} d="M416 480l-7-40h50l-7 40z" />
    <path d="M411 452h46M418 440l24-10M428 440l26-6" />
  </svg>
)

/* ---- the porch, with hills behind it ---- */

export const Hills = () => (
  <svg className={css.hills} viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M0 250C160 190 300 236 450 210S760 120 960 170s300 30 480-10V420H0Z" fill="#141e2e" />
    <path d="M0 320C200 260 380 300 560 286S860 214 1040 236s260 50 400 22V420H0Z" fill="#0d1521" />
    <path d="M0 384C260 330 420 372 700 352s460-60 740-18V420H0Z" fill="#070b12" />
  </svg>
)

export const Porch = () => (
  <svg viewBox="0 0 520 620" className={`${css.interior} ${css.porch}`} aria-hidden="true">
    <circle className={css.candleGlow} cx="330" cy="196" r="260" fill="url(#lh-glow)" stroke="none" />
    <path className={css.wood} d="M0 24h520v22H0z" />
    <path className={css.wood} d="M150 46h26v534h-26z" />
    <path d="M176 128c42-6 62-30 68-82M176 112c30-6 46-26 50-66M144 60h38M144 566h38" />
    <path className={css.wood} d="M176 372h344v12H176zM176 540h344v10H176z" />
    <path d="M212 384v156M252 384v156M292 384v156M332 384v156M372 384v156M412 384v156M452 384v156M492 384v156" />
    <path className={css.wood} d="M90 580h430v14H90z" />
    <path d="M60 594v14h460M60 608H30v12" />
    <path d="M330 46v56" />
    <circle cx="330" cy="110" r="8" />
    <path className={f} d="M298 146l32-26 32 26z" />
    <path className={f} d="M303 146h54v78h-54zM296 224h68v11h-68z" />
    <path className={css.candleFlame} d="M330 164c13 16 15 26 10 36-4 8-16 8-20 0-5-10 2-20 10-36Z" />
    <path d="M321 224v-12h18v12" />
  </svg>
)

// One soft glow that every small flame shares.
export const Defs = () => (
  <svg width="0" height="0" className={css.defs} aria-hidden="true">
    <defs>
      <radialGradient id="lh-glow">
        <stop offset="0" stopColor="var(--ember)" stopOpacity=".5" />
        <stop offset=".35" stopColor="var(--ember)" stopOpacity=".17" />
        <stop offset=".7" stopColor="var(--ember)" stopOpacity=".04" />
        <stop offset="1" stopColor="var(--ember)" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="lh-room" cx=".5" cy=".62" r=".72">
        <stop offset="0" stopColor="var(--ember)" stopOpacity=".34" />
        <stop offset=".6" stopColor="var(--ember)" stopOpacity=".13" />
        <stop offset="1" stopColor="var(--ember)" stopOpacity=".05" />
      </radialGradient>
    </defs>
  </svg>
)
