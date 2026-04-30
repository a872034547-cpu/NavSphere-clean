/**
 * 工具状态自动检测 API
 * 用于定时任务调用，自动检测所有工具的可用性状态
 */

import { NextResponse } from 'next/server'
import { toolService } from '@/lib/db'
import { checkTools } from '@/checker/tool-checker'
import type { CheckStatus } from '@/types/tool'

// 检测配置
const CHECK_CONFIG = {
  timeout: 30000,      // 30秒超时（增加响应时间）
  retries: 3,          // 重试3次
  concurrency: 3       // 并发3个（减少并发以提高准确性）
}

// 将checker状态映射到Tool状态
// active: 正常访问
// inactive: 需要登录（检测到登录提示或重定向到登录页）
// error: 疑似失效（网络错误、服务器错误等）
// unknown: 待检测
function mapStatus(status: string, statusCode?: number): CheckStatus {
  switch (status) {
    case 'active':
      return 'normal'
    case 'inactive':
      // 401/403 明确需要认证
      if (statusCode === 401 || statusCode === 403) {
        return 'need_login'
      }
      // 404 页面不存在，视为失效
      if (statusCode === 404) {
        return 'suspected_failed'
      }
      // 其他情况（登录页面重定向等）视为需要登录
      return 'need_login'
    case 'error':
      // 5xx 服务器错误，视为疑似失效
      if (statusCode && statusCode >= 500) {
        return 'suspected_failed'
      }
      // 网络错误等，也视为疑似失效
      return 'suspected_failed'
    case 'unknown':
    default:
      return 'pending'
  }
}

export async function GET(request: Request) {
  try {
    // 验证授权（简单的token验证，用于定时任务）
    const url = new URL(request.url)
    const token = url.searchParams.get('token')
    const authHeader = request.headers.get('authorization')
    
    // 检查授权
    const cronSecret = process.env.CRON_SECRET || 'tool-go-check-2024'
    const isAuthorized = token === cronSecret || 
                         authHeader === `Bearer ${cronSecret}`
    
    if (!isAuthorized) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    console.log('[Tool Checker] Starting tool status check...')
    const startTime = Date.now()

    // 获取所有启用的工具
    const tools = await toolService.getEnabled()
    
    if (tools.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No tools to check',
        totalChecked: 0
      })
    }

    console.log(`[Tool Checker] Found ${tools.length} tools to check`)

    // 准备检测数据
    const toolsToCheck = tools.map(tool => ({
      url: tool.url,
      name: tool.name
    }))

    // 执行批量检测
    const checkResult = await checkTools(toolsToCheck, CHECK_CONFIG)

    // 更新数据库中的工具状态
    let updatedCount = 0
    let errorCount = 0

    for (const result of checkResult.results) {
      try {
        const newStatus = mapStatus(result.status, result.statusCode)
        const now = new Date().toISOString()

        // 更新工具状态
        await toolService.update(result.toolId, {
          checkStatus: newStatus,
          lastCheckTime: now,
          // 如果有响应信息，也更新
          ...(result.statusCode && { httpStatus: result.statusCode }),
          ...(result.responseTime && { responseTime: result.responseTime })
        })
        
        updatedCount++
      } catch (err) {
        console.error(`[Tool Checker] Failed to update tool ${result.toolId}:`, err)
        errorCount++
      }
    }

    const duration = Date.now() - startTime
    console.log(`[Tool Checker] Completed in ${duration}ms. Updated: ${updatedCount}, Errors: ${errorCount}`)

    return NextResponse.json({
      success: true,
      message: 'Tool status check completed',
      summary: {
        totalChecked: checkResult.totalChecked,
        activeCount: checkResult.activeCount,
        inactiveCount: checkResult.inactiveCount,
        errorCount: checkResult.errorCount,
        updatedCount,
        updateErrors: errorCount
      },
      duration,
      startedAt: checkResult.startedAt,
      completedAt: checkResult.completedAt
    })

  } catch (error) {
    console.error('[Tool Checker] Error:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Check failed',
        message: (error as Error).message 
      },
      { status: 500 }
    )
  }
}

// 也支持POST请求
export const POST = GET
