/**
 * 站点配置 API
 * GET: 获取配置
 * POST: 更新配置
 */

import { NextRequest, NextResponse } from 'next/server'
import { siteConfigService } from '@/lib/db'
import { DEFAULT_SITE_CONFIG } from '@/types/site'

// 获取站点配置
export async function GET() {
  try {
    const config = await siteConfigService.get()
    
    if (!config) {
      // 如果数据库中没有配置，返回默认配置
      return NextResponse.json({
        config: {
          id: 'default',
          ...DEFAULT_SITE_CONFIG,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      })
    }
    
    return NextResponse.json({ config })
  } catch (error) {
    console.error('获取站点配置失败:', error)
    return NextResponse.json(
      { error: '获取配置失败' },
      { status: 500 }
    )
  }
}

// 更新站点配置
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // 验证必要字段
    if (!body.siteTitle || !body.siteDescription) {
      return NextResponse.json(
        { error: '缺少必要字段' },
        { status: 400 }
      )
    }
    
    const config = await siteConfigService.update({
      siteTitle: body.siteTitle,
      siteDescription: body.siteDescription,
      siteKeywords: body.siteKeywords,
      logoUrl: body.logoUrl,
      faviconUrl: body.faviconUrl,
      defaultTheme: body.defaultTheme,
      linkTarget: body.linkTarget,
      heroTitle: body.heroTitle,
      heroSubtitle: body.heroSubtitle,
      searchPlaceholder: body.searchPlaceholder,
      footerAbout: body.footerAbout,
      footerIcp: body.footerIcp,
      footerCopyright: body.footerCopyright,
      showEditorPicks: body.showEditorPicks,
      showLatestTools: body.showLatestTools,
      showCategories: body.showCategories,
      showSearch: body.showSearch,
    })
    
    if (!config) {
      return NextResponse.json(
        { error: '更新配置失败' },
        { status: 500 }
      )
    }
    
    return NextResponse.json({ 
      success: true, 
      config 
    })
  } catch (error) {
    console.error('更新站点配置失败:', error)
    return NextResponse.json(
      { error: '更新配置失败' },
      { status: 500 }
    )
  }
}