/**
 * 工具嵌入系统类型定义
 */

// 嵌入工具配置
export interface EmbeddedTool {
  id: string
  name: string
  description: string
  url: string
  icon?: string
  category: string
  allowedDomains: string[]  // 允许嵌入的域名列表
  features: {
    fullscreen: boolean     // 是否允许全屏
    responsive: boolean     // 是否响应式
    sandbox: string[]       // iframe sandbox 属性
  }
  metadata?: {
    author?: string
    license?: string
    homepage?: string
  }
  enabled: boolean
  addedAt: string
  updatedAt: string
}

// iframe 白名单配置
export interface IframeWhitelist {
  domains: string[]
  patterns: string[]  // URL 模式匹配
}

// 嵌入工具状态
export interface EmbeddedToolState {
  isLoading: boolean
  error: string | null
  isFullscreen: boolean
  lastLoaded?: string
}

// 默认 sandbox 属性
export const DEFAULT_SANDBOX = [
  'allow-scripts',
  'allow-same-origin',
  'allow-forms',
  'allow-popups',
  'allow-popups-to-escape-sandbox'
]

// 安全的 sandbox 属性（更严格）
export const STRICT_SANDBOX = [
  'allow-scripts',
  'allow-same-origin'
]

// 默认白名单域名
export const DEFAULT_WHITELIST: IframeWhitelist = {
  domains: [
    'codepen.io',
    'codesandbox.io',
    'jsfiddle.net',
    'replit.com',
    'stackblitz.com',
    'glitch.com',
    'vercel.app',
    'netlify.app',
    'github.io',
    'pages.dev'
  ],
  patterns: [
    'https://*.codepen.io/*',
    'https://*.codesandbox.io/*',
    'https://*.jsfiddle.net/*',
    'https://*.replit.com/*',
    'https://*.stackblitz.com/*'
  ]
}