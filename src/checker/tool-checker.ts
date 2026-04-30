/**
 * 工具可用性检测服务
 * 优化版：更严谨的检测逻辑，区分正常、需要登录、疑似失效状态
 */

import type { CheckResult, CheckConfig, BatchCheckResult, ToolStatus } from './types'
import { DEFAULT_CHECK_CONFIG } from './types'

// 需要登录的指示关键词
const LOGIN_INDICATORS = [
  'login', 'signin', 'sign in', '登录', '注册', 'register',
  'auth', 'authentication', '请登录', '请先登录',
  '需要登录', 'need to login', 'log in to', '账号登录'
]

// 检测单个工具
export async function checkTool(
  url: string,
  name: string,
  config: Partial<CheckConfig> = {}
): Promise<CheckResult> {
  const finalConfig = { ...DEFAULT_CHECK_CONFIG, ...config }
  const startTime = Date.now()
  
  const result: CheckResult = {
    toolId: generateToolId(url),
    toolUrl: url,
    toolName: name,
    status: 'unknown',
    checkedAt: new Date().toISOString()
  }

  try {
    // 首先尝试 HEAD 请求（快速）
    const headResult = await tryHeadRequest(url, finalConfig)
    
    if (headResult.success) {
      result.statusCode = headResult.statusCode
      result.responseTime = Date.now() - startTime
      result.status = determineStatus(headResult.statusCode, headResult.redirectUrl || '')
      return result
    }
    
    // HEAD 失败，尝试 GET 请求（更可靠）
    const getResult = await tryGetRequest(url, finalConfig)
    
    if (getResult.success) {
      result.statusCode = getResult.statusCode
      result.responseTime = Date.now() - startTime
      result.status = determineStatusFromResponse(
        getResult.statusCode,
        getResult.redirectUrl || '',
        getResult.html || ''
      )
      return result
    }
    
    // 多次重试
    let lastError = getResult.error || headResult.error
    
    for (let attempt = 1; attempt <= finalConfig.retries; attempt++) {
      await sleep(1000 * attempt)
      
      const retryResult = await tryGetRequest(url, finalConfig)
      if (retryResult.success) {
        result.statusCode = retryResult.statusCode
        result.responseTime = Date.now() - startTime
        result.status = determineStatusFromResponse(
          retryResult.statusCode,
          retryResult.redirectUrl || '',
          retryResult.html || ''
        )
        return result
      }
      lastError = retryResult.error
    }
    
    // 所有重试都失败
    result.status = 'error'
    result.errorMessage = lastError || 'Connection failed'
    result.responseTime = Date.now() - startTime
    
  } catch (error) {
    result.status = 'error'
    result.errorMessage = (error as Error).message
    result.responseTime = Date.now() - startTime
  }

  return result
}

// 尝试 HEAD 请求
async function tryHeadRequest(
  url: string,
  config: CheckConfig
): Promise<{ success: boolean; statusCode?: number; redirectUrl?: string; error?: string }> {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), config.timeout)
    
    const response = await fetch(url, {
      method: 'HEAD',
      headers: {
        'User-Agent': config.userAgent
      },
      signal: controller.signal,
      redirect: 'follow'
    })
    
    clearTimeout(timeoutId)
    
    return {
      success: true,
      statusCode: response.status,
      redirectUrl: response.url
    }
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message
    }
  }
}

// 尝试 GET 请求
async function tryGetRequest(
  url: string,
  config: CheckConfig
): Promise<{ success: boolean; statusCode?: number; redirectUrl?: string; html?: string; error?: string }> {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), config.timeout)
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': config.userAgent,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      signal: controller.signal,
      redirect: 'follow'
    })
    
    clearTimeout(timeoutId)
    
    const html = await response.text()
    
    return {
      success: true,
      statusCode: response.status,
      redirectUrl: response.url,
      html: html.substring(0, 10000) // 只取前10000字符用于分析
    }
  } catch (error) {
    return {
      success: false,
      error: (error as Error).message
    }
  }
}

// 根据状态码判断工具状态（简化版，用于HEAD请求）
function determineStatus(statusCode: number, redirectUrl: string): ToolStatus {
  // 2xx 成功
  if (statusCode >= 200 && statusCode < 300) {
    return 'active'
  }
  
  // 3xx 重定向 - 检查是否重定向到登录页
  if (statusCode >= 300 && statusCode < 400) {
    const lowerRedirect = redirectUrl.toLowerCase()
    if (LOGIN_INDICATORS.some(indicator => lowerRedirect.includes(indicator.toLowerCase()))) {
      return 'inactive' // 需要登录
    }
    return 'active' // 普通重定向，视为正常
  }
  
  // 401/403 需要认证
  if (statusCode === 401 || statusCode === 403) {
    return 'inactive'
  }
  
  // 404 不存在
  if (statusCode === 404) {
    return 'inactive'
  }
  
  // 4xx 客户端错误
  if (statusCode >= 400 && statusCode < 500) {
    return 'inactive'
  }
  
  // 5xx 服务器错误
  if (statusCode >= 500) {
    return 'error'
  }
  
  return 'unknown'
}

// 根据响应内容判断工具状态（详细版，用于GET请求）
function determineStatusFromResponse(
  statusCode: number,
  redirectUrl: string,
  html: string
): ToolStatus {
  // 首先检查状态码
  if (statusCode >= 200 && statusCode < 300) {
    // 检查页面内容是否包含登录提示
    const lowerHtml = html.toLowerCase()
    const lowerRedirect = redirectUrl.toLowerCase()
    
    // 检查重定向URL
    if (LOGIN_INDICATORS.some(indicator => lowerRedirect.includes(indicator.toLowerCase()))) {
      return 'inactive'
    }
    
    // 检查页面内容中的登录表单
    const hasLoginForm =
      html.includes('type="password"') ||
      (html.includes('<form') && (
        lowerHtml.includes('login') ||
        lowerHtml.includes('signin') ||
        lowerHtml.includes('登录')
      ))
    
    // 检查是否是登录页面（短页面 + 登录关键词）
    const hasLoginPrompt =
      html.length < 5000 &&
      LOGIN_INDICATORS.some(indicator => lowerHtml.includes(indicator.toLowerCase()))
    
    if (hasLoginForm && hasLoginPrompt) {
      return 'inactive'
    }
    
    return 'active'
  }
  
  // 使用简化版判断
  return determineStatus(statusCode, redirectUrl)
}

// 批量检测工具
export async function checkTools(
  tools: Array<{ url: string; name: string }>,
  config: Partial<CheckConfig> = {}
): Promise<BatchCheckResult> {
  const startTime = Date.now()
  const finalConfig = { ...DEFAULT_CHECK_CONFIG, ...config }
  const results: CheckResult[] = []
  
  // 分批并发检测
  for (let i = 0; i < tools.length; i += finalConfig.concurrency) {
    const batch = tools.slice(i, i + finalConfig.concurrency)
    const batchResults = await Promise.all(
      batch.map(tool => checkTool(tool.url, tool.name, finalConfig))
    )
    results.push(...batchResults)
  }

  const activeCount = results.filter(r => r.status === 'active').length
  const inactiveCount = results.filter(r => r.status === 'inactive').length
  const errorCount = results.filter(r => r.status === 'error').length

  return {
    totalChecked: results.length,
    activeCount,
    inactiveCount,
    errorCount,
    results,
    startedAt: new Date(startTime).toISOString(),
    completedAt: new Date().toISOString(),
    duration: Date.now() - startTime
  }
}

// 根据状态码判断工具状态
function determineStatus(statusCode: number): ToolStatus {
  if (statusCode >= 200 && statusCode < 400) {
    return 'active'
  }
  if (statusCode >= 400 && statusCode < 500) {
    return 'inactive'
  }
  if (statusCode >= 500) {
    return 'error'
  }
  return 'unknown'
}

// 生成工具 ID
function generateToolId(url: string): string {
  return Buffer.from(url).toString('base64url').slice(0, 16)
}

// 延迟函数
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// 比较两次巡检结果，找出变化
export function compareCheckResults(
  previous: CheckResult[],
  current: CheckResult[]
): { newlyInactive: CheckResult[]; recovered: CheckResult[] } {
  const prevMap = new Map(previous.map(r => [r.toolId, r]))
  const currMap = new Map(current.map(r => [r.toolId, r]))
  
  const newlyInactive: CheckResult[] = []
  const recovered: CheckResult[] = []
  
  for (const [id, curr] of currMap) {
    const prev = prevMap.get(id)
    if (prev) {
      // 之前正常，现在异常
      if (prev.status === 'active' && (curr.status === 'inactive' || curr.status === 'error')) {
        newlyInactive.push(curr)
      }
      // 之前异常，现在恢复
      if ((prev.status === 'inactive' || prev.status === 'error') && curr.status === 'active') {
        recovered.push(curr)
      }
    }
  }
  
  return { newlyInactive, recovered }
}