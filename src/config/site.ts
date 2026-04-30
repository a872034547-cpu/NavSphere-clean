import type { SiteConfig } from '@/types/site'
import { DEFAULT_SITE_CONFIG } from '@/types/site'

// 使用默认配置作为基础
export const siteConfig: SiteConfig = {
  id: 'default',
  siteTitle: 'NavSphere',
  siteDescription: '现代化导航平台，汇集优质在线工具',
  siteKeywords: '导航,工具,在线工具,效率,NavSphere',
  logoUrl: '/logo.webp',
  faviconUrl: '/favicon.webp',
  defaultTheme: 'system',
  linkTarget: '_blank',
  heroTitle: '发现优质在线工具',
  heroSubtitle: '汇集全网最佳在线工具，提升工作效率',
  searchPlaceholder: '搜索工具...',
  footerAbout: 'NavSphere 是一个现代化的导航平台',
  footerIcp: '',
  footerCopyright: '© 2024 NavSphere',
  showEditorPicks: true,
  showLatestTools: true,
  showCategories: true,
  showSearch: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
}

export function getSiteConfig(): SiteConfig {
  return siteConfig
}

// 兼容旧代码的辅助函数
export function getSiteBasicInfo() {
  return {
    title: siteConfig.siteTitle,
    description: siteConfig.siteDescription,
    keywords: siteConfig.siteKeywords
  }
}

export function getSiteAppearance() {
  return {
    logo: siteConfig.logoUrl,
    favicon: siteConfig.faviconUrl,
    theme: siteConfig.defaultTheme
  }
}

export function getSiteNavigation() {
  return {
    linkTarget: siteConfig.linkTarget
  }
}
