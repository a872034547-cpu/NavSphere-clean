/**
 * 执行采集 API
 * 使用真实的采集逻辑从导航站和搜索引擎采集工具
 * 不依赖数据库表，直接返回采集结果
 */

import { NextRequest, NextResponse } from 'next/server'
import { categoryService, toolService } from '@/lib/db'
import {
  collectFromNavigationSite,
  collectFromSearchEngine,
  NAVIGATION_SITES,
  SEARCH_ENGINES,
  DEFAULT_SEARCH_KEYWORDS,
  type CollectedTool
} from '@/lib/collector/fetcher'
import * as cheerio from 'cheerio'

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
    
    // 检测登录相关关键词
    const loginIndicators = [
      'login', 'signin', 'sign in', '登录', '注册', 'register',
      'auth', 'authentication', '请登录', '请先登录',
      '需要登录', 'need to login', 'log in to'
    ]
    
    // 检测是否有登录表单
    const hasLoginForm = 
      html.includes('type="password"') ||
      html.includes('type="email"') && html.includes('password') ||
      lowerHtml.includes('<form') && (
        lowerHtml.includes('login') || 
        lowerHtml.includes('signin') ||
        lowerHtml.includes('登录')
      )
    
    // 检测是否被重定向到登录页
    const redirectedToLogin = 
      response.url.includes('/login') ||
      response.url.includes('/signin') ||
      response.url.includes('/auth') ||
      response.url.includes('/register')
    
    // 检测页面内容中的登录提示
    const hasLoginPrompt = loginIndicators.some(indicator => 
      lowerHtml.includes(indicator.toLowerCase())
    )
    
    // 如果页面很短且包含登录关键词，很可能需要登录
    const isShortPageWithLogin = html.length < 5000 && hasLoginPrompt
    
    return hasLoginForm || redirectedToLogin || isShortPageWithLogin
  } catch (error) {
    console.error(`[LoginDetect] 检测失败: ${url}`, error)
    return false // 无法检测时假设不需要登录
  }
}

// 匹配分类
async function matchCategory(name: string, description: string, categories: { id: string; name: string }[]): Promise<string | null> {
  const text = `${name} ${description}`.toLowerCase()
  
  // 分类关键词映射
  const categoryKeywords: Record<string, string[]> = {
    'image': ['图片', '压缩', '裁剪', '抠图', '格式转换', 'OCR', '证件照', '图片处理', 'image', 'compress', 'crop', 'resize', 'img'],
    'pdf': ['pdf', 'PDF', '转换', '合并', '拆分', '编辑'],
    'video': ['视频', '音频', '压缩', '提取', '字幕', '去水印', '格式转换', 'video', 'audio', 'mp4', 'mp3'],
    'text': ['文本', '排版', '清洗', '字数', '翻译', 'markdown', 'text', 'word', '编辑'],
    'ai': ['AI', '人工智能', '写作', '绘图', 'PPT', 'GPT', 'chatgpt', 'ai', '智能', '大模型'],
    'dev': ['JSON', '正则', '时间戳', '编码', '解码', '接口', '调试', 'json', 'regex', 'api', 'developer', '开发'],
    'design': ['配色', '图标', '字体', '海报', '封面', '设计', 'design', 'color', 'icon', 'font'],
    'media': ['标题', '字幕', '热词', '封面', '新媒体', '运营', '抖音', '小红书', '公众号'],
    'life': ['二维码', '单位', '换算', '日期', '查询', '天气', '汇率', 'qrcode', 'calculator', '计算'],
    'webmaster': ['SEO', '链接', '检测', '截图', '站长', '域名', 'seo', 'domain', 'site']
  }
  
  // 尝试匹配分类
  for (const [categoryId, keywords] of Object.entries(categoryKeywords)) {
    for (const keyword of keywords) {
      if (text.includes(keyword.toLowerCase())) {
        // 查找匹配的分类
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

// 执行采集
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { sourceType, sourceName, keywords, useNavigationSites, useSearch } = body
    
    let toolsFound = 0
    let toolsAdded = 0
    const errors: string[] = []
    const allTools: CollectedTool[] = []
    
    // 获取分类列表用于匹配
    let categories: { id: string; name: string }[] = []
    try {
      categories = await categoryService.getAll()
    } catch (e) {
      console.log('获取分类失败，使用默认分类')
    }
    
    try {
      // 根据采集源类型执行采集
      if (sourceType === 'search' && sourceName) {
        // 从指定搜索引擎采集
        const engine = SEARCH_ENGINES.find(e => e.name === sourceName)
        if (engine) {
          const searchKeywords = keywords && keywords.length > 0
            ? (Array.isArray(keywords) ? keywords : [keywords])
            : DEFAULT_SEARCH_KEYWORDS
          
          for (const keyword of searchKeywords.slice(0, 5)) {
            try {
              const tools = await collectFromSearchEngine(engine, keyword)
              allTools.push(...tools)
            } catch (err) {
              errors.push(`搜索引擎 ${engine.name} 关键词 ${keyword} 采集失败: ${err}`)
            }
          }
        }
      } else if (sourceType === 'navigation' && sourceName) {
        // 从指定导航站采集
        const site = NAVIGATION_SITES.find(s => s.name === sourceName)
        if (site) {
          try {
            const tools = await collectFromNavigationSite(site)
            allTools.push(...tools)
          } catch (err) {
            errors.push(`导航站 ${site.name} 采集失败: ${err}`)
          }
        }
      } else {
        // 默认采集：从所有启用的源采集
        if (useSearch !== false) {
          // 从搜索引擎采集
          const searchKeywords = keywords && keywords.length > 0
            ? (Array.isArray(keywords) ? keywords : [keywords])
            : DEFAULT_SEARCH_KEYWORDS
          
          for (const engine of SEARCH_ENGINES.filter(e => e.enabled !== false).slice(0, 2)) {
            for (const keyword of searchKeywords.slice(0, 3)) {
              try {
                const tools = await collectFromSearchEngine(engine, keyword)
                allTools.push(...tools)
              } catch (err) {
                errors.push(`搜索引擎 ${engine.name} 关键词 ${keyword} 采集失败: ${err}`)
              }
            }
          }
        }
        
        if (useNavigationSites !== false) {
          // 从内置导航站采集
          for (const site of NAVIGATION_SITES.slice(0, 2)) {
            try {
              const tools = await collectFromNavigationSite(site)
              allTools.push(...tools)
            } catch (err) {
              errors.push(`导航站 ${site.name} 采集失败: ${err}`)
            }
          }
        }
      }
      
      // 去重
      const uniqueTools = allTools.filter((tool, index, self) =>
        index === self.findIndex(t => t.url === tool.url)
      )
      
      toolsFound = uniqueTools.length
      
      // 检测是否需要登录（只检测前几个，避免太慢）
      const toolsWithLoginCheck = await Promise.all(
        uniqueTools.slice(0, 10).map(async (tool) => {
          if (tool.isNoLogin === undefined) {
            try {
              const needsLogin = await detectLoginRequirement(tool.url)
              return { ...tool, isNoLogin: !needsLogin }
            } catch {
              return tool
            }
          }
          return tool
        })
      )
      
      // 合并检测结果
      const finalTools = [...toolsWithLoginCheck, ...uniqueTools.slice(10)]
      
      // 尝试添加到工具表（如果存在）
      for (const tool of finalTools) {
        try {
          // 匹配分类
          const categoryId = await matchCategory(tool.name, tool.description, categories)
          
          // 检查是否已存在
          const existingTools = await toolService.search(tool.url)
          const exists = existingTools.some(t => t.url === tool.url)
          
          if (!exists) {
            const added = await toolService.add({
              name: tool.name,
              url: tool.url,
              categoryId: categoryId || 'dev',
              tags: tool.tags || [],
              summary: tool.description || '',
              targetAudience: [],
              usageScenario: [],
              isNoLogin: tool.isNoLogin ?? false,
              isFree: true,
              isChinese: tool.description?.includes('中文') || false,
              noDownload: true,
              mobileFriendly: false,
              hasExportLimit: false,
              supportsBatch: false,
              detailIntro: '',
              usageSteps: [],
              precautions: [],
              alternativeTools: [],
              checkStatus: 'pending',
              lastCheckTime: new Date().toISOString(),
              isRedirected: false,
              isEditorPick: false,
              enabled: true
            })
            
            if (added) {
              toolsAdded++
            }
          }
        } catch (err) {
          // 忽略单个工具添加失败
          console.log(`添加工具失败: ${tool.name}`, err)
        }
      }
      
      return NextResponse.json({
        success: true,
        toolsFound,
        toolsAdded,
        tools: finalTools.slice(0, 50).map(t => ({
          name: t.name,
          url: t.url,
          description: t.description,
          isNoLogin: t.isNoLogin,
          tags: t.tags
        })),
        errors: errors.length > 0 ? errors : undefined,
        message: `成功采集 ${toolsFound} 个工具，新增 ${toolsAdded} 个到工具库`
      })
    } catch (err) {
      console.error('采集过程出错:', err)
      return NextResponse.json({
        success: false,
        toolsFound: allTools.length,
        toolsAdded: 0,
        tools: allTools.slice(0, 50).map(t => ({
          name: t.name,
          url: t.url,
          description: t.description,
          tags: t.tags
        })),
        errors: [...errors, String(err)],
        message: `采集完成但处理失败，共发现 ${allTools.length} 个工具`
      })
    }
  } catch (error) {
    console.error('采集失败:', error)
    return NextResponse.json({ 
      success: false,
      error: '采集失败', 
      message: String(error) 
    }, { status: 500 })
  }
}

// GET 方法：获取采集源列表
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const action = searchParams.get('action')
  
  if (action === 'sources') {
    // 返回可用的采集源（内置源）
    const sources = [
      // 搜索引擎
      ...SEARCH_ENGINES.map(engine => ({
        id: `search-${engine.name.toLowerCase()}`,
        name: engine.name,
        type: 'search',
        url: engine.url,
        enabled: engine.enabled !== false,
        note: engine.note || ''
      })),
      // 导航站
      ...NAVIGATION_SITES.map(site => ({
        id: `nav-${site.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
        name: site.name,
        type: 'navigation',
        url: site.url,
        enabled: true,
        note: '导航站采集'
      }))
    ]
    
    return NextResponse.json({
      sources,
      searchEngines: SEARCH_ENGINES.map(e => ({
        name: e.name,
        url: e.url,
        enabled: e.enabled !== false,
        note: e.note || ''
      })),
      navigationSites: NAVIGATION_SITES.map(s => ({
        name: s.name,
        url: s.url,
        type: 'navigation'
      }))
    })
  }
  
  if (action === 'history') {
    // 返回空的历史记录（不依赖数据库）
    return NextResponse.json({ 
      history: [],
      message: '历史记录功能需要数据库支持'
    })
  }
  
  if (action === 'pending') {
    // 返回空的待审核列表（不依赖数据库）
    return NextResponse.json({ 
      pendingTools: [],
      message: '待审核功能需要数据库支持'
    })
  }
  
  return NextResponse.json({
    message: '采集 API 已就绪',
    usage: {
      POST: '执行采集，参数: sourceType(search|navigation), sourceName, keywords',
      GET: '?action=sources 获取采集源 | ?action=history 获取历史 | ?action=pending 获取待审核'
    },
    availableSources: {
      searchEngines: SEARCH_ENGINES.map(e => e.name),
      navigationSites: NAVIGATION_SITES.map(s => s.name)
    }
  })
}