/** Bookmark manager modal (plan-016 T57): the true tree — folder/bookmark
 * rows with rename, note, move-to-folder, delete, and folder creation — in
 * the official Modal primitive (body-portaled, Escape/mask close). Rows are
 * staged-input based (blur commits), matching the settings rows' rhythm. */
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button, Input, Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import type { BrowserPlusBookmarkNode, BrowserPlusBookmarksFace } from '../bookmarks.ts'
import { browserPlusClasses as css, injectBrowserPlusStyles } from './styles.ts'

interface ManagerProps {
  open: boolean
  onClose: () => void
  bookmarks: BrowserPlusBookmarksFace
  t: PropsLocale<'browserPlus'>['t']
}

/** One staged text input committing on blur (settings-row rhythm). */
function StagedText({ value, placeholder, onCommit }: { value: string; placeholder?: string; onCommit: (next: string) => void }): ReactNode {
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
  return <Input className={css.managerInput} aria-label={placeholder} placeholder={placeholder}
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

/** Render the manager modal over the live tree. */
export function BookmarkManager({ open, onClose, bookmarks, t }: ManagerProps): ReactNode {
  injectBrowserPlusStyles()
  const tree = bookmarks.getSnapshot()
  const folders = foldersOf(tree.root)
  const rows: ReactNode[] = []
  const walk = (node: BrowserPlusBookmarkNode, depth: number): void => {
    for (const child of node.children ?? []) {
      const pad = { paddingLeft: `${String(8 + depth * 16)}px` }
      rows.push(child.kind === 'folder'
        ? <div key={child.id} className={css.managerRow} style={pad}>
            <span className={css.managerFolder}>{t('bookmark.newFolder') === '' ? '' : '📁'}</span>
            <StagedText value={child.title} placeholder={t('bookmark.rename')} onCommit={next => { bookmarks.renameNode(child.id, next) }} />
            <Button variant="outline" size="sm" onClick={() => { bookmarks.createFolder(child.id, t('bookmark.newFolder')) }}>{t('bookmark.newFolder')}</Button>
            <Button variant="outline" size="sm" onClick={() => { bookmarks.removeNode(child.id) }}>{t('bookmark.delete')}</Button>
          </div>
        : <div key={child.id} className={css.managerRow} style={pad}>
            <span className={css.managerLabel} title={child.url ?? ''}>{child.title}</span>
            <span className={css.managerUrl}>{child.url ?? ''}</span>
            <StagedText value={child.note ?? ''} placeholder={t('bookmark.note')} onCommit={next => { bookmarks.setNote(child.id, next) }} />
            <select className={css.settingSelect} aria-label={t('bookmark.moveTo')} value={node.id}
              onChange={(event) => { bookmarks.moveNode(child.id, event.currentTarget.value) }}>
              {folders.map(folder => <option key={folder.id} value={folder.id}>{folder.id === 'root' ? t('bookmark.root') : folder.title}</option>)}
            </select>
            <Button variant="outline" size="sm" onClick={() => { bookmarks.removeNode(child.id) }}>{t('bookmark.delete')}</Button>
          </div>)
      if (child.kind === 'folder') walk(child, depth + 1)
    }
  }
  walk(tree.root, 0)
  return <Modal open={open} onClose={onClose} title={t('bookmark.manager.title')} closeLabel={t('bookmark.manager.done')}
    footer={<>
      <Button variant="outline" size="sm" onClick={() => { bookmarks.createFolder('root', t('bookmark.newFolder')) }}>{t('bookmark.newFolder')}</Button>
      {' '}
      <Button variant="outline" size="sm" onClick={() => { bookmarks.clearAll() }}>{t('menu.bookmarks.clear')}</Button>
    </>}>
    <div className={css.managerBody}>
      {rows.length === 0 ? <p className={css.managerEmpty}>{t('bookmark.manager.empty')}</p> : rows}
    </div>
  </Modal>
}
