/**
 * 定时采集 API
 * 用于 Vercel Cron 或外部定时任务调用
 */

import { NextRequest, NextResponse } from 'next/server'
import { collectSourceService, pendingToolService, collectHistoryService } from '@/lib/db'

// 验证请求来源（可选，用于安全验证）
const verifyRequest = (request: NextRequest): boolean => {
  // 检查 Authorization header
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  
  // 如果设置了 CRON_SECRET，则验证
  if (cronSecret) {
    return authHeader === `Bearer ${cronSecret}`
  }
  
  // 开发环境允许所有请求
  return true
}

// 执行定时采集
export async function GET(request: NextRequest) {
  // 验证请求
  if (!verifyRequest(request)) {
    return NextResponse.json({ error: '未授权' }, { status: 401 })
  }
  
  console.log('[Cron] 开始执行定时采集任务...')
  
  try {
    // 获取所有启用的采集源
    const sources = await collectSourceService.getEnabled()
    
    if (sources.length === 0) {
      console.log('[Cron] 没有启用的采集源')
      return NextResponse.json({ 
        success: true, 
        message: '没有启用的采集源' 
      })
    }
    
    // 创建采集历史记录
    const history = await collectHistoryService.create({
      sourceId: null,
      status: 'running',
      toolsFound: 0,
      toolsAdded: 0,
      errorMessage: null
    })
    
    if (!history) {
      console.error('[Cron] 创建采集记录失败')
      return NextResponse.json({ error: '创建采集记录失败' }, { status: 500 })
    }
    
    let totalFound = 0
    let totalAdded = 0
    const errors: string[] = []
    
    // 遍历所有采集源执行采集
    for (const source of sources) {
      try {
        console.log(`[Cron] 正在采集: ${source.name} (${source.type})`)
        
        // 执行采集（这里需要实现具体的采集逻辑）
        const tools = await collectFromSource(source)
        totalFound += tools.length
        
        // 添加到待审核表
        for (const tool of tools) {
          try {
            await pendingToolService.add({
              name: tool.name,
              url: tool.url,
              categoryId: null,
              tags: tool.tags || [],
              summary: tool.summary || '',
              sourceId: source.id,
              sourceType: source.type,
              rawData: { ...tool },
              detectionStatus: 'pending',
              detectionReason: null,
              isLoginFree: null,
              isFree: null,
              sourceKeyword: null,
              collectedAt: new Date().toISOString()
            })
            totalAdded++
          } catch (err) {
            console.error(`[Cron] 添加工具失败: ${tool.name}`, err)
          }
        }
        
        // 更新采集源状态
        await collectSourceService.update(source.id, {
          lastCollectAt: new Date().toISOString(),
          collectCount: source.collectCount + 1
        })
        
        console.log(`[Cron] 采集完成: ${source.name}, 发现 ${tools.length} 个工具`)
      } catch (err) {
        const errorMsg = `采集源 ${source.name} 失败: ${err}`
        console.error(`[Cron] ${errorMsg}`)
        errors.push(errorMsg)
      }
    }
    
    // 更新采集历史
    await collectHistoryService.update(history.id, {
      status: errors.length === sources.length ? 'failed' : 'completed',
      toolsFound: totalFound,
      toolsAdded: totalAdded,
      errorMessage: errors.length > 0 ? errors.join('; ') : null,
      completedAt: new Date().toISOString()
    })
    
    console.log(`[Cron] 定时采集完成: 发现 ${totalFound} 个工具, 新增 ${totalAdded} 个`)
    
    return NextResponse.json({
      success: true,
      message: '定时采集完成',
      stats: {
        sourcesProcessed: sources.length,
        toolsFound: totalFound,
        toolsAdded: totalAdded,
        errors: errors.length > 0 ? errors : undefined
      }
    })
  } catch (error) {
    console.error('[Cron] 定时采集失败:', error)
    return NextResponse.json({ 
      error: '定时采集失败', 
      message: String(error) 
    }, { status: 500 })
  }
}

// 采集工具数据类型
interface CollectedTool {
  name: string
  url: string
  tags?: string[]
  summary?: string
}

// 从采集源采集工具（具体实现）
async function collectFromSource(source: { id: string; name: string; type: string; url: string; config: Record<string, unknown> }): Promise<CollectedTool[]> {
  // 根据采集源类型调用不同的采集器
  switch (source.type) {
    case 'github':
      return collectFromGitHub(source)
    case 'navigation':
      return collectFromNavigation(source)
    case 'api':
      return collectFromApi(source)
    default:
      console.warn(`[Cron] 未知的采集源类型: ${source.type}`)
      return []
  }
}

// GitHub 采集器
async function collectFromGitHub(source: { url: string; config: Record<string, unknown> }) {
  // TODO: 实现 GitHub trending 或搜索的采集逻辑
  // 可以使用 GitHub API 获取热门项目
  console.log('[Cron] GitHub 采集器暂未实现')
  return []
}

// 导航站采集器
async function collectFromNavigation(source: { url: string; config: Record<string, unknown> }) {
  // TODO: 实现导航站的采集逻辑
  // 需要解析 HTML 页面，提取工具链接和信息
  console.log('[Cron] 导航站采集器暂未实现')
  return []
}

// API 采集器
async function collectFromApi(source: { url: string; config: Record<string, unknown> }) {
  // TODO: 实现 API 类型的采集逻辑
  // 调用 API 获取数据并解析
  console.log('[Cron] API 采集器暂未实现')
  return []
}