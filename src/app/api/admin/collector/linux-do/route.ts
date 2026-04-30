/**
 * Linux.do 帖子采集 API
 * 解析帖子内容中的链接，自动检测可访问性
 */

import { NextRequest, NextResponse } from 'next/server'
import { pendingToolService, categoryService } from '@/lib/db'

// 解析帖子内容中的工具链接
function parseLinuxDoPost(content: string): Array<{ name: string; url: string; description: string }> {
  const tools: Array<{ name: string; url: string; description: string }> = []
  const lines = content.split('\n')
  
  for (const line of lines) {
    // 匹配多种格式：
    // 1. [名称](链接) - 描述
    // 2. **名称** - 链接
    // 3. 名称：链接
    // 4. 数字. 名称 - 链接
    // 5. 名称 | 链接
    
    // Markdown链接格式 [名称](链接)
    const mdLinkMatch = line.match(/\[([^\]]+)\]\(([^)]+)\)/)
    if (mdLinkMatch) {
      const name = mdLinkMatch[1].trim()
      const url = mdLinkMatch[2].trim()
      // 提取描述（链接后面的内容）
      const descMatch = line.match(/\[([^\]]+)\]\(([^)]+)\)\s*[-–—:]\s*(.+)$/)
      const description = descMatch ? descMatch[3].trim() : ''
      
      if (url.startsWith('http')) {
        tools.push({ name, url, description })
        continue
      }
    }
    
    // **名称** 格式
    const boldMatch = line.match(/\*\*([^*]+)\*\*\s*[-–—:]\s*(https?:\/\/[^\s]+)/)
    if (boldMatch) {
      tools.push({
        name: boldMatch[1].trim(),
        url: boldMatch[2].trim(),
        description: ''
      })
      continue
    }
    
    // 名称：链接 或 名称 - 链接
    const nameUrlMatch = line.match(/^(?:\d+\.?\s*)?([^:–—]+)\s*[:–—]\s*(https?:\/\/[^\s]+)/)
    if (nameUrlMatch) {
      tools.push({
        name: nameUrlMatch[1].trim(),
        url: nameUrlMatch[2].trim(),
        description: ''
      })
      continue
    }
    
    // 名称 | 链接
    const pipeMatch = line.match(/^(?:\d+\.?\s*)?([^|]+)\s*\|\s*(https?:\/\/[^\s]+)/)
    if (pipeMatch) {
      tools.push({
        name: pipeMatch[1].trim(),
        url: pipeMatch[2].trim(),
        description: ''
      })
      continue
    }
    
    // 直接的URL（前面可能有名称）
    const urlMatch = line.match(/(https?:\/\/[^\s]+)/)
    if (urlMatch) {
      const url = urlMatch[1].trim()
      // 尝试从行首提取名称
      const beforeUrl = line.substring(0, line.indexOf(url)).trim()
      const name = beforeUrl.replace(/^[\d.]+\s*/, '').replace(/[-–—:]\s*$/, '').trim() || url
      
      if (url.startsWith('http')) {
        tools.push({ name, url, description: '' })
      }
    }
  }
  
  // 去重
  const uniqueTools = tools.filter((tool, index) => 
    tools.findIndex(t => t.url === tool.url) === index
  )
  
  return uniqueTools
}

// 检测单个URL的可访问性
async function checkUrlAccessibility(url: string): Promise<{
  accessible: boolean
  responseTime: number
  statusCode: number
  error?: string
}> {
  const startTime = Date.now()
  
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      signal: controller.signal,
      redirect: 'follow'
    })
    
    clearTimeout(timeoutId)
    
    return {
      accessible: response.status >= 200 && response.status < 400,
      responseTime: Date.now() - startTime,
      statusCode: response.status
    }
  } catch (error) {
    return {
      accessible: false,
      responseTime: Date.now() - startTime,
      statusCode: 0,
      error: (error as Error).message
    }
  }
}

// 解析帖子并检测链接
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { content, postUrl } = body
    
    if (!content) {
      return NextResponse.json({ error: '缺少帖子内容' }, { status: 400 })
    }
    
    // 解析帖子内容
    const parsedTools = parseLinuxDoPost(content)
    
    if (parsedTools.length === 0) {
      return NextResponse.json({ 
        error: '未找到有效的工具链接',
        hint: '请确保帖子包含 http/https 链接'
      }, { status: 400 })
    }
    
    // 检测每个链接的可访问性
    const checkedTools = await Promise.all(
      parsedTools.map(async (tool) => {
        const checkResult = await checkUrlAccessibility(tool.url)
        return {
          ...tool,
          ...checkResult,
          status: checkResult.accessible ? 'accessible' : 'failed'
        }
      })
    )
    
    // 按可访问性排序
    const accessibleTools = checkedTools.filter(t => t.accessible)
    const failedTools = checkedTools.filter(t => !t.accessible)
    
    return NextResponse.json({
      success: true,
      total: checkedTools.length,
      accessible: accessibleTools.length,
      failed: failedTools.length,
      tools: checkedTools,
      postUrl
    })
  } catch (error) {
    console.error('Linux.do 采集失败:', error)
    return NextResponse.json({ error: '采集失败' }, { status: 500 })
  }
}

// 提交审核（保存到待审核队列）
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { tools, postUrl } = body
    
    if (!tools || !Array.isArray(tools)) {
      return NextResponse.json({ error: '缺少工具列表' }, { status: 400 })
    }
    
    // 获取 linux-do 分类
    const categories = await categoryService.getAll()
    const linuxDoCategory = categories.find(c => c.id === 'linux-do')
    
    if (!linuxDoCategory) {
      return NextResponse.json({ error: 'linux-do 分类不存在' }, { status: 400 })
    }
    
    // 保存到待审核队列
    const savedTools = []
    for (const tool of tools) {
      try {
        const pendingTool = await pendingToolService.add({
          name: tool.name,
          url: tool.url,
          summary: tool.description || '',
          categoryId: 'linux-do',
          tags: [],
          sourceId: null,
          sourceType: 'linux.do',
          rawData: {
            responseTime: tool.responseTime,
            statusCode: tool.statusCode,
            source: 'linux.do',
            postUrl: postUrl || ''
          }
        })
        
        if (pendingTool) {
          savedTools.push(pendingTool)
        }
      } catch (err) {
        console.error(`保存工具失败: ${tool.name}`, err)
      }
    }
    
    return NextResponse.json({
      success: true,
      saved: savedTools.length,
      tools: savedTools
    })
  } catch (error) {
    console.error('提交审核失败:', error)
    return NextResponse.json({ error: '提交失败' }, { status: 500 })
  }
}