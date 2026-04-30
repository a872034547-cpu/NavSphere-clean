/**
 * 站点配置类型定义
 */

export interface SiteConfig {
  id: string
  // 基础配置
  siteTitle: string
  siteDescription: string
  siteKeywords: string
  // 外观配置
  logoUrl: string
  faviconUrl: string
  defaultTheme: 'light' | 'dark' | 'system'
  // 导航配置
  linkTarget: '_blank' | '_self'
  // 首页文案配置
  heroTitle: string
  heroSubtitle: string
  searchPlaceholder: string
  // 页脚配置
  footerAbout: string
  footerIcp: string
  footerCopyright: string
  // 功能开关
  showEditorPicks: boolean
  showLatestTools: boolean
  showCategories: boolean
  showSearch: boolean
  // 时间戳
  createdAt: string
  updatedAt: string
}

// 数据库原始数据类型
export interface SiteConfigRaw {
  id: string
  site_title: string
  site_description: string
  site_keywords: string
  logo_url: string
  favicon_url: string
  default_theme: string
  link_target: string
  hero_title: string
  hero_subtitle: string
  search_placeholder: string
  footer_about: string
  footer_icp: string
  footer_copyright: string
  show_editor_picks: boolean
  show_latest_tools: boolean
  show_categories: boolean
  show_search: boolean
  created_at: string
  updated_at: string
}

// 默认配置
export const DEFAULT_SITE_CONFIG: Omit<SiteConfig, 'id' | 'createdAt' | 'updatedAt'> = {
  siteTitle: 'Tool Go',
  siteDescription: '发现最好用的免登录工具，精选各类无需注册、免费好用的在线工具',
  siteKeywords: '免登录工具,在线工具,免费工具,工具导航,AI工具',
  logoUrl: '/assets/logo-tech.png',
  faviconUrl: '/assets/favicon-tech.png',
  defaultTheme: 'system',
  linkTarget: '_blank',
  heroTitle: '发现优质免登录工具',
  heroSubtitle: '精选各类无需注册、免费好用的在线工具，助你提升工作效率',
  searchPlaceholder: '搜索工具名称、标签或功能...',
  footerAbout: 'Tool Go 致力于收录和推荐各类免登录、免费、好用的在线工具',
  footerIcp: '',
  footerCopyright: '© 2024 Tool Go',
  showEditorPicks: true,
  showLatestTools: true,
  showCategories: true,
  showSearch: true,
}

// 旧版兼容类型
export interface SiteConfigLegacy {
  basic: {
    title: string
    description: string
    keywords: string
  }
  appearance: {
    logo: string
    favicon: string
    theme: 'light' | 'dark' | 'system'
  }
  navigation: {
    linkTarget: '_blank' | '_self'
  }
}

export interface SiteInfo {
  basic: {
    title: string
    description: string
    keywords: string
  }
  appearance: {
    logo: string
    favicon: string
    theme: string
  }
  navigation: {
    linkTarget: string
  }
}