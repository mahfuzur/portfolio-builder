import Document, { Html, Head, Main, NextScript } from 'next/document'
import { timed } from '../../lib/build-timing.mjs'

function Page() {
  return (
    <Html lang="en">
      <Head>
        <link rel="icon" href={`${process.env.BASE_PATH}/favicon.svg`} type="image/svg+xml" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}

// `npm run profile` times every page here; any other build gets the plain document above
export default timed(Page, Document)
