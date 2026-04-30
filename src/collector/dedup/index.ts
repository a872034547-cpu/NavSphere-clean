/**
 * 去重模块
 */

import type { RawToolData, DedupResult } from '../types'

// URL 标准化
function normalizeUrl(url: string): string {
  try {
    const urlObj = new URL(url)
    
    // 移除常见的追踪参数
    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'ref', 'source']
    trackingParams.forEach(param => urlObj.searchParams.delete(param))
    
    // 移除末尾斜杠
    let normalized = urlObj.origin + urlObj.pathname.replace(/\/$/, '')
    
    // 移除 www 前缀（统一比较）
    normalized = normalized.replace(/^https?:\/\/www\./, 'https://')
    
    return normalized.toLowerCase()
  } catch {
    return url.toLowerCase()
  }
}

// 计算字符串相似度（Levenshtein 距离）
function calculateSimilarity(str1: string, str2: string): number {
  if (str1 === str2) return 1
  if (!str1 || !str2) return 0
  
  const len1 = str1.length
  const len2 = str2.length
  
  // 简化版：使用 Jaccard 相似度
  const set1 = new Set(str1.toLowerCase().split(''))
  const set2 = new Set(str2.toLowerCase().split(''))
  
  const intersection = new Set([...set1].filter(x => set2.has(x)))
  const union = new Set([...set1, ...set2])
  
  return intersection.size / union.size
}

// URL 去重检查
export function checkUrlDuplicate(
  tool: RawToolData,
  existingUrls: Set<string>
): DedupResult {
  const normalizedUrl = normalizeUrl(tool.url)
  const isDuplicate = existingUrls.has(normalizedUrl)
  
  return {
    tool,
    isDuplicate,
    similarity: isDuplicate ? 1 : 0
  }
}

// 标题相似度检查
export function checkTitleDuplicate(
  tool: RawToolData,
  existingTools: RawToolData[],
  threshold = 0.85
): DedupResult {
  const normalizedTitle = tool.title.toLowerCase().trim()
  
  for (const existing of existingTools) {
    const existingTitle = existing.title.toLowerCase().trim()
    const similarity = calculateSimilarity(normalizedTitle, existingTitle)
    
    if (similarity >= threshold) {
      return {
        tool,
        isDuplicate: true,
        duplicateOf: existing.url,
        similarity
      }
    }
  }
  
  return {
    tool,
    isDuplicate: false,
    similarity: 0
  }
}

// 批量去重检查
export function deduplicateTools(
  newTools: RawToolData[],
  existingTools: RawToolData[]
): {
  unique: RawToolData[]
  duplicates: Array<{ tool: RawToolData; duplicateOf: string; similarity: number }>
} {
  // 构建现有 URL 集合
  const existingUrlSet = new Set(
    existingTools.map(t => normalizeUrl(t.url))
  )
  
  // 构建现有工具列表（用于标题比较）
  const existingByUrl = new Map<string, RawToolData>()
  existingTools.forEach(t => {
    existingByUrl.set(normalizeUrl(t.url), t)
  })
  
  const unique: RawToolData[] = []
  const duplicates: Array<{ tool: RawToolData; duplicateOf: string; similarity: number }> = []
  
  for (const tool of newTools) {
    // 1. URL 去重
    const urlResult = checkUrlDuplicate(tool, existingUrlSet)
    
    if (urlResult.isDuplicate) {
      duplicates.push({
        tool,
        duplicateOf: tool.url,
        similarity: 1
      })
      continue
    }
    
    // 2. 标题相似度检查
    const titleResult = checkTitleDuplicate(tool, existingTools)
    
    if (titleResult.isDuplicate && titleResult.duplicateOf) {
      duplicates.push({
        tool,
        duplicateOf: titleResult.duplicateOf,
        similarity: titleResult.similarity || 0
      })
      continue
    }
    
    // 3. 通过去重检查
    unique.push(tool)
    
    // 添加到已存在集合（用于后续比较）
    existingUrlSet.add(normalizeUrl(tool.url))
    existingTools.push(tool)
  }
  
  return { unique, duplicates }
}

// 生成工具指纹（用于快速比较）
export function generateToolFingerprint(tool: RawToolData): string {
  const normalizedUrl = normalizeUrl(tool.url)
  const normalizedTitle = tool.title.toLowerCase().trim()
  
  // 简单哈希
  return `${normalizedUrl}|${normalizedTitle}`
}

// 检查是否为同一工具（基于指纹）
export function isSameTool(tool1: RawToolData, tool2: RawToolData): boolean {
  return generateToolFingerprint(tool1) === generateToolFingerprint(tool2)
}

export default {
  deduplicateTools,
  checkUrlDuplicate,
  checkTitleDuplicate,
  generateToolFingerprint,
  isSameTool,
  normalizeUrl
}