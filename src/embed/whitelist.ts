/**
 * iframe 白名单管理
 */

import type { IframeWhitelist } from './types'
import { DEFAULT_WHITELIST } from './types'

const WHITELIST_STORAGE_KEY = 'navsphere_iframe_whitelist'

// 获取白名单
export function getWhitelist(): IframeWhitelist {
  try {
    const stored = localStorage.getItem(WHITELIST_STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored)
    }
  } catch {
    // ignore
  }
  return DEFAULT_WHITELIST
}

// 保存白名单
export function saveWhitelist(whitelist: IframeWhitelist): void {
  localStorage.setItem(WHITELIST_STORAGE_KEY, JSON.stringify(whitelist))
}

// 检查 URL 是否在白名单中
export function isUrlAllowed(url: string): boolean {
  const whitelist = getWhitelist()
  
  try {
    const urlObj = new URL(url)
    const hostname = urlObj.hostname
    
    // 检查域名白名单
    if (whitelist.domains.includes(hostname)) {
      return true
    }
    
    // 检查子域名匹配
    for (const domain of whitelist.domains) {
      if (hostname.endsWith('.' + domain)) {
        return true
      }
    }
    
    // 检查模式匹配
    for (const pattern of whitelist.patterns) {
      if (matchPattern(url, pattern)) {
        return true
      }
    }
    
    return false
  } catch {
    return false
  }
}

// URL 模式匹配
function matchPattern(url: string, pattern: string): boolean {
  // 简单的通配符匹配
  const regexPattern = pattern
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.')
    .replace(/\//g, '\\/')
  
  const regex = new RegExp(`^${regexPattern}$`)
  return regex.test(url)
}

// 添加域名到白名单
export function addToWhitelist(domain: string): void {
  const whitelist = getWhitelist()
  if (!whitelist.domains.includes(domain)) {
    whitelist.domains.push(domain)
    saveWhitelist(whitelist)
  }
}

// 从白名单移除域名
export function removeFromWhitelist(domain: string): void {
  const whitelist = getWhitelist()
  whitelist.domains = whitelist.domains.filter(d => d !== domain)
  saveWhitelist(whitelist)
}

// 重置为默认白名单
export function resetWhitelist(): void {
  saveWhitelist(DEFAULT_WHITELIST)
}