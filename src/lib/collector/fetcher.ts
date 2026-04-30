/**
 * 实际可用的工具采集器
 * 使用 cheerio 解析 HTML 页面
 * 默认包含搜索引擎、社交平台等采集源
 */

import * as cheerio from 'cheerio'

// 分类关键词映射 - 用于自动分类
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'image': ['图片', '压缩', '裁剪', '抠图', '格式转换', 'OCR', '证件照', '图片处理', 'image', 'compress', 'crop', 'resize', 'img', '照片', '头像', '壁纸'],
  'pdf': ['PDF', 'pdf', '转换', '合并', '拆分', '压缩', '编辑', '文档', 'word', 'excel', 'ppt'],
  'video': ['视频', '音频', '压缩', '提取', '字幕', '去水印', '格式转换', 'video', 'audio', 'mp4', 'mp3', '下载', '录屏'],
  'text': ['文本', '排版', '清洗', '字数', '翻译', 'Markdown', 'text', 'word', '编辑', '写作', '校对'],
  'ai': ['AI', '人工智能', '写作', '绘图', 'PPT', 'GPT', 'chatgpt', 'ai', '智能', '大模型', '机器学习', '对话'],
  'dev': ['JSON', '正则', '时间戳', '编码', '解码', '接口', '调试', 'json', 'regex', 'api', 'developer', '开发', '程序员', '代码'],
  'design': ['配色', '图标', '字体', '海报', '封面', '设计', 'design', 'color', 'icon', 'font', 'UI', '原型'],
  'media': ['标题', '字幕', '热词', '封面', '新媒体', '运营', '抖音', '小红书', '公众号', '视频号', 'B站', '微博'],
  'life': ['二维码', '单位', '换算', '日期', '查询', '天气', '汇率', 'qrcode', 'calculator', '计算', '日历', '记账'],
  'webmaster': ['SEO', '链接', '检测', '截图', '站长', '域名', 'seo', 'domain', 'site', '服务器', 'CDN', '监控']
}

// 属性关键词
const ATTRIBUTE_KEYWORDS = {
  isNoLogin: ['免登录', '无需注册', '免注册', '无需登录', 'no login', 'no sign up', '不用注册', '不用登录', '直接使用', '开箱即用'],
  isFree: ['免费', 'free', '零成本', '完全免费', '永久免费', '限时免费'],
  isChinese: ['中文', '国产', '国内', '中国', 'china', 'cn', '中文版', '汉化']
}

// 工具网站必须包含的关键词（用于过滤非工具页面）
const TOOL_KEYWORDS = [
  '工具', 'tool', '在线', 'online', '转换', 'convert', '压缩', 'compress',
  '编辑', 'edit', '生成', 'generate', '格式化', 'format', '处理', 'process',
  '下载', 'download', '翻译', 'translate', '制作', 'make', '计算', 'calculate',
  '检测', 'check', '解析', 'parse', '提取', 'extract', '合并', 'merge',
  '裁剪', 'crop', '抠图', 'remove', '优化', 'optimize'
]

// 需要排除的非工具页面关键词
const EXCLUDE_KEYWORDS = [
  '登录', '注册', 'signin', 'signup', 'login', 'register',
  '招聘', 'job', 'career', '加入我们', 'about', '关于我们',
  '新闻', 'news', '博客', 'blog', '文章', 'article',
  '下载app', 'app下载', '客户端', 'client',
  '购买', 'buy', '购物', 'shop', '商城',
  '社交', '社区', '论坛', 'forum'
]

// 需要排除的域名
const EXCLUDE_DOMAINS = [
  'facebook.com', 'twitter.com', 'instagram.com', 'linkedin.com',
  'weibo.com', 'douban.com', 'zhihu.com', 'tieba.baidu.com',
  'taobao.com', 'jd.com', 'tmall.com', 'amazon.com',
  'youtube.com', 'bilibili.com', 'youku.com', 'iqiyi.com',
  'qq.com', 'weixin.qq.com', 'mp.weixin.qq.com',
  'github.com', 'gitlab.com', 'gitee.com',  // 代码托管不是工具
  'play.google.com', 'apps.apple.com',  // 应用商店
]

// 采集结果类型
export interface CollectedTool {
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

// 默认搜索关键词组合 - 精准的工具名称和功能
export const DEFAULT_SEARCH_KEYWORDS = [
  // 图片工具 - 具体工具名
  'TinyPNG 图片压缩',
  'Remove.bg 抠图',
  'Squoosh 图片优化',
  'ILoveIMG 图片编辑',
  '证件照制作 在线',
  
  // PDF工具 - 具体工具名
  'iLovePDF PDF转换',
  'Smallpdf PDF工具',
  'PDF24 PDF编辑',
  'PDF合并 在线免费',
  'PDF转Word 在线',
  
  // 视频工具
  '在线视频下载',
  '视频格式转换 在线',
  '音频提取 在线',
  '字幕制作工具',
  'GIF制作 在线',
  
  // 文本翻译
  'DeepL翻译',
  'Google翻译',
  '在线翻译工具',
  '文本对比工具',
  'Markdown编辑器 在线',
  
  // AI工具
  'ChatGPT 在线',
  'AI写作工具',
  'AI绘图 在线',
  'AI图片生成',
  'Midjourney 替代',
  
  // 开发工具
  'JSON格式化 在线',
  '正则表达式测试',
  '时间戳转换工具',
  'Base64编码解码',
  'URL编码解码',
  '代码格式化 在线',
  
  // 设计工具
  '在线配色工具',
  '图标制作 在线',
  '海报设计工具',
  'Logo制作 在线',
  'Figma 替代',
  
  // 二维码/条形码
  '二维码生成器',
  '二维码解码 在线',
  '条形码生成',
  
  // 文档工具
  '在线Word编辑',
  'Excel在线编辑',
  'PPT制作 在线',
  '文档转换工具',
  
  // 音频工具
  '音频转换 在线',
  'MP3剪辑',
  '音频合并',
  
  // 其他实用工具
  '在线计算器',
  '单位换算工具',
  '汇率查询',
  '时区转换',
  '密码生成器',
]

// 搜索引擎配置（仅保留测试可用的）
export const SEARCH_ENGINES = [
  {
    name: 'Bing',
    url: 'https://www.bing.com/search?q=',
    selectors: {
      results: '#b_results .b_algo',
      title: 'h2 a',
      link: 'h2 a',
      description: '.b_caption p'
    },
    enabled: true,
    note: '最稳定，推荐使用'
  },
  {
    name: '百度',
    url: 'https://www.baidu.com/s?wd=',
    selectors: {
      results: '#content_left .result, #content_left .c-container',
      title: 'h3 a, .t a',
      link: 'h3 a, .t a',
      description: '.c-abstract, .c-span9, .c-color-text'
    },
    enabled: true,
    note: '链接可能加密，需解析'
  }
]

// 不可用的搜索引擎（仅供参考）
export const DISABLED_SEARCH_ENGINES = [
  {
    name: 'Google',
    url: 'https://www.google.com/search?q=',
    note: '需要代理，国内不可用'
  },
  {
    name: '搜狗',
    url: 'https://www.sogou.com/web?query=',
    note: '结果较少，不推荐'
  },
  {
    name: '360搜索',
    url: 'https://www.so.com/s?q=',
    note: '结果较少，不推荐'
  }
]

// 社交平台配置（大部分需要登录，不可用）
export const SOCIAL_PLATFORMS: Array<{
  name: string
  url: string
  searchUrl?: string
  selectors?: Record<string, string>
  keywords?: string[]
  enabled: boolean
  note?: string
}> = [
  // 以下平台测试均不可用，仅作参考
  {
    name: '微博',
    url: 'https://s.weibo.com/weibo?q=',
    searchUrl: 'https://s.weibo.com/weibo/',
    keywords: ['工具推荐', '在线工具'],
    enabled: false,
    note: '需要登录，反爬严格'
  },
  {
    name: '知乎',
    url: 'https://www.zhihu.com/search?type=content&q=',
    searchUrl: 'https://www.zhihu.com/search/',
    keywords: ['在线工具', '免费工具'],
    enabled: false,
    note: '返回403，需要登录'
  },
  {
    name: '小红书',
    url: 'https://www.xiaohongshu.com/search_result?keyword=',
    searchUrl: 'https://www.xiaohongshu.com/',
    keywords: ['工具分享', '效率工具'],
    enabled: false,
    note: '需要登录，动态渲染'
  },
  {
    name: 'B站',
    url: 'https://search.bilibili.com/all?keyword=',
    searchUrl: 'https://www.bilibili.com/',
    keywords: ['工具推荐', '效率工具'],
    enabled: false,
    note: '无有效链接，动态渲染'
  },
  {
    name: '掘金',
    url: 'https://juejin.cn/search?query=',
    searchUrl: 'https://juejin.cn/',
    keywords: ['在线工具', '开发工具', '效率工具'],
    enabled: false,
    note: '需要登录，动态渲染'
  },
  {
    name: 'V2EX',
    url: 'https://www.v2ex.com/go/tools',
    searchUrl: 'https://www.v2ex.com/',
    keywords: ['工具', '在线工具'],
    enabled: false,
    note: '请求超时，不稳定'
  },
  {
    name: '吾爱破解',
    url: 'https://www.52pojie.cn/forum.php?mod=forumdisplay&fid=16',
    searchUrl: 'https://www.52pojie.cn/',
    keywords: ['工具', '软件'],
    enabled: false,
    note: '需要登录'
  },
  {
    name: '少数派',
    url: 'https://sspai.com/search?q=',
    searchUrl: 'https://sspai.com/',
    keywords: ['工具', '效率'],
    enabled: false,
    note: '动态渲染，需要登录'
  }
]

// 已知导航站配置
export const NAVIGATION_SITES = [
  {
    name: '工具达人',
    url: 'https://toolsdar.com',
    selectors: {
      toolList: '.tool-list, .tools-grid, .site-list',
      toolItem: '.tool-item, .site-item, .card, a[href]',
      name: '.name, .title, h3, h4, .tool-name',
      url: 'a[href]',
      desc: '.desc, .description, p, .tool-desc'
    }
  },
  {
    name: '在线工具秘籍',
    url: 'https://www.toolmj.com',
    selectors: {
      toolList: '.tool-list, .tools, main',
      toolItem: '.tool-item, .card, a[href]',
      name: '.name, .title, h3, h4',
      url: 'a[href]',
      desc: '.desc, .description, p'
    }
  },
  {
    name: 'MikuTools',
    url: 'https://tools.miku.ac',
    selectors: {
      toolList: '.tool-list, .tools',
      toolItem: '.tool-item, .card',
      name: '.name, .title, h3',
      url: 'a[href]',
      desc: '.desc, .description'
    }
  },
  {
    name: '龙轩导航',
    url: 'https://ilxdh.com',
    selectors: {
      toolList: '.nav-list, .tool-list',
      toolItem: '.nav-item, .tool-item, a[href]',
      name: '.name, .title, h3',
      url: 'a[href]',
      desc: '.desc, .description'
    }
  },
  {
    name: '小森林导航',
    url: 'https://www.xsldh.com',
    selectors: {
      toolList: '.tool-list, .site-list',
      toolItem: '.tool-item, .site-item, a[href]',
      name: '.name, .title',
      url: 'a[href]',
      desc: '.desc'
    }
  },
  {
    name: '创造狮',
    url: 'https://chuangzaoshi.com',
    selectors: {
      toolList: '.tool-list, .site-list',
      toolItem: '.tool-item, .site-item, a[href]',
      name: '.name, .title',
      url: 'a[href]',
      desc: '.desc'
    }
  },
  {
    name: '优设导航',
    url: 'https://hao.uisdc.com',
    selectors: {
      toolList: '.site-list, .tool-list',
      toolItem: '.site-item, .tool-item, a[href]',
      name: '.name, .title',
      url: 'a[href]',
      desc: '.desc'
    }
  },
  {
    name: '阿猫阿狗导航',
    url: 'https://www.dogdogdog.com',
    selectors: {
      toolList: '.tool-list, .site-list',
      toolItem: '.tool-item, .site-item, a[href]',
      name: '.name, .title',
      url: 'a[href]',
      desc: '.desc'
    }
  }
]

// 从 URL 获取 HTML
async function fetchHtml(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
      },
      signal: AbortSignal.timeout(15000)
    })
    
    if (!response.ok) {
      console.error(`[Fetcher] HTTP ${response.status}: ${url}`)
      return null
    }
    
    return await response.text()
  } catch (error) {
    console.error(`[Fetcher] 获取失败: ${url}`, error)
    return null
  }
}

// 从导航站采集
export async function collectFromNavigationSite(
  site: typeof NAVIGATION_SITES[0]
): Promise<CollectedTool[]> {
  const results: CollectedTool[] = []
  
  console.log(`[Collector] 开始采集导航站: ${site.name} (${site.url})`)
  
  const html = await fetchHtml(site.url)
  if (!html) {
    console.error(`[Collector] 无法获取页面: ${site.url}`)
    return results
  }
  
  const $ = cheerio.load(html)
  
  // 查找工具列表
  const toolItems = $(site.selectors.toolItem)
  
  console.log(`[Collector] 找到 ${toolItems.length} 个潜在工具`)
  
  toolItems.each((_, element) => {
    try {
      const $item = $(element)
      
      // 获取名称
      let name = ''
      const $nameEl = $item.find(site.selectors.name).first()
      if ($nameEl.length) {
        name = $nameEl.text().trim()
      }
      if (!name) {
        name = $item.attr('title') || $item.text().trim().split('\n')[0]
      }
      
      // 获取 URL
      let url = ''
      const $link = $item.is('a') ? $item : $item.find('a[href]').first()
      if ($link.length) {
        url = $link.attr('href') || ''
      }
      
      // 获取描述
      let description = ''
      const $descEl = $item.find(site.selectors.desc).first()
      if ($descEl.length) {
        description = $descEl.text().trim()
      }
      
      // 过滤无效项
      if (!name || !url) return
      if (url.startsWith('javascript:')) return
      if (url.startsWith('#')) return
      
      // 处理相对 URL
      if (url.startsWith('/')) {
        const baseUrl = new URL(site.url)
        url = `${baseUrl.origin}${url}`
      } else if (!url.startsWith('http')) {
        const baseUrl = new URL(site.url)
        url = `${baseUrl.origin}/${url}`
      }
      
      // 自动分类
      const category = autoCategorize(name, description)
      
      // 自动打标签
      const tags = autoTag(name, description)
      
      // 检测属性
      const text = `${name} ${description}`.toLowerCase()
      const isNoLogin = ATTRIBUTE_KEYWORDS.isNoLogin.some(k => text.includes(k.toLowerCase()))
      const isFree = ATTRIBUTE_KEYWORDS.isFree.some(k => text.includes(k.toLowerCase()))
      const isChinese = ATTRIBUTE_KEYWORDS.isChinese.some(k => text.includes(k.toLowerCase()))
      
      results.push({
        name,
        url,
        description: description || `${name} - 在线工具`,
        category,
        tags,
        isNoLogin,
        isFree,
        isChinese,
        sourceUrl: site.url,
        sourceName: site.name
      })
    } catch (error) {
      console.error('[Collector] 解析工具失败:', error)
    }
  })
  
  console.log(`[Collector] 采集完成: ${site.name}, 共 ${results.length} 个工具`)
  return results
}

// 从搜索引擎采集
export async function collectFromSearchEngine(
  engine: typeof SEARCH_ENGINES[0],
  keyword: string
): Promise<CollectedTool[]> {
  const results: CollectedTool[] = []
  
  // 直接使用关键词搜索，不再自动添加"在线工具"后缀
  const searchUrl = `${engine.url}${encodeURIComponent(keyword)}`
  
  console.log(`[Collector] 搜索引擎 ${engine.name}: ${keyword}`)
  
  const html = await fetchHtml(searchUrl)
  if (!html) {
    return results
  }
  
  const $ = cheerio.load(html)
  
  // 解析搜索结果
  const searchResults = $(engine.selectors.results)
  
  searchResults.each((_, element) => {
    try {
      const $item = $(element)
      const $link = $item.find(engine.selectors.link).first()
      
      const name = $item.find(engine.selectors.title).text().trim()
      const url = $link.attr('href') || ''
      const description = $item.find(engine.selectors.description).text().trim()
      
      if (!name || !url) return
      
      // 过滤不相关的链接
      if (url.includes(engine.url.split('/')[2])) return
      if (url.includes('google.com')) return
      if (url.includes('bing.com')) return
      if (url.includes('baidu.com')) return
      if (url.includes('microsoft.com')) return
      
      // 过滤排除域名
      const urlLower = url.toLowerCase()
      if (EXCLUDE_DOMAINS.some(domain => urlLower.includes(domain))) return
      
      // 检查是否为工具网站
      const text = `${name} ${description}`.toLowerCase()
      const isToolSite = TOOL_KEYWORDS.some(k => text.includes(k.toLowerCase()))
      if (!isToolSite) return  // 不是工具网站，跳过
      
      // 检查是否包含排除关键词
      const hasExcludeKeyword = EXCLUDE_KEYWORDS.some(k => text.includes(k.toLowerCase()))
      if (hasExcludeKeyword) return  // 包含排除关键词，跳过
      
      const category = autoCategorize(name, description)
      const tags = autoTag(name, description)
      
      // 检测属性
      const isNoLogin = ATTRIBUTE_KEYWORDS.isNoLogin.some(k => text.includes(k.toLowerCase()))
      const isFree = ATTRIBUTE_KEYWORDS.isFree.some(k => text.includes(k.toLowerCase()))
      const isChinese = ATTRIBUTE_KEYWORDS.isChinese.some(k => text.includes(k.toLowerCase()))
      
      // 只采集免费或免登录的工具（至少满足一个条件）
      if (!isFree && !isNoLogin) {
        // 如果标题/描述中没有明确标注，也保留（后续人工审核）
      }
      
      results.push({
        name,
        url,
        description: description || `${name} - 在线工具`,
        category,
        tags,
        isNoLogin,
        isFree,
        isChinese,
        sourceUrl: searchUrl,
        sourceName: `${engine.name}搜索`
      })
    } catch (error) {
      console.error('[Collector] 解析搜索结果失败:', error)
    }
  })
  
  return results
}

// 从社交平台采集
export async function collectFromSocialPlatform(
  platform: typeof SOCIAL_PLATFORMS[0]
): Promise<CollectedTool[]> {
  const results: CollectedTool[] = []
  
  console.log(`[Collector] 开始采集社交平台: ${platform.name}`)
  
  // 检查是否启用
  if (!platform.enabled) {
    console.log(`[Collector] 平台 ${platform.name} 未启用，跳过`)
    return results
  }
  
  // 使用平台默认关键词搜索
  const keywords = platform.keywords || ['在线工具']
  for (const keyword of keywords.slice(0, 2)) {
    const searchUrl = `${platform.url}${encodeURIComponent(keyword)}`
    
    const html = await fetchHtml(searchUrl)
    if (!html) continue
    
    const $ = cheerio.load(html)
    
    // 解析内容中的链接
    $('a[href]').each((_, element) => {
      try {
        const $link = $(element)
        const href = $link.attr('href') || ''
        const text = $link.text().trim()
        
        // 过滤无效链接
        if (!href.startsWith('http')) return
        if (href.includes(platform.url.split('/')[2])) return
        if (href.includes('weibo.com') || href.includes('zhihu.com')) return
        if (href.includes('xiaohongshu.com') || href.includes('bilibili.com')) return
        
        // 尝试从链接文本提取工具名
        const name = text || href.split('/')[2] || '未知工具'
        
        const category = autoCategorize(name, '')
        const tags = autoTag(name, '')
        
        results.push({
          name,
          url: href,
          description: `来自 ${platform.name} 推荐`,
          category,
          tags,
          isNoLogin: false,
          isFree: true,
          isChinese: true,
          sourceUrl: searchUrl,
          sourceName: platform.name
        })
      } catch (error) {
        // 忽略解析错误
      }
    })
    
    // 避免请求过快
    await new Promise(resolve => setTimeout(resolve, 2000))
  }
  
  console.log(`[Collector] ${platform.name} 采集完成，共 ${results.length} 个`)
  return results
}

// 自动分类
function autoCategorize(name: string, description: string): string {
  const text = `${name} ${description}`.toLowerCase()
  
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
function autoTag(name: string, description: string): string[] {
  const text = `${name} ${description}`.toLowerCase()
  const tags: string[] = []
  
  // 功能标签
  const functionKeywords = ['压缩', '转换', '合并', '拆分', '编辑', '生成', '下载', '解析', '格式化', '校验', '翻译', '识别', '抠图', '裁剪', '水印']
  
  for (const keyword of functionKeywords) {
    if (text.includes(keyword)) {
      tags.push(keyword)
    }
  }
  
  // 属性标签
  if (text.includes('免登录') || text.includes('免注册')) {
    tags.push('免登录')
  }
  if (text.includes('免费')) {
    tags.push('免费')
  }
  if (text.includes('中文')) {
    tags.push('中文')
  }
  
  return [...new Set(tags)].slice(0, 5)
}

// 批量采集 - 使用所有默认源
export async function runBatchCollection(options?: {
  sources?: string[]
  keywords?: string[]
  maxPerSource?: number
  useSearchEngines?: boolean
  useSocialPlatforms?: boolean
  useNavigationSites?: boolean
}): Promise<CollectedTool[]> {
  const allResults: CollectedTool[] = []
  const maxPerSource = options?.maxPerSource || 30
  
  // 使用所有搜索引擎采集
  if (options?.useSearchEngines !== false) {
    const keywords = options?.keywords || DEFAULT_SEARCH_KEYWORDS
    
    for (const engine of SEARCH_ENGINES) {
      for (const keyword of keywords.slice(0, 10)) {
        try {
          const tools = await collectFromSearchEngine(engine, keyword)
          allResults.push(...tools.slice(0, maxPerSource))
          
          // 避免请求过快
          await new Promise(resolve => setTimeout(resolve, 3000))
        } catch (error) {
          console.error(`[Collector] 搜索失败: ${engine.name} - ${keyword}`, error)
        }
      }
    }
  }
  
  // 使用所有社交平台采集
  if (options?.useSocialPlatforms !== false) {
    for (const platform of SOCIAL_PLATFORMS) {
      try {
        const tools = await collectFromSocialPlatform(platform)
        allResults.push(...tools.slice(0, maxPerSource))
        
        await new Promise(resolve => setTimeout(resolve, 3000))
      } catch (error) {
        console.error(`[Collector] 社交平台采集失败: ${platform.name}`, error)
      }
    }
  }
  
  // 使用所有导航站采集
  if (options?.useNavigationSites !== false) {
    for (const site of NAVIGATION_SITES) {
      try {
        const tools = await collectFromNavigationSite(site)
        allResults.push(...tools.slice(0, maxPerSource))
        
        await new Promise(resolve => setTimeout(resolve, 2000))
      } catch (error) {
        console.error(`[Collector] 导航站采集失败: ${site.name}`, error)
      }
    }
  }
  
  // 去重
  const uniqueResults = allResults.filter((tool, index, self) =>
    index === self.findIndex(t => t.url === tool.url)
  )
  
  console.log(`[Collector] 采集完成，共 ${uniqueResults.length} 个唯一工具`)
  return uniqueResults
}

// 获取默认采集源列表
export function getDefaultSources() {
  return {
    searchEngines: SEARCH_ENGINES.map(e => ({ name: e.name, url: e.url, type: 'search' })),
    socialPlatforms: SOCIAL_PLATFORMS.map(p => ({ name: p.name, url: p.url, type: 'social' })),
    navigationSites: NAVIGATION_SITES.map(n => ({ name: n.name, url: n.url, type: 'navigation' })),
    keywords: DEFAULT_SEARCH_KEYWORDS
  }
}

// 导出所有配置供外部使用
export {
  CATEGORY_KEYWORDS,
  ATTRIBUTE_KEYWORDS
}