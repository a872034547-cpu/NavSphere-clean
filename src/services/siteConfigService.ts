import { SiteConfig } from '@/types/site'

// 默认配置
const DEFAULT_CONFIG: SiteConfig = {
  id: 'default',
  siteTitle: 'NavSphere',
  siteDescription: '现代化导航平台',
  siteKeywords: '导航,工具,在线工具',
  logoUrl: '/logo.webp',
  faviconUrl: '/favicon.webp',
  defaultTheme: 'system',
  linkTarget: '_blank',
  heroTitle: '发现优质在线工具',
  heroSubtitle: '汇集全网最佳在线工具',
  searchPlaceholder: '搜索工具...',
  footerAbout: 'NavSphere 导航平台',
  footerIcp: '',
  footerCopyright: '© 2024 NavSphere',
  showEditorPicks: true,
  showLatestTools: true,
  showCategories: true,
  showSearch: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
}

export class SiteConfigService {
  async getSiteConfig(): Promise<SiteConfig> {
    try {
      const response = await fetch('/api/site')
      if (!response.ok) throw new Error('Failed to fetch site config')
      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error fetching site config:', error)
      return DEFAULT_CONFIG
    }
  }

  async updateSiteConfig(config: SiteConfig): Promise<boolean> {
    try {
      const response = await fetch('/api/site', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      })
      return response.ok
    } catch (error) {
      console.error('Error updating site config:', error)
      return false
    }
  }
}

export const siteConfigService = new SiteConfigService()