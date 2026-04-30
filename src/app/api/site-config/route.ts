/**
 * 公开的站点配置 API
 * 前台页面使用此 API 获取站点配置
 */

import { NextResponse } from 'next/server'
import { siteConfigService } from '@/lib/db'
import { DEFAULT_SITE_CONFIG } from '@/types/site'

// 获取站点配置（公开接口）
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
    // 出错时返回默认配置
    return NextResponse.json({
      config: {
        id: 'default',
        ...DEFAULT_SITE_CONFIG,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    })
  }
}
