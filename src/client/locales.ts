// Locale dictionary for the browserPlus namespace. All product copy lives here
// (i18n discipline); zh and en key sets must stay identical (compile-time parity).
const zh = {
  'type.label': '浏览器',
  'guide.title': '新建浏览器标签页',
  'guide.description': '打开增强浏览器（翻译与尺寸模式将在后续版本启用）',
  'shortcut.noSession': '没有可用的会话窗口',
  'shortcut.translateToggle': '切换网页翻译',
  'shortcut.viewportMode': '切换网页尺寸模式',
  'settings.nav': '浏览器增强',
  'settings.about.title': '关于',
  'settings.about.description': '接管内置浏览器的增强标签页；翻译与尺寸模式将在后续版本启用。',
  'settings.version': '版本：{version}',
  'settings.translate.title': '启用网页翻译',
  'settings.translate.description': '默认开启且不自动翻译；翻译引擎将在后续版本接入。',
  'settings.reset.title': '重置设置',
  'settings.reset.description': '清除本插件设置的全部改动，恢复默认值。',
  'settings.reset.action': '重置',
  'error.empty': '地址为空',
  'error.invalid': '地址无效',
  'error.protocol': '仅支持 HTTP 与 HTTPS 地址',
  'error.credentials': '地址不能包含用户名或密码',
  'error.application-origin': '不能导航到应用自身',
  'load.failed': '页面加载失败',
  'restore.previous': '上次页面：{title}',
  'restore.action': '恢复页面',
  'bridge.unavailable': '当前环境不支持网页浏览（需要桌面客户端）',
  'back': '后退',
  'forward': '前进',
  'reload': '重载',
  'go': '打开',
  'external': '在系统浏览器中打开',
  'address.placeholder': '输入网址',
  'address.changed': '网址已变化',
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
  'settings.nav': 'Browser Plus',
  'settings.about.title': 'About',
  'settings.about.description': 'The enhanced tab taking over the built-in browser; translation and size modes arrive in later phases.',
  'settings.version': 'Version: {version}',
  'settings.translate.title': 'Enable page translation',
  'settings.translate.description': 'On by default and never auto-translating; the engine arrives in a later phase.',
  'settings.reset.title': 'Reset settings',
  'settings.reset.description': 'Clear every change made to these settings and restore the defaults.',
  'settings.reset.action': 'Reset',
  'error.empty': 'The address is empty',
  'error.invalid': 'The address is invalid',
  'error.protocol': 'Only HTTP and HTTPS addresses are supported',
  'error.credentials': 'The address must not contain a username or password',
  'error.application-origin': 'Cannot navigate to the application itself',
  'load.failed': 'The page failed to load',
  'restore.previous': 'Previous page: {title}',
  'restore.action': 'Restore page',
  'bridge.unavailable': 'Web browsing is unavailable in this environment (desktop client required)',
  'back': 'Back',
  'forward': 'Forward',
  'reload': 'Reload',
  'go': 'Go',
  'external': 'Open in system browser',
  'address.placeholder': 'Enter address',
  'address.changed': 'Address changed',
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
