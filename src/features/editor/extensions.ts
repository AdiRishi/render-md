import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
import {
  HighlightStyle,
  LanguageDescription,
  LanguageSupport,
  syntaxHighlighting,
} from '@codemirror/language'
import { languages } from '@codemirror/language-data'
import { type Extension } from '@codemirror/state'
import { EditorView, keymap } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'

import { formattingKeymap } from './commands'

/**
 * The editor is themed entirely from CSS variables, so light/dark switches
 * with the page and never needs a reconfigure.
 */
const theme = EditorView.theme({
  '&': {
    height: '100%',
    fontSize: '14px',
    color: 'var(--ink)',
    backgroundColor: 'transparent',
  },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': {
    fontFamily: 'var(--font-mono)',
    lineHeight: '1.75',
    overflow: 'auto',
    justifyContent: 'center',
    scrollbarWidth: 'thin',
    scrollbarColor: 'var(--rule-strong) transparent',
  },
  '.cm-content': {
    padding: '28px 0 40vh',
    caretColor: 'var(--proof)',
    // CodeMirror's own flex-grow fills the pane up to this measure, and the scroller's
    // justify-content centers gutter and text as one column beyond it. Don't size the content
    // with flex-basis: CodeMirror writes an inline one when the pane is narrower than the text
    // (as in a narrow split), and without flex-grow that stale value sets the width.
    maxWidth: 'var(--editor-measure)',
  },
  '.cm-line': { padding: '0 28px 0 6px' },
  '.cm-cursor, .cm-dropCursor': { borderLeft: '2px solid var(--proof)' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
    { backgroundColor: 'var(--proof-soft) !important' },
  '.cm-selectionMatch': { backgroundColor: 'color-mix(in oklch, var(--marker) 55%, transparent)' },
  '.cm-activeLine': { backgroundColor: 'color-mix(in oklch, var(--paper-3) 45%, transparent)' },
  '.cm-gutters': {
    backgroundColor: 'transparent',
    color: 'var(--ink-4)',
    border: 'none',
    paddingLeft: '10px',
  },
  '.cm-lineNumbers .cm-gutterElement': {
    fontSize: '11px',
    // The text's own line height, so numbers sit on the baseline of their line.
    lineHeight: '24.5px',
    minWidth: '32px',
    padding: '0 10px 0 0',
    fontVariantNumeric: 'tabular-nums',
  },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--ink-2)' },
  '.cm-placeholder': { color: 'var(--ink-3)', fontStyle: 'italic' },
  '.cm-matchingBracket': {
    backgroundColor: 'transparent',
    outline: '1px solid var(--rule-strong)',
    borderRadius: '2px',
  },
  '.cm-searchMatch': {
    backgroundColor: 'color-mix(in oklch, var(--marker) 70%, transparent)',
    outline: '1px solid color-mix(in oklch, var(--marker) 100%, var(--ink) 20%)',
  },
  '.cm-searchMatch.cm-searchMatch-selected': { backgroundColor: 'var(--marker)' },
  '.cm-panels': {
    backgroundColor: 'var(--paper-2)',
    color: 'var(--ink)',
    fontFamily: 'var(--font-sans)',
    fontSize: '13px',
  },
  '.cm-panels.cm-panels-top': { borderBottom: '1px solid var(--rule)' },
  '.cm-panels.cm-panels-bottom': { borderTop: '1px solid var(--rule)' },
  '.cm-panel.cm-search': { padding: '8px 12px' },
  '.cm-panel.cm-search input, .cm-panel.cm-search button': {
    fontFamily: 'inherit',
    fontSize: '12px',
    borderRadius: '6px',
  },
  '.cm-textfield': {
    backgroundColor: 'var(--paper)',
    border: '1px solid var(--rule-strong)',
    padding: '3px 8px',
  },
  '.cm-button': {
    backgroundImage: 'none',
    backgroundColor: 'var(--paper)',
    border: '1px solid var(--rule-strong)',
    padding: '3px 10px',
  },
  '.cm-tooltip': {
    backgroundColor: 'var(--paper)',
    border: '1px solid var(--rule)',
    borderRadius: '8px',
  },
})

/** Recessive markup, confident content — in the spirit of iA Writer. */
const highlight = HighlightStyle.define([
  { tag: t.heading1, color: 'var(--ink)', fontWeight: '600', fontSize: '1.18em' },
  { tag: t.heading2, color: 'var(--ink)', fontWeight: '600', fontSize: '1.08em' },
  { tag: [t.heading3, t.heading4, t.heading5, t.heading6], color: 'var(--ink)', fontWeight: '600' },
  { tag: t.processingInstruction, color: 'var(--ink-4)' },
  { tag: t.strong, fontWeight: '600', color: 'var(--ink)' },
  { tag: t.emphasis, fontStyle: 'italic' },
  { tag: t.strikethrough, textDecoration: 'line-through', color: 'var(--ink-3)' },
  { tag: t.link, color: 'var(--ink-2)' },
  {
    tag: t.url,
    color: 'var(--ink-3)',
    textDecoration: 'underline',
    textDecorationColor: 'var(--rule-strong)',
  },
  {
    tag: t.monospace,
    color: 'var(--ink-2)',
    backgroundColor: 'color-mix(in oklch, var(--paper-3) 70%, transparent)',
    borderRadius: '3px',
  },
  { tag: t.quote, color: 'var(--ink-2)', fontStyle: 'italic' },
  { tag: t.list, color: 'var(--ink-3)' },
  { tag: [t.contentSeparator, t.meta], color: 'var(--ink-4)' },
  { tag: t.documentMeta, color: 'var(--ink-3)' },
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--ink-3)', fontStyle: 'italic' },
  {
    tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword],
    color: 'var(--syntax-keyword)',
  },
  { tag: [t.string, t.special(t.string), t.regexp], color: 'var(--syntax-string)' },
  { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--syntax-number)' },
  {
    tag: [t.function(t.variableName), t.function(t.propertyName)],
    color: 'var(--syntax-function)',
  },
  { tag: [t.typeName, t.className, t.namespace], color: 'var(--syntax-type)' },
  { tag: t.special(t.operator), color: 'var(--proof)' },
  { tag: [t.tagName, t.angleBracket], color: 'var(--ink-3)' },
  { tag: [t.attributeName, t.propertyName], color: 'var(--syntax-property)' },
  { tag: t.invalid, color: 'var(--alert-caution)' },
])

/** `@codemirror/language-data` has no Mermaid; ours loads with the first ```mermaid fence. */
const mermaid = LanguageDescription.of({
  name: 'Mermaid',
  alias: ['mmd'],
  extensions: ['mmd', 'mermaid'],
  load: () => import('./mermaid').then((m) => new LanguageSupport(m.mermaidLanguage)),
})

const FRONTMATTER_FENCE = /^---\s*$/

export function createEditorExtensions(): Extension[] {
  return [
    markdown({
      base: markdownLanguage,
      codeLanguages: [mermaid, ...languages],
      addKeymap: true,
      extensions: {
        defineNodes: [{ name: 'Frontmatter', block: true, style: t.documentMeta }],
        parseBlock: [
          {
            // Without this, the YAML lines above the closing fence parse as a setext heading.
            name: 'Frontmatter',
            before: 'HorizontalRule',
            parse(context, line) {
              if (context.lineStart !== 0 || !FRONTMATTER_FENCE.test(line.text)) return false
              const dividerEnd = line.text.length
              const rest: string[] = []
              let restStart = dividerEnd
              while (context.nextLine()) {
                if (FRONTMATTER_FENCE.test(line.text)) {
                  const end = context.lineStart + line.text.length
                  context.nextLine()
                  context.addElement(context.elt('Frontmatter', 0, end))
                  return true
                }
                if (rest.length === 0) restStart = context.lineStart
                rest.push(line.text)
              }
              // No closing fence, so this was a divider. The lines after it are already
              // consumed and a block parser can't rewind: parse them as their own document.
              context.addElement(context.elt('HorizontalRule', 0, dividerEnd))
              if (rest.length > 0) {
                context.addElement(context.elt(context.parser.parse(rest.join('\n')), restStart))
              }
              return true
            },
          },
        ],
      },
    }),
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({
      spellcheck: 'true',
      autocorrect: 'on',
      'aria-label': 'Markdown source',
    }),
    keymap.of(formattingKeymap),
    theme,
    syntaxHighlighting(highlight),
  ]
}
