/**
 * Request every page from the built Worker and check that the server renders it.
 * A page that fails only while the server renders it passes the build and the tests.
 *
 * Run after `pnpm build`: `node build/check-pages.ts`
 */
import { CONTENT_PAGES } from '../src/features/site/pages.ts'
import { startPreview } from './preview-server.ts'

const server = await startPreview()
try {
  for (const path of ['/', ...CONTENT_PAGES.map((page) => page.to)]) {
    const response = await fetch(server.origin + path)
    const html = await response.text()
    if (!response.ok || !html.includes('</html>')) {
      throw new Error(`${path} responded ${response.status}: ${html.slice(0, 200)}`)
    }
    console.log(`✓ ${path}`)
  }
} finally {
  server.stop()
}
