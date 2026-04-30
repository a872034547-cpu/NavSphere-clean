'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import type { SiteConfig } from '@/types/site'
import { DEFAULT_SITE_CONFIG } from '@/types/site'

const SiteContext = createContext<{
  siteInfo: SiteConfig | null
  isLoading: boolean
  error: Error | null
}>({
  siteInfo: null,
  isLoading: true,
  error: null,
})

export function useSiteInfo() {
  return useContext(SiteContext)
}

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [siteInfo, setSiteInfo] = useState<SiteConfig | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    async function loadSiteInfo() {
      try {
        const response = await fetch('/api/site-config')
        if (!response.ok) {
          throw new Error('Failed to fetch site config')
        }
        const data = await response.json()
        setSiteInfo(data)
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Unknown error'))
        // 设置默认值
        setSiteInfo({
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
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadSiteInfo()
  }, [])

  return (
    <SiteContext.Provider value={{ siteInfo, isLoading, error }}>
      {children}
    </SiteContext.Provider>
  )
}
