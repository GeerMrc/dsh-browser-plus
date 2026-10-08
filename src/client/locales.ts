// Locale dictionary for the browserPlus namespace. All product copy lives here
// (i18n discipline); zh and en key sets must stay identical (compile-time parity).
const zh = {
  'type.label': '浏览器',
  'guide.title': '新建浏览器标签页',
  'guide.description': '打开增强浏览器（翻译与尺寸模式将在后续版本启用）',
  'shortcut.noSession': '没有可用的会话窗口',
  'body.placeholder': 'dsh-browser-plus 已接管此标签页。核心浏览功能将在 P1 交付。',
  'title.placeholder': '浏览器',
} as const

export type BrowserPlusKey = keyof typeof zh

const en: Record<BrowserPlusKey, string> = {
  'type.label': 'Browser',
  'guide.title': 'New Browser Tab',
  'guide.description': 'Open the enhanced browser (translation and size modes arrive in later phases)',
  'shortcut.noSession': 'No session window is available',
  'body.placeholder': 'dsh-browser-plus has taken over this tab. Core browsing lands in P1.',
  'title.placeholder': 'Browser',
}

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    browserPlus: BrowserPlusKey
  }
}

export { en, zh }
