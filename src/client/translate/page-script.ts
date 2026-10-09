/** The guest-side translation script (T31 fulltext engine + T32 bilingual
 * extension). Executed through webview executeJavaScript; it installs a small
 * idempotent API on the page and keeps its registries in page memory — nothing
 * crosses the boundary except plain JSON between calls. */

/** The window global the installed API lands on. */
export const BROWSER_PLUS_TR_GLOBAL = '__browserPlusTr'

/**
 * The installer source; evaluating it (re)installs a fresh API with an empty
 * registry. ES2019+ syntax is safe: Chromium 44-era guests only.
 */
export const BROWSER_PLUS_PAGE_SCRIPT = `(function () {
  'use strict'
  var SKIP = { SCRIPT: 1, STYLE: 1, CODE: 1, NOSCRIPT: 1, TEXTAREA: 1, TEMPLATE: 1 }
  var registry = new Map()
  var originals = new Map()
  var translations = new Map()
  var applied = new Map()
  var spans = new Map()
  var walker = null
  var finished = false
  var nextId = 1
  function freshWalker() {
    walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var parent = node.parentElement
        if (parent === null) return NodeFilter.FILTER_REJECT
        if (SKIP[parent.tagName]) return NodeFilter.FILTER_REJECT
        if (node.nodeValue.trim() === '') return NodeFilter.FILTER_SKIP
        return NodeFilter.FILTER_ACCEPT
      },
    })
  }
  function insertSpan(node, id, text) {
    var existing = spans.get(id)
    if (existing !== undefined) {
      existing.textContent = text
      return
    }
    var span = document.createElement('span')
    span.setAttribute('data-bp-tr', '')
    span.setAttribute('data-bp-tr-seg', String(id))
    span.textContent = text
    node.parentNode.insertBefore(span, node.nextSibling)
    spans.set(id, span)
  }
  function applyTo(id, node, text, mode) {
    if (mode === 'fulltext') {
      node.nodeValue = text
    } else if (mode === 'bilingual') {
      insertSpan(node, id, text)
    } else {
      return
    }
    applied.set(id, mode)
  }
  window.${BROWSER_PLUS_TR_GLOBAL} = {
    extract: function (limit) {
      if (finished) return { nodes: [], done: true }
      if (walker === null) freshWalker()
      var nodes = []
      var done = false
      while (nodes.length < limit) {
        var node = walker.nextNode()
        if (node === null) {
          done = true
          finished = true
          walker = null
          break
        }
        var id = nextId++
        registry.set(id, node)
        nodes.push({ id: id, text: node.nodeValue })
      }
      return { nodes: nodes, done: done }
    },
    apply: function (mode, entries) {
      var count = 0
      for (var index = 0; index < entries.length; index++) {
        var entry = entries[index]
        var node = registry.get(entry.id)
        if (node === null || node === undefined || typeof entry.text !== 'string') continue
        if (!originals.has(entry.id)) originals.set(entry.id, node.nodeValue)
        translations.set(entry.id, entry.text)
        applyTo(entry.id, node, entry.text, mode)
        count++
      }
      return { applied: count }
    },
    migrate: function (targetMode) {
      originals.forEach(function (original, id) {
        var node = registry.get(id)
        if (node !== null && node !== undefined) node.nodeValue = original
      })
      spans.forEach(function (span) { span.remove() })
      spans.clear()
      applied.clear()
      var count = 0
      if (targetMode !== 'fulltext' && targetMode !== 'bilingual') return { migrated: 0, mode: targetMode }
      translations.forEach(function (text, id) {
        var node = registry.get(id)
        if (node === null || node === undefined) return
        applyTo(id, node, text, targetMode)
        count++
      })
      return { migrated: count, mode: targetMode }
    },
    restore: function () {
      var count = 0
      originals.forEach(function (original, id) {
        var node = registry.get(id)
        if (node !== null && node !== undefined) {
          node.nodeValue = original
          count++
        }
      })
      spans.forEach(function (span) { span.remove() })
      spans.clear()
      originals.clear()
      translations.clear()
      applied.clear()
      return { restored: count }
    },
    stats: function () {
      return { registered: registry.size, translated: applied.size }
    },
    reset: function () {
      registry.clear()
      originals.clear()
      translations.clear()
      applied.clear()
      spans.clear()
      walker = null
      finished = false
      nextId = 1
    },
  }
})()
`
