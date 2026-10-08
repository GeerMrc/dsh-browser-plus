// Locale dictionary for the browserPlus namespace. All product copy lives here
// (i18n discipline); zh and en key sets must stay identical (compile-time parity).
const zh = {
  'type.label': '浏览器',
  'guide.title': '新建浏览器标签页',
  'guide.description': '打开增强浏览器（翻译与尺寸模式将在后续版本启用）',
  'shortcut.noSession': '没有可用的会话窗口',
  'shortcut.translateToggle': '切换网页翻译',
  'shortcut.viewportMode': '切换网页尺寸模式',
  'body.placeholder': 'dsh-browser-plus 已接管此标签页。核心浏览功能将在 P1 交付。',
  'title.placeholder': '浏览器',
  'error.empty': '地址为空',
  'error.invalid': '地址无效',
  'error.protocol': '仅支持 HTTP 与 HTTPS 地址',
  'error.credentials': '地址不能包含用户名或密码',
  'error.application-origin': '不能导航到应用自身',
  'load.failed': '页面加载失败',
  'restore.previous': '上次页面：{title}',
  'restore.action': '恢复页面',
  'loading': '加载中…',
  'bridge.unavailable': '当前环境不支持网页浏览（需要桌面客户端）',
  'back': '后退',
  'forward': '前进',
  'reload': '重载',
  'go': '打开',
  'external': '在系统浏览器中打开',
  'address.placeholder': '输入网址',
  'address.changed': '网址已变化',
  'address.unknown': '页面自行跳转到了应用无法读取的地址',
  'start.idle': '输入网址开始浏览',
  'start.loading': '加载中…',
  'load.failed.detail': '页面加载失败（{code} {description}）',
} as const

export type BrowserPlusKey = keyof typeof zh

const en: Record<BrowserPlusKey, string> = {
  'type.label': 'Browser',
  'guide.title': 'New Browser Tab',
  'guide.description': 'Open the enhanced browser (translation and size modes arrive in later phases)',
  'shortcut.noSession': 'No session window is available',
  'shortcut.translateToggle': 'Toggle page translation',
  'shortcut.viewportMode': 'Toggle page size mode',
  'body.placeholder': 'dsh-browser-plus has taken over this tab. Core browsing lands in P1.',
  'title.placeholder': 'Browser',
  'error.empty': 'The address is empty',
  'error.invalid': 'The address is invalid',
  'error.protocol': 'Only HTTP and HTTPS addresses are supported',
  'error.credentials': 'The address must not contain a username or password',
  'error.application-origin': 'Cannot navigate to the application itself',
  'load.failed': 'The page failed to load',
  'restore.previous': 'Previous page: {title}',
  'restore.action': 'Restore page',
  'loading': 'Loading…',
  'bridge.unavailable': 'Web browsing is unavailable in this environment (desktop client required)',
  'back': 'Back',
  'forward': 'Forward',
  'reload': 'Reload',
  'go': 'Go',
  'external': 'Open in system browser',
  'address.placeholder': 'Enter address',
  'address.changed': 'Address changed',
  'address.unknown': 'The page moved to an address the app cannot read',
  'start.idle': 'Enter an address to start browsing',
  'start.loading': 'Loading…',
  'load.failed.detail': 'The page failed to load ({code} {description})',
}

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    browserPlus: BrowserPlusKey
  }
}

export { en, zh }
