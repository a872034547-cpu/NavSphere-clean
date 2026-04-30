/**
 * HTML 页面解析器
 */

import type { RawToolData, CollectSource, SourceConfig } from '../types'

// 解析 HTML 页面，提取工具信息
export async function parseHtmlPage(
  html: string,
  source: CollectSource
): Promise<RawToolData[]> {
  const results: RawToolData[] = []
  const config = source.config
  
  if (!config.selectors) {
    console.warn(`No selectors configured for source: ${source.id}`)
    return results
  }

  // 使用正则表达式解析（服务端环境）
  // 在浏览器环境可以使用 DOMParser
  
  try {
    // 提取容器中的每个项目
    const containerPattern = config.selectors.container 
      ? createRegexFromSelector(config.selectors.container)
      : null

    const items = containerPattern 
      ? extractMatches(html, containerPattern)
      : [html]

    for (const item of items) {
      const tool = parseToolItem(item, source)
      if (tool && tool.title && tool.url) {
        results.push(tool)
      }
    }
  } catch (error) {
    console.error(`Error parsing HTML for source ${source.id}:`, error)
  }

  return results
}

// 解析单个工具项
function parseToolItem(html: string, source: CollectSource): RawToolData | null {
  const config = source.config
  if (!config.selectors) return null

  // 检查必要的选择器是否存在
  if (!config.selectors.title || !config.selectors.url) return null

  const title = extractValue(html, config.selectors.title)
  const url = extractValue(html, config.selectors.url, 'href')
  const description = config.selectors.description 
    ? extractValue(html, config.selectors.description)
    : undefined
  const icon = config.selectors.icon 
    ? extractValue(html, config.selectors.icon, 'src')
    : undefined

  // 验证必要字段
  if (!title || !url) return null

  // 处理相对 URL
  const absoluteUrl = resolveUrl(url, source.url)

  return {
    title: cleanText(title),
    url: absoluteUrl,
    description: description ? cleanText(description) : undefined,
    icon: icon ? resolveUrl(icon, source.url) : undefined,
    source: source.id,
    collectedAt: new Date().toISOString()
  }
}

// 从选择器创建正则表达式
function createRegexFromSelector(selector: string): RegExp {
  // 简化版：将 CSS 选择器转换为正则
  // 实际项目中应使用 cheerio 或 jsdom
  
  // 处理 class 选择器
  const classMatch = selector.match(/\.([\w-]+)/)
  if (classMatch) {
    return new RegExp(`<[^>]*class="[^"]*${classMatch[1]}[^"]*"[^>]*>([\\s\\S]*?)<\/[^>]*>`, 'gi')
  }
  
  // 处理 tag 选择器
  const tagMatch = selector.match(/^(\w+)$/)
  if (tagMatch) {
    return new RegExp(`<${tagMatch[1]}[^>]*>([\\s\\S]*?)<\/${tagMatch[1]}>`, 'gi')
  }
  
  // 默认匹配
  return new RegExp(selector, 'gi')
}

// 提取匹配内容
function extractMatches(html: string, pattern: RegExp): string[] {
  const matches: string[] = []
  let match
  while ((match = pattern.exec(html)) !== null) {
    if (match[1]) {
      matches.push(match[1])
    }
  }
  return matches
}

// 提取单个值
function extractValue(html: string, selector: string, attribute?: string): string | null {
  // 简化实现
  if (attribute === 'href') {
    const hrefMatch = html.match(/href="([^"]*)"/i)
    return hrefMatch ? hrefMatch[1] : null
  }
  if (attribute === 'src') {
    const srcMatch = html.match(/src="([^"]*)"/i)
    return srcMatch ? srcMatch[1] : null
  }
  
  // 提取文本内容
  const textMatch = html.match(/>([^<]+)</)
  return textMatch ? textMatch[1].trim() : null
}

// 清理文本
function cleanText(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/<[^>]*>/g, '')
    .trim()
}

// 解析相对 URL
function resolveUrl(url: string, baseUrl: string): string {
  try {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url
    }
    const base = new URL(baseUrl)
    return new URL(url, base).toString()
  } catch {
    return url
  }
}

// 从 URL 获取 favicon
export async function fetchFavicon(url: string): Promise<string | null> {
  try {
    const urlObj = new URL(url)
    const faviconUrl = `${urlObj.origin}/favicon.ico`
    
    const response = await fetch(faviconUrl, { method: 'HEAD' })
    if (response.ok) {
      return faviconUrl
    }
    
    // 尝试从 HTML 中提取 favicon
    const htmlResponse = await fetch(url)
    const html = await htmlResponse.text()
    const iconMatch = html.match(/<link[^>]*rel="(?:icon|shortcut icon)"[^>]*href="([^"]*)"/i)
    
    if (iconMatch) {
      return resolveUrl(iconMatch[1], url)
    }
    
    return null
  } catch {
    return null
  }
}

export default parseHtmlPage