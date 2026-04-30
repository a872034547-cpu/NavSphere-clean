/**
 * 采集 API 路由
 */

import { NextRequest, NextResponse } from 'next/server'
import { DEFAULT_SOURCES, getSourceById } from '@/collector/sources'
import { parseHtmlPage } from '@/collector/parsers/html-parser'
import { searchGitHubProjects, parseGitHubReadme } from '@/collector/parsers/github-parser'
import { deduplicateTools } from '@/collector/dedup'
import { classifyTool } from '@/collector/classifier'
import type { RawToolData, CollectResult } from '@/collector/types'

// 采集单个源
async function collectFromSource(sourceId: string): Promise<CollectResult> {
  const startTime = Date.now()
  const source = getSourceById(sourceId)
  
  if (!source) {
    return {
      source: sourceId,
      success: false,
      toolsFound: 0,
      toolsNew: 0,
      toolsDuplicate: 0,
      error: 'Source not found',
      duration: Date.now() - startTime,
      collectedAt: new Date().toISOString()
    }
  }

  try {
    let tools: RawToolData[] = []

    switch (source.type) {
      case 'navigation':
        // 抓取导航站页面
        const response = await fetch(source.url, {
          headers: source.config.request?.headers || {},
          signal: AbortSignal.timeout(source.config.request?.timeout || 30000)
        })
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        
        const html = await response.text()
        tools = await parseHtmlPage(html, source)
        break

      case 'github':
        // GitHub 项目采集
        if (source.config.github?.topic) {
          tools = await searchGitHubProjects(source.config.github.topic, {
            language: source.config.github.language,
            stars: source.config.github.stars
          })
        } else {
          // 解析 README
          const repoName = source.url.split('/').slice(-2).join('/')
          tools = await parseGitHubReadme(repoName)
        }
        break

      default:
        throw new Error(`Unsupported source type: ${source.type}`)
    }

    // 去重（这里简化处理，实际应从数据库获取已存在的工具）
    const { unique, duplicates } = deduplicateTools(tools, [])

    // 分类
    const classified = unique.map(tool => ({
      ...tool,
      classification: classifyTool(tool)
    }))

    return {
      source: sourceId,
      success: true,
      toolsFound: tools.length,
      toolsNew: unique.length,
      toolsDuplicate: duplicates.length,
      duration: Date.now() - startTime,
      collectedAt: new Date().toISOString()
    }
  } catch (error) {
    return {
      source: sourceId,
      success: false,
      toolsFound: 0,
      toolsNew: 0,
      toolsDuplicate: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
      duration: Date.now() - startTime,
      collectedAt: new Date().toISOString()
    }
  }
}

// GET: 获取采集源列表和状态
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const action = searchParams.get('action')

  if (action === 'sources') {
    // 返回采集源列表
    return NextResponse.json({
      success: true,
      sources: DEFAULT_SOURCES.map(s => ({
        id: s.id,
        name: s.name,
        type: s.type,
        url: s.url,
        enabled: s.enabled,
        lastCollected: s.lastCollected
      }))
    })
  }

  if (action === 'stats') {
    // 返回采集统计
    return NextResponse.json({
      success: true,
      stats: {
        totalSources: DEFAULT_SOURCES.length,
        enabledSources: DEFAULT_SOURCES.filter(s => s.enabled).length,
        byType: {
          navigation: DEFAULT_SOURCES.filter(s => s.type === 'navigation').length,
          github: DEFAULT_SOURCES.filter(s => s.type === 'github').length
        }
      }
    })
  }

  return NextResponse.json({
    success: false,
    error: 'Invalid action'
  }, { status: 400 })
}

// POST: 执行采集
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { sourceId, action } = body

    if (action === 'collect' && sourceId) {
      // 采集单个源
      const result = await collectFromSource(sourceId)
      return NextResponse.json(result)
    }

    if (action === 'collect-all') {
      // 采集所有启用的源
      const enabledSources = DEFAULT_SOURCES.filter(s => s.enabled)
      const results = await Promise.all(
        enabledSources.map(s => collectFromSource(s.id))
      )

      return NextResponse.json({
        success: true,
        results,
        summary: {
          total: results.length,
          successful: results.filter(r => r.success).length,
          failed: results.filter(r => !r.success).length,
          totalToolsFound: results.reduce((sum, r) => sum + r.toolsFound, 0),
          totalToolsNew: results.reduce((sum, r) => sum + r.toolsNew, 0)
        }
      })
    }

    return NextResponse.json({
      success: false,
      error: 'Invalid action'
    }, { status: 400 })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}