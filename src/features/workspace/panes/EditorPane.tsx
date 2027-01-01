import { FormattingToolbar } from '@/features/editor/FormattingToolbar'
import { MarkdownEditor } from '@/features/editor/MarkdownEditor'
import { cn } from '@/lib/utils'

import { trackOncePerDocument } from '../analytics'
import { useDocumentStore } from '../state/document-store'
import { useSettingsStore } from '../state/settings-store'
import { useUiStore } from '../state/ui-store'

/** The writing side of the workspace: toolbar + editor bound to the document. */
export function EditorPane() {
  const markdown = useDocumentStore((state) => state.markdown)
  const setMarkdown = useDocumentStore((state) => state.setMarkdown)
  // A fresh editor per loaded document: undo history must never cross files.
  const loadKey = useDocumentStore((state) => state.loadKey)
  const setCursor = useUiStore((state) => state.setCursor)
  const writing = useSettingsStore((state) => state.viewMode === 'write')

  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col bg-paper',
        // Write centers a readable column. In Split the text fills the pane, so the divider sets
        // its width. Read keeps Split's width, because rewrapping loses the scroll position.
        writing ? '[--editor-measure:78ch]' : '[--editor-measure:100%]',
      )}
    >
      <FormattingToolbar />
      <div className="min-h-0 flex-1">
        <MarkdownEditor
          key={loadKey}
          value={markdown}
          onChange={(next) => {
            trackOncePerDocument('document_edited', {
              document_source: useDocumentStore.getState().source,
            })
            setMarkdown(next)
          }}
          onCursorChange={setCursor}
        />
      </div>
    </div>
  )
}
