/**
 * 采集源管理 API
 * 支持数据库存储和内置采集源
 */

import { NextRequest, NextResponse } from 'next/server'
import { collectSourceService } from '@/lib/db'
import { SEARCH_ENGINES, NAVIGATION_SITES } from '@/lib/collector/fetcher'

// 获取所有采集源（数据库 + 内置源，数据库配置覆盖内置源）
export async function GET() {
  try {
    // 从数据库获取所有采集源（包括对内置源的覆盖配置）
    const dbSources = await collectSourceService.getAll()
    const dbSourcesMap = new Map(dbSources.map(s => [s.id, s]))
    
    // 构建内置采集源列表
    const builtInSources = [
      // 搜索引擎
      ...SEARCH_ENGINES.map((engine, i) => {
        const id = `search-${i}`
        const dbOverride = dbSourcesMap.get(id)
        return {
          id,
          name: engine.name,
          type: 'api',
          url: engine.url,
          config: {
            note: engine.note || '',
            keywords: ['在线工具', '免费工具', '免登录工具'],
            ...(dbOverride?.config || {})
          },
          enabled: dbOverride?.enabled !== undefined ? dbOverride.enabled : (engine.enabled !== false),
          lastCollectAt: dbOverride?.lastCollectAt || null,
          collectCount: dbOverride?.collectCount || 0,
          createdAt: dbOverride?.createdAt || new Date().toISOString(),
          updatedAt: dbOverride?.updatedAt || new Date().toISOString(),
          isBuiltIn: true
        }
      }),
      // 导航站
      ...NAVIGATION_SITES.map((site, i) => {
        const id = `nav-${i}`
        const dbOverride = dbSourcesMap.get(id)
        return {
          id,
          name: site.name,
          type: 'navigation',
          url: site.url,
          config: dbOverride?.config || {},
          enabled: dbOverride?.enabled !== undefined ? dbOverride.enabled : true,
          lastCollectAt: dbOverride?.lastCollectAt || null,
          collectCount: dbOverride?.collectCount || 0,
          createdAt: dbOverride?.createdAt || new Date().toISOString(),
          updatedAt: dbOverride?.updatedAt || new Date().toISOString(),
          isBuiltIn: true
        }
      })
    ]
    
    // 过滤掉数据库中已在内置源中的记录，只保留自定义源
    const customSources = dbSources.filter(s =>
      !s.id.startsWith('search-') && !s.id.startsWith('nav-')
    )
    
    // 过滤掉被隐藏的内置源（enabled=false）
    const visibleBuiltInSources = builtInSources.filter(s => s.enabled !== false)
    
    // 合并自定义源和可见的内置源
    const sources = [...customSources, ...visibleBuiltInSources]
    
    return NextResponse.json({ sources })
  } catch (error) {
    console.error('获取采集源失败:', error)
    return NextResponse.json({ sources: [], error: '获取采集源失败' })
  }
}

// 添加采集源
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, type, url, config, enabled } = body
    
    if (!name || !type || !url) {
      return NextResponse.json({ 
        error: '缺少必要参数',
        hint: '请提供名称、类型和URL'
      }, { status: 400 })
    }
    
    const source = await collectSourceService.add({
      name,
      type,
      url,
      config: config || {},
      enabled: enabled !== false
    })
    
    if (!source) {
      return NextResponse.json({ 
        error: '添加采集源失败',
        hint: '请检查数据库连接'
      }, { status: 500 })
    }
    
    return NextResponse.json({ 
      success: true, 
      source,
      message: '采集源添加成功'
    })
  } catch (error) {
    console.error('添加采集源失败:', error)
    return NextResponse.json({ 
      error: '添加采集源失败',
      message: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}

// 更新采集源
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updates } = body
    
    if (!id) {
      return NextResponse.json({ error: '缺少采集源ID' }, { status: 400 })
    }
    
    // 检查是否是内置源
    const isBuiltIn = id.startsWith('search-') || id.startsWith('nav-')
    
    if (isBuiltIn) {
      // 对于内置源，只允许修改enabled状态，存储到数据库作为覆盖配置
      const existingOverride = await collectSourceService.getById(id)
      
      if (existingOverride) {
        // 已有覆盖配置，更新它
        const source = await collectSourceService.update(id, updates)
        return NextResponse.json({
          success: true,
          source,
          message: '采集源更新成功'
        })
      } else {
        // 创建覆盖配置
        const builtInSource = getBuiltInSourceById(id)
        if (!builtInSource) {
          return NextResponse.json({ error: '内置采集源不存在' }, { status: 404 })
        }
        
        // 将内置源配置复制到数据库，并应用更新
        const source = await collectSourceService.add({
          id: id, // 使用相同的ID
          name: builtInSource.name,
          type: builtInSource.type,
          url: builtInSource.url,
          config: { ...builtInSource.config, ...updates.config },
          enabled: updates.enabled !== undefined ? updates.enabled : builtInSource.enabled
        })
        
        return NextResponse.json({
          success: true,
          source,
          message: '采集源配置已保存'
        })
      }
    }
    
    const source = await collectSourceService.update(id, updates)
    
    if (!source) {
      return NextResponse.json({
        error: '更新采集源失败',
        hint: '采集源不存在或数据库连接失败'
      }, { status: 500 })
    }
    
    return NextResponse.json({
      success: true,
      source,
      message: '采集源更新成功'
    })
  } catch (error) {
    console.error('更新采集源失败:', error)
    return NextResponse.json({ error: '更新失败' }, { status: 500 })
  }
}

// 获取内置源信息
function getBuiltInSourceById(id: string): {
  id: string
  name: string
  type: 'navigation' | 'github' | 'api'
  url: string
  config: Record<string, unknown>
  enabled: boolean
} | null {
  if (id.startsWith('search-')) {
    const index = parseInt(id.replace('search-', ''))
    const engine = SEARCH_ENGINES[index]
    if (engine) {
      return {
        id,
        name: engine.name,
        type: 'api' as const,
        url: engine.url,
        config: { note: engine.note || '', keywords: ['在线工具', '免费工具'] },
        enabled: engine.enabled !== false
      }
    }
  } else if (id.startsWith('nav-')) {
    const index = parseInt(id.replace('nav-', ''))
    const site = NAVIGATION_SITES[index]
    if (site) {
      return {
        id,
        name: site.name,
        type: 'navigation' as const,
        url: site.url,
        config: {},
        enabled: true
      }
    }
  }
  return null
}

// 删除采集源（对于内置源，通过设置 enabled=false 来隐藏）
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    
    if (!id) {
      return NextResponse.json({ error: '缺少采集源ID' }, { status: 400 })
    }
    
    // 检查是否是内置源
    const isBuiltIn = id.startsWith('search-') || id.startsWith('nav-')
    
    if (isBuiltIn) {
      // 对于内置源，在数据库中创建/更新一条记录，设置 enabled=false 来隐藏它
      const builtInSource = getBuiltInSourceById(id)
      if (!builtInSource) {
        return NextResponse.json({ error: '内置采集源不存在' }, { status: 404 })
      }
      
      // 检查是否已有覆盖配置
      const existingOverride = await collectSourceService.getById(id)
      if (existingOverride) {
        // 更新为禁用状态
        await collectSourceService.update(id, { enabled: false })
      } else {
        // 创建一条禁用的记录
        await collectSourceService.add({
          id,
          name: builtInSource.name,
          type: builtInSource.type,
          url: builtInSource.url,
          config: builtInSource.config,
          enabled: false
        })
      }
      
      return NextResponse.json({
        success: true,
        message: '已隐藏内置采集源'
      })
    }
    
    const success = await collectSourceService.delete(id)
    
    if (!success) {
      return NextResponse.json({
        error: '删除采集源失败',
        hint: '采集源不存在或数据库连接失败'
      }, { status: 500 })
    }
    
    return NextResponse.json({
      success: true,
      message: '采集源已删除'
    })
  } catch (error) {
    console.error('删除采集源失败:', error)
    return NextResponse.json({ error: '删除失败' }, { status: 500 })
  }
}
