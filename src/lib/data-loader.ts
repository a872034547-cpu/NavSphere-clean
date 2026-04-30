import type { SiteConfig } from '@/types/site'
import type { NavigationData, NavigationDataRaw, NavigationItem, NavigationSubItem, NavigationSubItemRaw, VideoConfig } from '@/types/navigation'

// 原始站点数据类型（JSON 文件格式）
interface SiteDataRaw {
    id?: string
    siteTitle?: string
    siteDescription?: string
    siteKeywords?: string
    logoUrl?: string
    faviconUrl?: string
    defaultTheme?: string
    linkTarget?: string
    heroTitle?: string
    heroSubtitle?: string
    searchPlaceholder?: string
    footerAbout?: string
    footerIcp?: string
    footerCopyright?: string
    showEditorPicks?: boolean
    showLatestTools?: boolean
    showCategories?: boolean
    showSearch?: boolean
    createdAt?: string
    updatedAt?: string
}

// 处理站点数据 - 适配新的扁平结构
export function processSiteData(siteDataRaw: SiteDataRaw): SiteConfig {
    const validTheme = (siteDataRaw.defaultTheme === 'light' ||
        siteDataRaw.defaultTheme === 'dark' ||
        siteDataRaw.defaultTheme === 'system')
        ? siteDataRaw.defaultTheme as 'light' | 'dark' | 'system'
        : 'system'
    
    const validLinkTarget = (siteDataRaw.linkTarget === '_blank' ||
        siteDataRaw.linkTarget === '_self')
        ? siteDataRaw.linkTarget as '_blank' | '_self'
        : '_blank'
    
    return {
        id: siteDataRaw.id || 'default',
        siteTitle: siteDataRaw.siteTitle || 'NavSphere',
        siteDescription: siteDataRaw.siteDescription || '现代化导航平台',
        siteKeywords: siteDataRaw.siteKeywords || '导航,工具,在线工具',
        logoUrl: siteDataRaw.logoUrl || '/logo.webp',
        faviconUrl: siteDataRaw.faviconUrl || '/favicon.webp',
        defaultTheme: validTheme,
        linkTarget: validLinkTarget,
        heroTitle: siteDataRaw.heroTitle || '发现优质在线工具',
        heroSubtitle: siteDataRaw.heroSubtitle || '汇集全网最佳在线工具',
        searchPlaceholder: siteDataRaw.searchPlaceholder || '搜索工具...',
        footerAbout: siteDataRaw.footerAbout || 'NavSphere 导航平台',
        footerIcp: siteDataRaw.footerIcp || '',
        footerCopyright: siteDataRaw.footerCopyright || '© 2024 NavSphere',
        showEditorPicks: siteDataRaw.showEditorPicks ?? true,
        showLatestTools: siteDataRaw.showLatestTools ?? true,
        showCategories: siteDataRaw.showCategories ?? true,
        showSearch: siteDataRaw.showSearch ?? true,
        createdAt: siteDataRaw.createdAt || new Date().toISOString(),
        updatedAt: siteDataRaw.updatedAt || new Date().toISOString()
    }
}

export function processNavigationSubItem(item: NavigationSubItemRaw): NavigationSubItem {
    let videoConfig: VideoConfig | undefined = undefined

    if (item.videoConfig) {
        const validType = (item.videoConfig.type === 'bilibili' || item.videoConfig.type === 'youtube')
            ? item.videoConfig.type as 'bilibili' | 'youtube'
            : 'bilibili' // default fallback

        videoConfig = {
            type: validType,
            videoId: item.videoConfig.videoId,
            bvid: item.videoConfig.bvid,
            aid: item.videoConfig.aid,
            cid: item.videoConfig.cid,
            p: item.videoConfig.p
        }
    }

    return {
        id: item.id,
        title: item.title,
        href: item.href,
        description: item.description,
        icon: item.icon,
        enabled: item.enabled,
        videoConfig
    }
}

export function processNavigationData(navigationDataRaw: NavigationDataRaw): NavigationData {
    const processedItems = navigationDataRaw.navigationItems.map(category => ({
        ...category,
        items: category.items?.map(processNavigationSubItem),
        subCategories: category.subCategories?.map(sub => ({
            ...sub,
            items: sub.items?.map(processNavigationSubItem)
        }))
    }))

    return {
        navigationItems: processedItems as NavigationItem[]
    }
}

export function filterNavigationData(navigationData: NavigationData): NavigationData {
    const filteredItems = navigationData.navigationItems
        .filter(category => category.enabled !== false)
        .map(category => {
            const filteredSubCategories = category.subCategories
                ? category.subCategories
                    .filter((sub) => sub.enabled !== false)
                    .map((sub) => ({
                        ...sub,
                        items: sub.items?.filter((item) => item.enabled !== false)
                    }))
                : undefined

            return {
                ...category,
                items: category.items?.filter((item) => item.enabled !== false),
                subCategories: filteredSubCategories
            }
        }) as NavigationItem[]

    return {
        navigationItems: filteredItems
    }
}

export function getProcessedData(navigationDataRaw: NavigationDataRaw, siteDataRaw: SiteDataRaw) {
    const siteData = processSiteData(siteDataRaw)
    const processedNavigationData = processNavigationData(navigationDataRaw)
    const navigationData = filterNavigationData(processedNavigationData)

    return {
        siteData,
        navigationData
    }
}
