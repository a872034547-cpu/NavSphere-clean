'use client'

/**
 * 站点配置上下文
 * 提供全局访问站点配置的能力
 */

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import type { SiteConfig } from '@/types/site'
import { DEFAULT_SITE_CONFIG } from '@/types/site'

interface SiteConfigContextType {
  config: Omit<SiteConfig, 'id' | 'createdAt' | 'updatedAt'>
  loading: boolean
  refreshConfig: () => Promise<void>
}

const SiteConfigContext = createContext<SiteConfigContextType>({
  config: DEFAULT_SITE_CONFIG,
  loading: true,
  refreshConfig: async () => {}
})

export function SiteConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<Omit<SiteConfig, 'id' | 'createdAt' | 'updatedAt'>>(DEFAULT_SITE_CONFIG)
  const [loading, setLoading] = useState(true)

  const loadConfig = async () => {
    try {
      // 从 /api/site 读取配置（与后台保存的数据源一致）
      const res = await fetch('/api/site')
      if (res.ok) {
        const data = await res.json()
        // site.json 使用驼峰命名，直接使用
        if (data) {
          setConfig({
            siteTitle: data.siteTitle || DEFAULT_SITE_CONFIG.siteTitle,
            siteDescription: data.siteDescription || DEFAULT_SITE_CONFIG.siteDescription,
            siteKeywords: data.siteKeywords || DEFAULT_SITE_CONFIG.siteKeywords,
            logoUrl: data.logoUrl || DEFAULT_SITE_CONFIG.logoUrl,
            faviconUrl: data.faviconUrl || DEFAULT_SITE_CONFIG.faviconUrl,
            defaultTheme: data.defaultTheme || DEFAULT_SITE_CONFIG.defaultTheme,
            linkTarget: data.linkTarget || DEFAULT_SITE_CONFIG.linkTarget,
            heroTitle: data.heroTitle || DEFAULT_SITE_CONFIG.heroTitle,
            heroSubtitle: data.heroSubtitle || DEFAULT_SITE_CONFIG.heroSubtitle,
            searchPlaceholder: data.searchPlaceholder || DEFAULT_SITE_CONFIG.searchPlaceholder,
            footerAbout: data.footerAbout || DEFAULT_SITE_CONFIG.footerAbout,
            footerIcp: data.footerIcp || DEFAULT_SITE_CONFIG.footerIcp,
            footerCopyright: data.footerCopyright || DEFAULT_SITE_CONFIG.footerCopyright,
            showEditorPicks: data.showEditorPicks ?? DEFAULT_SITE_CONFIG.showEditorPicks,
            showLatestTools: data.showLatestTools ?? DEFAULT_SITE_CONFIG.showLatestTools,
            showCategories: data.showCategories ?? DEFAULT_SITE_CONFIG.showCategories,
            showSearch: data.showSearch ?? DEFAULT_SITE_CONFIG.showSearch,
          })
        }
      }
    } catch (error) {
      console.error('加载站点配置失败:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadConfig()
  }, [])

  return (
    <SiteConfigContext.Provider value={{ config, loading, refreshConfig: loadConfig }}>
      {children}
    </SiteConfigContext.Provider>
  )
}

export function useSiteConfig() {
  const context = useContext(SiteConfigContext)
  if (!context) {
    throw new Error('useSiteConfig must be used within a SiteConfigProvider')
  }
  return context
}

// 导出一个 hook 用于获取配置值，带有默认值回退
export function useSiteConfigValue<K extends keyof typeof DEFAULT_SITE_CONFIG>(key: K): (typeof DEFAULT_SITE_CONFIG)[K] {
  const { config } = useSiteConfig()
  return config[key] ?? DEFAULT_SITE_CONFIG[key]
}