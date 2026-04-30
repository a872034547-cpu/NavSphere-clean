/**
 * 流式采集 API - 支持实时进度更新
 * 使用 Server-Sent Events (SSE) 推送采集进度
 */

import { NextRequest } from 'next/server'
import { categoryService, toolService } from '@/lib/db'
import {
  collectFromNavigationSite,
  collectFromSearchEngine,
  NAVIGATION_SITES,
  SEARCH_ENGINES,
  DEFAULT_SEARCH_KEYWORDS,
  type CollectedTool
} from '@/lib/collector/fetcher'

// 进度事件类型
interface ProgressEvent {
  type: 'start' | 'progress' | 'source_start' | 'source_complete' | 'tool_found' | 'complete' | 'error'
  message: string
  current?: number
  total?: number
  percentage?: number
  sourceName?: string
  toolName?: string
  toolUrl?: string
  toolsFound?: number
  toolsAdded?: number
  errors?: string[]
  estimatedTimeRemaining?: number // 秒
}

// 检测是否需要登录
async function detectLoginRequirement(url: string): Promise<boolean> {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      signal: controller.signal,
      redirect: 'follow'
    })
    
    clearTimeout(timeoutId)
    
    const html = await response.text()
    const lowerHtml = html.toLowerCase()
    
    const loginIndicators = [
      'login', 'signin', 'sign in', '登录', '注册', 'register',
      'auth', 'authentication', '请登录', '请先登录',
      '需要登录', 'need to login', 'log in to'
    ]
    
    const hasLoginForm = 
      html.includes('type="password"') ||
      html.includes('type="email"') && html.includes('password') ||
      lowerHtml.includes('<form') && (
        lowerHtml.includes('login') || 
        lowerHtml.includes('signin') ||
        lowerHtml.includes('登录')
      )
    
    const redirectedToLogin = 
      response.url.includes('/login') ||
      response.url.includes('/signin') ||
      response.url.includes('/auth') ||
      response.url.includes('/register')
    
    const hasLoginPrompt = loginIndicators.some(indicator => 
      lowerHtml.includes(indicator.toLowerCase())
    )
    
    const isShortPageWithLogin = html.length < 5000 && hasLoginPrompt
    
    return hasLoginForm || redirectedToLogin || isShortPageWithLogin
  } catch (error) {
    return false
  }
}

// 匹配分类
async function matchCategory(name: string, description: string, categories: { id: string; name: string }[]): Promise<string | null> {
  const text = `${name} ${description}`.toLowerCase()
  
  const categoryKeywords: Record<string, string[]> = {
    'image': ['图片', '压缩', '裁剪', '抠图', '格式转换', 'OCR', '证件照', 'image', 'compress', 'crop', 'img'],
    'pdf': ['pdf', 'PDF', '转换', '合并', '拆分', '编辑'],
    'video': ['视频', '音频', '压缩', '提取', '字幕', '去水印', 'video', 'audio', 'mp4', 'mp3'],
    'text': ['文本', '排版', '清洗', '字数', '翻译', 'markdown', 'text', 'word', '编辑'],
    'ai': ['AI', '人工智能', '写作', '绘图', 'PPT', 'GPT', 'chatgpt', 'ai', '智能', '大模型'],
    'dev': ['JSON', '正则', '时间戳', '编码', '解码', '接口', '调试', 'json', 'regex', 'api', 'developer', '开发'],
    'design': ['配色', '图标', '字体', '海报', '封面', '设计', 'design', 'color', 'icon', 'font'],
    'media': ['标题', '字幕', '热词', '封面', '新媒体', '运营', '抖音', '小红书', '公众号'],
    'life': ['二维码', '单位', '换算', '日期', '查询', '天气', '汇率', 'qrcode', 'calculator', '计算'],
    'webmaster': ['SEO', '链接', '检测', '截图', '站长', '域名', 'seo', 'domain', 'site']
  }
  
  for (const [categoryId, keywords] of Object.entries(categoryKeywords)) {
    for (const keyword of keywords) {
      if (text.includes(keyword.toLowerCase())) {
        const matched = categories.find(c => 
          c.id.toLowerCase().includes(categoryId) ||
          c.name.toLowerCase().includes(keyword.toLowerCase())
        )
        if (matched) return matched.id
      }
    }
  }
  
  return null
}

// 创建 SSE 编码器
function createSSEEncoder() {
  const encoder = new TextEncoder()
  return {
    encode: (event: ProgressEvent) => {
      return encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
    }
  }
}

// 流式采集 API
export async function POST(request: NextRequest) {
  const body = await request.json()
  const { sourceType, sourceName, keywords, useNavigationSites, useSearch } = body
  
  const stream = new ReadableStream({
    async start(controller) {
      const sse = createSSEEncoder()
      const startTime = Date.now()
      
      const sendEvent = (event: ProgressEvent) => {
        controller.enqueue(sse.encode(event))
      }
      
      let toolsFound = 0
      let toolsAdded = 0
      const errors: string[] = []
      const allTools: CollectedTool[] = []
      
      // 获取分类列表
      let categories: { id: string; name: string }[] = []
      try {
        categories = await categoryService.getAll()
      } catch (e) {
        console.log('获取分类失败，使用默认分类')
      }
      
      // 计算总任务数
      let totalTasks = 0
      let currentTask = 0
      
      if (sourceType === 'search' && sourceName) {
        const searchKeywords = keywords && keywords.length > 0
          ? (Array.isArray(keywords) ? keywords : [keywords])
          : DEFAULT_SEARCH_KEYWORDS
        totalTasks = Math.min(searchKeywords.length, 5)
      } else {
        // 默认采集
        if (useSearch !== false) {
          totalTasks += SEARCH_ENGINES.filter(e => e.enabled !== false).length * 3
        }
        if (useNavigationSites !== false) {
          totalTasks += Math.min(NAVIGATION_SITES.length, 2)
        }
      }
      
      // 发送开始事件
      sendEvent({
        type: 'start',
        message: '开始采集...',
        current: 0,
        total: totalTasks,
        percentage: 0
      })
      
      try {
        // 根据采集源类型执行采集
        if (sourceType === 'search' && sourceName) {
          const engine = SEARCH_ENGINES.find(e => e.name === sourceName)
          if (engine) {
            sendEvent({
              type: 'source_start',
              message: `正在从 ${engine.name} 采集...`,
              sourceName: engine.name,
              current: currentTask,
              total: totalTasks,
              percentage: 0
            })
            
            const searchKeywords = keywords && keywords.length > 0
              ? (Array.isArray(keywords) ? keywords : [keywords])
              : DEFAULT_SEARCH_KEYWORDS
            
            for (const keyword of searchKeywords.slice(0, 5)) {
              try {
                currentTask++
                const elapsed = (Date.now() - startTime) / 1000
                const avgTimePerTask = elapsed / currentTask
                const estimatedTimeRemaining = Math.round(avgTimePerTask * (totalTasks - currentTask))
                
                sendEvent({
                  type: 'progress',
                  message: `正在搜索: "${keyword}"`,
                  current: currentTask,
                  total: totalTasks,
                  percentage: Math.round((currentTask / totalTasks) * 100),
                  estimatedTimeRemaining
                })
                
                const tools = await collectFromSearchEngine(engine, keyword)
                
                for (const tool of tools) {
                  allTools.push(tool)
                  toolsFound++
                  sendEvent({
                    type: 'tool_found',
                    message: `发现工具: ${tool.name}`,
                    toolName: tool.name,
                    toolUrl: tool.url,
                    toolsFound,
                    current: currentTask,
                    total: totalTasks,
                    percentage: Math.round((currentTask / totalTasks) * 100)
                  })
                }
              } catch (err) {
                errors.push(`搜索引擎 ${engine.name} 关键词 ${keyword} 采集失败: ${err}`)
              }
            }
            
            sendEvent({
              type: 'source_complete',
              message: `${engine.name} 采集完成`,
              sourceName: engine.name,
              current: currentTask,
              total: totalTasks,
              percentage: Math.round((currentTask / totalTasks) * 100)
            })
          }
        } else if (sourceType === 'navigation' && sourceName) {
          const site = NAVIGATION_SITES.find(s => s.name === sourceName)
          if (site) {
            totalTasks = 1
            sendEvent({
              type: 'source_start',
              message: `正在从 ${site.name} 采集...`,
              sourceName: site.name,
              current: 0,
              total: 1,
              percentage: 0
            })
            
            try {
              const tools = await collectFromNavigationSite(site)
              
              for (const tool of tools) {
                allTools.push(tool)
                toolsFound++
                sendEvent({
                  type: 'tool_found',
                  message: `发现工具: ${tool.name}`,
                  toolName: tool.name,
                  toolUrl: tool.url,
                  toolsFound,
                  current: 1,
                  total: 1,
                  percentage: 100
                })
              }
            } catch (err) {
              errors.push(`导航站 ${site.name} 采集失败: ${err}`)
            }
            
            currentTask = 1
            sendEvent({
              type: 'source_complete',
              message: `${site.name} 采集完成`,
              sourceName: site.name,
              current: 1,
              total: 1,
              percentage: 100
            })
          }
        } else {
          // 默认采集：从所有启用的源采集
          if (useSearch !== false) {
            const enabledEngines = SEARCH_ENGINES.filter(e => e.enabled !== false).slice(0, 2)
            const searchKeywords = keywords && keywords.length > 0
              ? (Array.isArray(keywords) ? keywords : [keywords])
              : DEFAULT_SEARCH_KEYWORDS
            
            for (const engine of enabledEngines) {
              sendEvent({
                type: 'source_start',
                message: `正在从 ${engine.name} 采集...`,
                sourceName: engine.name,
                current: currentTask,
                total: totalTasks,
                percentage: Math.round((currentTask / totalTasks) * 100)
              })
              
              for (const keyword of searchKeywords.slice(0, 3)) {
                try {
                  currentTask++
                  const elapsed = (Date.now() - startTime) / 1000
                  const avgTimePerTask = elapsed / currentTask
                  const estimatedTimeRemaining = Math.round(avgTimePerTask * (totalTasks - currentTask))
                  
                  sendEvent({
                    type: 'progress',
                    message: `${engine.name}: 搜索 "${keyword}"`,
                    current: currentTask,
                    total: totalTasks,
                    percentage: Math.round((currentTask / totalTasks) * 100),
                    estimatedTimeRemaining
                  })
                  
                  const tools = await collectFromSearchEngine(engine, keyword)
                  
                  for (const tool of tools) {
                    allTools.push(tool)
                    toolsFound++
                    sendEvent({
                      type: 'tool_found',
                      message: `发现: ${tool.name}`,
                      toolName: tool.name,
                      toolUrl: tool.url,
                      toolsFound,
                      current: currentTask,
                      total: totalTasks,
                      percentage: Math.round((currentTask / totalTasks) * 100)
                    })
                  }
                } catch (err) {
                  errors.push(`搜索引擎 ${engine.name} 关键词 ${keyword} 采集失败: ${err}`)
                }
              }
              
              sendEvent({
                type: 'source_complete',
                message: `${engine.name} 采集完成`,
                sourceName: engine.name,
                current: currentTask,
                total: totalTasks,
                percentage: Math.round((currentTask / totalTasks) * 100)
              })
            }
          }
          
          if (useNavigationSites !== false) {
            for (const site of NAVIGATION_SITES.slice(0, 2)) {
              sendEvent({
                type: 'source_start',
                message: `正在从 ${site.name} 采集...`,
                sourceName: site.name,
                current: currentTask,
                total: totalTasks,
                percentage: Math.round((currentTask / totalTasks) * 100)
              })
              
              try {
                currentTask++
                const elapsed = (Date.now() - startTime) / 1000
                const avgTimePerTask = elapsed / currentTask
                const estimatedTimeRemaining = Math.round(avgTimePerTask * (totalTasks - currentTask))
                
                sendEvent({
                  type: 'progress',
                  message: `正在解析 ${site.name}...`,
                  current: currentTask,
                  total: totalTasks,
                  percentage: Math.round((currentTask / totalTasks) * 100),
                  estimatedTimeRemaining
                })
                
                const tools = await collectFromNavigationSite(site)
                
                for (const tool of tools) {
                  allTools.push(tool)
                  toolsFound++
                  sendEvent({
                    type: 'tool_found',
                    message: `发现: ${tool.name}`,
                    toolName: tool.name,
                    toolUrl: tool.url,
                    toolsFound,
                    current: currentTask,
                    total: totalTasks,
                    percentage: Math.round((currentTask / totalTasks) * 100)
                  })
                }
              } catch (err) {
                errors.push(`导航站 ${site.name} 采集失败: ${err}`)
              }
              
              sendEvent({
                type: 'source_complete',
                message: `${site.name} 采集完成`,
                sourceName: site.name,
                current: currentTask,
                total: totalTasks,
                percentage: Math.round((currentTask / totalTasks) * 100)
              })
            }
          }
        }
        
        // 去重
        const uniqueTools = allTools.filter((tool, index, self) =>
          index === self.findIndex(t => t.url === tool.url)
        )
        
        // 发送处理进度
        if (uniqueTools.length > 0) {
          sendEvent({
            type: 'progress',
            message: `正在处理 ${uniqueTools.length} 个工具...`,
            current: totalTasks,
            total: totalTasks,
            percentage: 95
})
          
          // 添加到待审核表（而不是直接发布）
          const { pendingToolService } = await import('@/lib/db')
          
          for (let i = 0; i < Math.min(uniqueTools.length, 20); i++) {
            const tool = uniqueTools[i]
            try {
              const categoryId = await matchCategory(tool.name, tool.description, categories)
              
              // 检查是否已存在待审核或已发布
              const existingTools = await toolService.search(tool.url)
              const existsInTools = existingTools.some(t => t.url === tool.url)
              
              if (!existsInTools) {
                // 检查是否已在待审核列表
                const pendingTools = await pendingToolService.getAll()
                const existsInPending = pendingTools.some(t => t.url === tool.url)
                
                if (!existsInPending) {
                  // 添加到待审核表
                  const pendingId = `pending_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
                  await pendingToolService.add({
                    name: tool.name,
                    url: tool.url,
                    categoryId: categoryId || null,
                    tags: tool.tags || [],
                    summary: tool.description || '',
                    sourceId: null,
                    sourceType: 'collector',
                    rawData: {
                      isNoLogin: tool.isNoLogin,
                      isFree: tool.isFree,
                      isChinese: tool.isChinese
                    },
                    detectionStatus: 'pending',
                    detectionReason: null,
                    isLoginFree: tool.isNoLogin ?? null,
                    isFree: tool.isFree ?? null,
                    sourceKeyword: null,
                    collectedAt: new Date().toISOString()
                  })
                  toolsAdded++
                }
              }
            } catch (err) {
              console.log(`添加待审核工具失败: ${tool.name}`, err)
            }
          }
        }
        
        // 发送完成事件
        const totalTime = Math.round((Date.now() - startTime) / 1000)
        sendEvent({
          type: 'complete',
          message: `采集完成！发现 ${uniqueTools.length} 个工具，新增 ${toolsAdded} 个`,
          toolsFound: uniqueTools.length,
          toolsAdded,
          errors: errors.length > 0 ? errors : undefined,
          current: totalTasks,
          total: totalTasks,
          percentage: 100
        })
        
      } catch (error) {
        sendEvent({
          type: 'error',
          message: `采集失败: ${error}`,
          errors: [String(error)]
        })
      }
      
      controller.close()
    }
  })
  
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}