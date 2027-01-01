import { type DiagramLook } from '../typesets'

type ResolvedTheme = 'light' | 'dark'

let counter = 0
const cache = new Map<string, Promise<string>>()
/** Finished SVGs by the same key, so a diagram drawn before can appear without waiting. */
const drawn = new Map<string, string>()

/**
 * Mindmaps and timelines colour each branch from cScale0–11 and a mindmap's
 * root from git0. The base theme derives those from the primary colour and
 * darkens them, which on the dark palette is near-black, so the dark theme
 * sets them: alternating paper greys, with the root a step lighter.
 */
const DARK_BRANCHES = {
  ...Object.fromEntries(
    Array.from({ length: 12 }, (_, index) => [
      [`cScale${index}`, index % 2 ? '#2b2d31' : '#35363b'],
      [`cScaleLabel${index}`, '#eae9e6'],
    ]).flat(),
  ),
  git0: '#4a4c52',
  gitBranchLabel0: '#eae9e6',
}

const PALETTES: Record<ResolvedTheme, Record<string, string>> = {
  light: {
    background: '#fefdfb',
    primaryColor: '#f6f3ee',
    primaryTextColor: '#2a241e',
    primaryBorderColor: '#3b342c',
    secondaryColor: '#fbe9e4',
    secondaryBorderColor: '#d9472b',
    tertiaryColor: '#efebe4',
    tertiaryBorderColor: '#b8b0a4',
    lineColor: '#5d554b',
    textColor: '#2a241e',
    mainBkg: '#f6f3ee',
    clusterBkg: '#f1ede6',
    clusterBorder: '#cfc7bb',
    edgeLabelBackground: '#fefdfb',
    noteBkgColor: '#fbf3d0',
    noteBorderColor: '#cdb860',
    actorBkg: '#f6f3ee',
    actorBorder: '#3b342c',
    signalColor: '#3b342c',
    labelBoxBkgColor: '#f6f3ee',
  },
  dark: {
    background: '#151618',
    primaryColor: '#252629',
    primaryTextColor: '#eae9e6',
    primaryBorderColor: '#b8b9bb',
    secondaryColor: '#352422',
    secondaryBorderColor: '#f76e52',
    tertiaryColor: '#1d1e20',
    tertiaryBorderColor: '#545559',
    lineColor: '#a3a5a8',
    textColor: '#eae9e6',
    mainBkg: '#252629',
    clusterBkg: '#1d1e20',
    clusterBorder: '#3f4144',
    edgeLabelBackground: '#151618',
    noteBkgColor: '#3b3524',
    noteBorderColor: '#8c7c3c',
    actorBkg: '#252629',
    actorBorder: '#b8b9bb',
    signalColor: '#b8b9bb',
    labelBoxBkgColor: '#252629',
    ...DARK_BRANCHES,
  },
}

/** The page color behind a diagram, for exports that need an opaque background. */
export const diagramBackground = (theme: ResolvedTheme) => PALETTES[theme].background

const cacheKey = (code: string, theme: ResolvedTheme, look: DiagramLook) =>
  `${theme}|${look}|${code}`

/** The SVG of a diagram that has already been drawn with these settings, if any. */
export const drawnMermaid = (code: string, theme: ResolvedTheme, look: DiagramLook) =>
  drawn.get(cacheKey(code, theme, look))

async function draw(code: string, theme: ResolvedTheme, look: DiagramLook) {
  // Diagrams render in effects only. The SSR branch keeps Mermaid out of the server bundle.
  if (import.meta.env.SSR) throw new Error('Mermaid renders in the browser only.')
  const { default: mermaid } = await import('@mermaid-js/mermaid-max')
  const { svg } = await mermaid.render(`mermaid-${++counter}`, code, {
    config: {
      securityLevel: 'strict',
      theme: 'base',
      look: look === 'sketch' ? 'handDrawn' : undefined,
      fontFamily: 'Hanken Grotesk Variable, ui-sans-serif, sans-serif',
      themeVariables: { ...PALETTES[theme], fontSize: '15px' },
      // Each theme draws its own SVG, and a downloaded one may open in an editor without CSS variables.
      output: { cssVariables: false },
      // Mermaid's default minimum node width (120px) makes diagrams so wide that fitting them shrinks the labels.
      flowchart: { padding: 14, minNodeWidth: 64 },
      // Gantt charts default to 1200px wide, which shrinks to unreadable. Lay them out at the document's measure.
      gantt: { useWidth: 560 },
    },
  })
  return svg
}

/** Renders a diagram to an SVG string. */
export function renderMermaid(code: string, theme: ResolvedTheme, look: DiagramLook) {
  const key = cacheKey(code, theme, look)
  const cached = cache.get(key)
  if (cached) return cached

  const result = draw(code, theme, look)

  cache.set(key, result)
  result.then(
    // Skip a result whose entry was evicted while it rendered, or it would never be evicted.
    (svg) => cache.get(key) === result && drawn.set(key, svg),
    () => cache.delete(key),
  )
  if (cache.size > 120) {
    const oldest = cache.keys().next().value!
    cache.delete(oldest)
    drawn.delete(oldest)
  }
  return result
}
