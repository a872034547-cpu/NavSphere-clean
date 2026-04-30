/**
 * localStorage 存储工具函数
 * 用于管理 NavSphere 的数据存储
 */

import type { Category } from '@/types/category'
import type { Tool } from '@/types/tool'
import type { Feedback } from '@/types/feedback'
import { DEFAULT_CATEGORIES } from '@/types/category'

// 存储键名
export const STORAGE_KEYS = {
  CATEGORIES: 'navsphere_categories',
  TOOLS: 'navsphere_tools',
  FEEDBACKS: 'navsphere_feedbacks',
  ADMIN_SESSION: 'navsphere_admin_session',
  INITIALIZED: 'navsphere_initialized'
} as const

// 生成唯一ID
export function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// 获取存储数据
export function getStorageData<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue
  
  try {
    const data = localStorage.getItem(key)
    if (!data) return defaultValue
    return JSON.parse(data) as T
  } catch (error) {
    console.error(`Error reading from localStorage key "${key}":`, error)
    return defaultValue
  }
}

// 保存存储数据
export function setStorageData<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return
  
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (error) {
    console.error(`Error writing to localStorage key "${key}":`, error)
  }
}

// 删除存储数据
export function removeStorageData(key: string): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(key)
}

// ========== 分类管理 ==========

export function getCategories(): Category[] {
  return getStorageData<Category[]>(STORAGE_KEYS.CATEGORIES, [])
}

export function saveCategories(categories: Category[]): void {
  setStorageData(STORAGE_KEYS.CATEGORIES, categories)
}

export function getCategoryById(id: string): Category | undefined {
  const categories = getCategories()
  return categories.find(c => c.id === id)
}

export function addCategory(category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Category {
  const categories = getCategories()
  const now = new Date().toISOString()
  const newCategory: Category = {
    ...category,
    id: generateId(),
    createdAt: now,
    updatedAt: now
  }
  categories.push(newCategory)
  saveCategories(categories)
  return newCategory
}

export function updateCategory(id: string, updates: Partial<Category>): Category | null {
  const categories = getCategories()
  const index = categories.findIndex(c => c.id === id)
  if (index === -1) return null
  
  categories[index] = {
    ...categories[index],
    ...updates,
    updatedAt: new Date().toISOString()
  }
  saveCategories(categories)
  return categories[index]
}

export function deleteCategory(id: string): boolean {
  const categories = getCategories()
  const filtered = categories.filter(c => c.id !== id)
  if (filtered.length === categories.length) return false
  saveCategories(filtered)
  return true
}

// ========== 工具管理 ==========

export function getTools(): Tool[] {
  return getStorageData<Tool[]>(STORAGE_KEYS.TOOLS, [])
}

export function saveTools(tools: Tool[]): void {
  setStorageData(STORAGE_KEYS.TOOLS, tools)
}

export function getToolById(id: string): Tool | undefined {
  const tools = getTools()
  return tools.find(t => t.id === id)
}

export function getToolsByCategory(categoryId: string): Tool[] {
  const tools = getTools()
  return tools.filter(t => t.categoryId === categoryId && t.enabled)
}

export function addTool(tool: Omit<Tool, 'id' | 'createdAt' | 'updatedAt' | 'viewCount'>): Tool {
  const tools = getTools()
  const now = new Date().toISOString()
  const newTool: Tool = {
    ...tool,
    id: generateId(),
    viewCount: 0,
    createdAt: now,
    updatedAt: now
  }
  tools.push(newTool)
  saveTools(tools)
  return newTool
}

export function updateTool(id: string, updates: Partial<Tool>): Tool | null {
  const tools = getTools()
  const index = tools.findIndex(t => t.id === id)
  if (index === -1) return null
  
  tools[index] = {
    ...tools[index],
    ...updates,
    updatedAt: new Date().toISOString()
  }
  saveTools(tools)
  return tools[index]
}

export function deleteTool(id: string): boolean {
  const tools = getTools()
  const filtered = tools.filter(t => t.id !== id)
  if (filtered.length === tools.length) return false
  saveTools(filtered)
  return true
}

export function incrementViewCount(id: string): void {
  const tools = getTools()
  const tool = tools.find(t => t.id === id)
  if (tool) {
    tool.viewCount += 1
    tool.updatedAt = new Date().toISOString()
    saveTools(tools)
  }
}

// ========== 反馈管理 ==========

export function getFeedbacks(): Feedback[] {
  return getStorageData<Feedback[]>(STORAGE_KEYS.FEEDBACKS, [])
}

export function saveFeedbacks(feedbacks: Feedback[]): void {
  setStorageData(STORAGE_KEYS.FEEDBACKS, feedbacks)
}

export function getPendingFeedbacks(): Feedback[] {
  return getFeedbacks().filter(f => f.status === 'pending')
}

export function addFeedback(feedback: Omit<Feedback, 'id' | 'createdAt' | 'status'>): Feedback {
  const feedbacks = getFeedbacks()
  const newFeedback: Feedback = {
    ...feedback,
    id: generateId(),
    createdAt: new Date().toISOString(),
    status: 'pending'
  }
  feedbacks.push(newFeedback)
  saveFeedbacks(feedbacks)
  return newFeedback
}

export function processFeedback(id: string, action: string): Feedback | null {
  const feedbacks = getFeedbacks()
  const index = feedbacks.findIndex(f => f.id === id)
  if (index === -1) return null
  
  feedbacks[index] = {
    ...feedbacks[index],
    status: 'processed',
    processedAt: new Date().toISOString(),
    processedAction: action
  }
  saveFeedbacks(feedbacks)
  return feedbacks[index]
}

// ========== 管理员会话 ==========

export function isAdminLoggedIn(): boolean {
  return getStorageData<boolean>(STORAGE_KEYS.ADMIN_SESSION, false)
}

export function loginAdmin(): void {
  setStorageData(STORAGE_KEYS.ADMIN_SESSION, true)
}

export function logoutAdmin(): void {
  removeStorageData(STORAGE_KEYS.ADMIN_SESSION)
}

// ========== 初始化数据 ==========

export function isInitialized(): boolean {
  return getStorageData<boolean>(STORAGE_KEYS.INITIALIZED, false)
}

export function initializeData(defaultTools: Tool[] = []): void {
  if (isInitialized()) return
  
  // 初始化分类
  saveCategories(DEFAULT_CATEGORIES)
  
  // 初始化工具
  if (defaultTools.length > 0) {
    saveTools(defaultTools)
  }
  
  // 初始化反馈
  saveFeedbacks([])
  
  // 标记已初始化
  setStorageData(STORAGE_KEYS.INITIALIZED, true)
}

// 重置所有数据
export function resetAllData(): void {
  Object.values(STORAGE_KEYS).forEach(key => {
    removeStorageData(key)
  })
}

// 导出所有数据
export function exportAllData(): {
  categories: Category[]
  tools: Tool[]
  feedbacks: Feedback[]
} {
  return {
    categories: getCategories(),
    tools: getTools(),
    feedbacks: getFeedbacks()
  }
}

// 导入数据
export function importAllData(data: {
  categories?: Category[]
  tools?: Tool[]
  feedbacks?: Feedback[]
}): void {
  if (data.categories) saveCategories(data.categories)
  if (data.tools) saveTools(data.tools)
  if (data.feedbacks) saveFeedbacks(data.feedbacks)
}