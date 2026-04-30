/**
 * 工具采集器
 * 从搜索引擎和导航站采集工具信息
 */

// 分类映射
export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'image': ['图片压缩', '图片裁剪', '抠图', '图片格式转换', 'OCR', '证件照', '图片处理'],
  'pdf': ['PDF转换', 'PDF合并', 'PDF拆分', 'PDF压缩', 'PDF编辑'],
  'video': ['视频压缩', '提取音频', '视频字幕', '去水印', '视频格式转换'],
  'text': ['文本排版', '文本清洗', '字数统计', '翻译', 'Markdown'],
  'ai': ['AI写作', 'AI绘图', 'AI PPT', 'AI办公', '人工智能'],
  'dev': ['JSON格式化', '正则表达式', '时间戳', '编码解码', '接口调试', '开发者工具'],
  'design': ['配色', '图标', '字体', '海报设计', '封面制作'],
  'media': ['标题生成', '字幕制作', '热词分析', '封面设计', '内容处理', '新媒体'],
  'life': ['二维码', '单位换算', '日期计算', '查询工具', '生活工具'],
  'webmaster': ['SEO工具', '链接检测', '网站截图', '站长工具', '效率工具']
}

// 功能标签关键词
export const FUNCTION_TAGS: Record<string, string[]> = {
  '压缩': ['压缩', 'compress', '减小'],
  '转换': ['转换', 'convert', '格式'],
  '合并': ['合并', 'merge', 'combine'],
  'OCR': ['OCR', '文字识别', '提取文字'],
  '抠图': ['抠图', '去背景', 'remove background', '背景移除'],
  '去水印': ['去水印', '水印移除', 'watermark'],
  '格式化': ['格式化', 'format', '美化'],
  '生成': ['生成', 'generate', '制作', 'create'],
  '编辑': ['编辑', 'edit', '修改']
}

// 属性标签关键词
export const ATTRIBUTE_TAGS: Record<string, string[]> = {
  '免登录': ['免登录', '无需注册', 'no login', '免注册', '无需登录'],
  '免费': ['免费', 'free', '零成本'],
  '中文': ['中文', '国产', '国内', 'china', 'cn'],
  '无需下载': ['在线', '网页版', '无需下载', '无需安装', 'web'],
  '移动端可用': ['移动端', '手机', 'mobile', 'app', '响应式']
}

// 采集结果类型
export interface CollectedToolInfo {
  name: string
  url: string
  description: string
  category: string
  tags: string[]
  isNoLogin: boolean
  isFree: boolean
  isChinese: boolean
  sourceUrl: string
  sourceName: string
}

// 搜索引擎采集
export async function collectFromSearchEngine(
  keyword: string,
  options: {
    engine?: 'google' | 'bing' | 'baidu'
    maxResults?: number
  } = {}
): Promise<CollectedToolInfo[]> {
  const { engine = 'bing', maxResults = 20 } = options
  const results: CollectedToolInfo[] = []
  
  // 构建搜索查询
  const searchQueries = [
    `${keyword} 在线工具`,
    `${keyword} 免登录`,
    `${keyword} 工具网站`,
    `best ${keyword} tool online free`
  ]
  
  // 注意：实际采集需要使用搜索API或爬虫
  // 这里返回空数组，实际项目中需要接入：
  // 1. Google Custom Search API
  // 2. Bing Search API
  // 3. 或使用 Puppeteer/Playwright 爬取搜索结果
  
  console.log(`[Collector] 搜索引擎采集: ${keyword}`)
  return results
}

// 导航站采集
export async function collectFromNavigationSite(
  siteUrl: string,
  options: {
    selectors?: {
      toolList?: string
      toolItem?: string
      toolName?: string
      toolUrl?: string
      toolDesc?: string
    }
  } = {}
): Promise<CollectedToolInfo[]> {
  const results: CollectedToolInfo[] = []
  
  // 默认选择器配置
  const selectors = {
    toolList: options.selectors?.toolList || '.tool-list, .tools, .site-list',
    toolItem: options.selectors?.toolItem || '.tool-item, .site-item, .card',
    toolName: options.selectors?.toolName || '.name, .title, h3, h4',
    toolUrl: options.selectors?.toolUrl || 'a[href]',
    toolDesc: options.selectors?.toolDesc || '.desc, .description, p'
  }
  
  // 注意：实际采集需要使用 Puppeteer/Playwright 或 Cheerio
  // 这里返回空数组，实际项目中需要：
  // 1. 使用 fetch 或 puppeteer 获取页面 HTML
  // 2. 使用 cheerio 解析 HTML
  // 3. 提取工具信息
  
  console.log(`[Collector] 导航站采集: ${siteUrl}`)
  return results
}

// 自动分类
export function autoCategorize(tool: { name: string; description: string }): string {
  const text = `${tool.name} ${tool.description}`.toLowerCase()
  
  for (const [categoryId, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (text.includes(keyword.toLowerCase())) {
        return categoryId
      }
    }
  }
  
  return 'other'
}

// 自动打标签
export function autoTag(tool: { name: string; description: string }): {
  functionTags: string[]
  attributeTags: string[]
} {
  const text = `${tool.name} ${tool.description}`.toLowerCase()
  const functionTags: string[] = []
  const attributeTags: string[] = []
  
  // 功能标签
  for (const [tag, keywords] of Object.entries(FUNCTION_TAGS)) {
    for (const keyword of keywords) {
      if (text.includes(keyword.toLowerCase())) {
        functionTags.push(tag)
        break
      }
    }
  }
  
  // 属性标签
  for (const [tag, keywords] of Object.entries(ATTRIBUTE_TAGS)) {
    for (const keyword of keywords) {
      if (text.includes(keyword.toLowerCase())) {
        attributeTags.push(tag)
        break
      }
    }
  }
  
  return { functionTags, attributeTags }
}

// 检测是否需要登录
export async function detectLoginRequired(url: string): Promise<boolean> {
  // 注意：实际检测需要使用 Puppeteer/Playwright
  // 检测逻辑：
  // 1. 访问页面
  // 2. 检查是否有登录弹窗、登录按钮
  // 3. 尝试使用基本功能
  // 4. 检查是否跳转到登录页
  
  console.log(`[Collector] 检测登录要求: ${url}`)
  return false
}

// 检测是否免费
export async function detectIsFree(url: string): Promise<boolean> {
  // 注意：实际检测需要分析页面内容
  // 检测逻辑：
  // 1. 检查是否有"免费"、"Free"等关键词
  // 2. 检查是否有付费/会员提示
  // 3. 检查是否有价格页面
  
  console.log(`[Collector] 检测是否免费: ${url}`)
  return true
}

// 检测是否中文界面
export async function detectIsChinese(url: string): Promise<boolean> {
  // 注意：实际检测需要分析页面内容
  // 检测逻辑：
  // 1. 检查页面语言属性
  // 2. 检查域名是否为国内域名
  // 3. 检查页面是否有中文内容
  
  console.log(`[Collector] 检测是否中文: ${url}`)
  return false
}

// 批量采集入口
export async function runBatchCollection(config: {
  categories?: string[]
  sources?: string[]
  maxPerCategory?: number
}): Promise<CollectedToolInfo[]> {
  const allResults: CollectedToolInfo[] = []
  const categories = config.categories || Object.keys(CATEGORY_KEYWORDS)
  const maxPerCategory = config.maxPerCategory || 10
  
  for (const category of categories) {
    const keywords = CATEGORY_KEYWORDS[category] || []
    
    for (const keyword of keywords.slice(0, 3)) {
      try {
        // 从搜索引擎采集
        const searchResults = await collectFromSearchEngine(keyword, {
          maxResults: maxPerCategory
        })
        
        for (const result of searchResults) {
          // 自动分类和打标签
          const detectedCategory = autoCategorize(result)
          const { functionTags, attributeTags } = autoTag(result)
          
          // 检测属性
          const isNoLogin = await detectLoginRequired(result.url)
          const isFree = await detectIsFree(result.url)
          const isChinese = await detectIsChinese(result.url)
          
          allResults.push({
            ...result,
            category: detectedCategory,
            tags: [...functionTags, ...attributeTags],
            isNoLogin: !isNoLogin,
            isFree,
            isChinese
          })
        }
        
        // 避免请求过快
        await new Promise(resolve => setTimeout(resolve, 1000))
      } catch (error) {
        console.error(`[Collector] 采集失败: ${keyword}`, error)
      }
    }
  }
  
  return allResults
}