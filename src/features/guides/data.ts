/**
 * A guide's rendered content. Every markdown string in the guide runs through
 * the real pipeline on the server, so crawlers get rendered HTML and the
 * browser never downloads the markdown engine to show the page.
 */
import { createServerFn } from '@tanstack/react-start'

import { type RenderedFragments } from '@/features/markdown/engine/render-static'

import { GUIDES, type GuideSlug } from './content'
import { guideSources } from './content/sources'

export type GuideData = {
  rendered: RenderedFragments
  /** The HTML each `shows: 'html'` example renders to, by source. */
  markup: Record<string, string>
}

const isGuideSlug = (value: unknown): value is GuideSlug =>
  typeof value === 'string' && Object.hasOwn(GUIDES, value)

function htmlSources(slug: GuideSlug) {
  const guide = GUIDES[slug]
  return [guide.tool, ...guide.sections.flatMap((section) => section.blocks)].flatMap((block) =>
    block.kind === 'specimens' && block.shows === 'html'
      ? block.entries.map((entry) => entry.source)
      : [],
  )
}

const renderGuide = createServerFn()
  .validator((slug: unknown) => {
    if (!isGuideSlug(slug)) throw new Error('Unknown guide')
    return slug
  })
  .handler(async ({ data: slug }) => {
    const [{ renderStatic }, { toHtml }] = await Promise.all([
      import('@/features/markdown/engine/render-static'),
      import('hast-util-to-html'),
    ])
    const rendered = await renderStatic(guideSources(GUIDES[slug]))
    const data: GuideData = {
      rendered,
      markup: Object.fromEntries(
        htmlSources(slug).map((source) => [source, toHtml(rendered[source])]),
      ),
    }
    return JSON.stringify(data)
  })

/**
 * Route loader. It returns JSON text for the route to parse: the router serializes loader data
 * into the page with a nesting limit that the HAST of a math formula exceeds.
 */
export const loadGuide = (slug: GuideSlug) => renderGuide({ data: slug })
