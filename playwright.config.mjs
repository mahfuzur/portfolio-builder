// Browser tests of the built site in out/. Run `npm run build` first; see tests/e2e/.
//   npm test                 Chromium and WebKit (Safari's engine): these must pass
//   npm run test:firefox     Firefox: reported, not yet required
//   ONLY=console,blackboard npm test     only those designs' demos
//   PORT=4810 WORKERS=4      the test server's port and how many pages are open at once
import { defineConfig } from '@playwright/test'

const port = Number(process.env.PORT) || 4810

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  workers: Number(process.env.WORKERS) || 4,
  retries: 0,
  timeout: 90000,
  reporter: [['dot'], ['json', { outputFile: 'test-results/results.json' }]],
  use: { baseURL: `http://127.0.0.1:${port}` },
  // always its own server, so the tests never read some other site that happens to be on the port
  webServer: { command: `node tests/server.mjs ${port}`, url: `http://127.0.0.1:${port}/`, reuseExistingServer: false },
  projects: [
    // the same graphics flags as scripts/shot.mjs, so a design takes the path its pictures were taken on
    { name: 'chromium', use: { browserName: 'chromium', channel: 'chromium', launchOptions: { args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } } },
    { name: 'webkit', use: { browserName: 'webkit' } },
    // a Firefox that cannot start is given up on quickly
    { name: 'firefox', use: { browserName: 'firefox', launchOptions: { timeout: 30000 } } },
  ],
})
