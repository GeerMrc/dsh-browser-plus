/** Bookmark manager (plan-016 T57 + R9): an IN-PANE overlay panel — centered
 * on the browser pane, not the whole DSH window (the official Modal portals
 * to document.body and centers viewport-wide). Backdrop + Escape close;
 * official ui-primitives glyphs throughout (R26-1: plus to create, trash in
 * the danger tone to delete, × to close). Rows commit staged inputs on blur,
 * matching the settings rhythm. */
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button, IconCloseOutlineRegular, IconFolderCloseRegular, IconPlusOutlineRegular, IconTrashOutlineRegular, Input, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import type { BrowserPlusBookmarkNode, BrowserPlusBookmarksFace } from '../bookmarks.ts'
import { browserPlusClasses as css, browserPlusMetrics, injectBrowserPlusStyles } from './styles.ts'

interface ManagerProps {
  open: boolean
  onClose: () => void
  bookmarks: BrowserPlusBookmarksFace
  t: PropsLocale<'browserPlus'>['t']
}

/** One staged text input committing on blur (settings-row rhythm); the
 * className composes the shared input chrome with per-site column sizing. */
function StagedText({ value, placeholder, maxLength, className, onCommit }: { value: string; placeholder?: string; maxLength?: number; className?: string; onCommit: (next: string) => void }): ReactNode {
  const [draft, setDraft] = useState<string | undefined>(undefined)
  const ref = useRef({ draft: undefined as string | undefined, value })
  ref.current = { draft, value }
  const commit = (): void => {
    const current = ref.current.draft
    if (current === undefined) return
    onCommit(current)
  }
  useEffect(() => () => {
    const held = ref.current.draft
    if (held !== undefined && held !== ref.current.value) onCommit(held)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <Input className={className ?? css.managerInput} aria-label={placeholder} placeholder={placeholder} maxLength={maxLength}
    value={draft ?? value} onBlur={commit}
    onChange={(event) => { setDraft(event.currentTarget.value) }} />
}

/** Collect (id, title) pairs of every folder for the move-to selects. */
function foldersOf(node: BrowserPlusBookmarkNode): readonly { id: string; title: string }[] {
  const rows: { id: string; title: string }[] = node.id === 'root' ? [{ id: 'root', title: '' }] : []
  const walk = (current: BrowserPlusBookmarkNode): void => {
    for (const child of current.children ?? []) {
      if (child.kind === 'folder') {
        rows.push({ id: child.id, title: child.title })
        walk(child)
      }
    }
  }
  walk(node)
  return rows
}

/** An icon-only tool button (aria-label carries the action word); the danger
 * tone applies the official destructive treatment (error-primary ink +
 * danger hover wash). */
function IconTool({ label, onClick, danger = false, children }: { label: string; onClick: () => void; danger?: boolean; children: ReactNode }): ReactNode {
  return <button type="button" className={danger ? [css.managerTool, css.managerToolDanger].join(' ') : css.managerTool} aria-label={label} title={label} onClick={onClick}>{children}</button>
}

/** Render the in-pane bookmark manager overlay. */
export function BookmarkManager({ open, onClose, bookmarks, t }: ManagerProps): ReactNode {
  injectBrowserPlusStyles()
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent): void => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey) }
  }, [open, onClose])
  if (!open) return null
  const tree = bookmarks.getSnapshot()
  const folders = foldersOf(tree.root)
  const rows: ReactNode[] = []
  const walk = (node: BrowserPlusBookmarkNode, depth: number): void => {
    for (const child of node.children ?? []) {
      const pad = { paddingLeft: `${String(browserPlusMetrics.managerIndentBase + depth * browserPlusMetrics.managerIndentStep)}px` }
      rows.push(child.kind === 'folder'
        ? <div key={child.id} className={[css.managerRow, css.managerFolder].join(' ')} style={pad}>
            {/* R26-2: the glyph leads so the name's start is indent+16+8; the
             * + tool rides BEHIND the wide name — a leading button would push
             * the name 32px right and invert the hierarchy arithmetic. */}
            <span className={css.managerFolderIcon} aria-hidden="true"><IconFolderCloseRegular /></span>
            <StagedText className={[css.managerInput, css.managerFolderName].join(' ')} value={child.title} placeholder={t('bookmark.rename')} maxLength={10} onCommit={next => { bookmarks.renameNode(child.id, next) }} />
            {/* F-8' (session-08 ticket): the row-level create names the actual
                action — a subfolder under THIS folder — so screen readers never
                announce two identical "new folder" controls with different
                semantics; the created folder keeps the uniform editable default. */}
            <IconTool label={t('bookmark.newSubfolder')} onClick={() => { bookmarks.createFolder(child.id, t('bookmark.newFolder')) }}><IconPlusOutlineRegular /></IconTool>
            <IconTool label={t('bookmark.delete')} danger onClick={() => { bookmarks.removeNode(child.id) }}><IconTrashOutlineRegular /></IconTool>
          </div>
        : <div key={child.id} className={css.managerRow} style={pad}>
            {/* Note first (R13-2): the user's own words lead the row; the
             * capped page title rides behind with its full URL on hover. */}
            <StagedText value={child.note ?? ''} placeholder={t('bookmark.note')} maxLength={10} onCommit={next => { bookmarks.setNote(child.id, next) }} />
            <Tooltip label={[child.title, child.url ?? ''].filter(part => part !== '').join('\n')} side="top" delayMs={150} maxWidth={320}>
              <span className={css.managerTitle}>{child.title}</span>
            </Tooltip>
            <select className={css.settingSelect} aria-label={t('bookmark.moveTo')} value={node.id}
              onChange={(event) => { bookmarks.moveNode(child.id, event.currentTarget.value) }}>
              {folders.map(folder => <option key={folder.id} value={folder.id}>{folder.id === 'root' ? t('bookmark.root') : folder.title}</option>)}
            </select>
            <IconTool label={t('bookmark.delete')} danger onClick={() => { bookmarks.removeNode(child.id) }}><IconTrashOutlineRegular /></IconTool>
          </div>)
      if (child.kind === 'folder') walk(child, depth + 1)
    }
  }
  walk(tree.root, 0)
  return <div className={css.managerOverlay} role="dialog" aria-label={t('bookmark.manager.title')}
    onPointerDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className={css.managerPanel}>
      <div className={css.managerHead}>
        <span className={css.managerHeading}>{t('bookmark.manager.title')}</span>
        <span className={css.managerCount}>{rows.length}</span>
        <IconTool label={t('bookmark.manager.done')} onClick={onClose}><IconCloseOutlineRegular /></IconTool>
      </div>
      <div className={css.managerBody}>
        {rows.length === 0 ? <p className={css.managerEmpty}>{t('bookmark.manager.empty')}</p> : rows}
      </div>
      <div className={css.managerFoot}>
        {/* R26-6: both ends are labeled outline sm buttons (DirectoryBrowser
         * footer pattern) — the bare 24px icon unbalanced the 28px text
         * button on the right; sm over md keeps the 460px panel proportion. */}
        <Button variant="outline" size="sm" icon={<IconPlusOutlineRegular size={14} />} onClick={() => { bookmarks.createFolder('root', t('bookmark.newFolder')) }}>{t('bookmark.newFolder')}</Button>
        <span style={{ flex: 1 }} />
        <Button variant="outline" size="sm" className={css.managerDanger} onClick={() => { bookmarks.clearAll() }}>{t('menu.bookmarks.clear')}</Button>
      </div>
    </div>
  </div>
}
