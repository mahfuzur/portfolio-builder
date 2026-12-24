// A plain list of the built designs. The real gallery replaces this page.
import Head from 'next/head'
import Link from 'next/link'
import { DESIGNS } from '../../designs'
import s from '../styles/home.module.css'

export default function Home() {
  return (
    <>
      <Head>
        <title>Portfolio Builder</title>
        <meta name="description" content="Open-source portfolio designs. Pick one, fill it with your résumé, host it for free." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <main className={s.home}>
        <h1>Portfolio Builder</h1>
        <p>Open-source portfolio designs. Pick one, fill it with your résumé, host it for free.</p>
        <ul>
          {DESIGNS.map((d) => (
            <li key={d.slug}>
              <Link href={`/d/${d.slug}`}>
                <b>{d.name}</b>
                <span>{d.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
