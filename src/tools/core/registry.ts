/**
 * 工具注册表
 * 集中管理所有自研工具的注册信息
 */

import type { ToolRegistration, ToolMeta, ToolCategoryId } from './types'

// 工具注册表 Map
const toolRegistry = new Map<string, ToolRegistration>()

/**
 * 注册工具
 */
export function registerTool(registration: ToolRegistration): void {
  if (toolRegistry.has(registration.meta.id)) {
    console.warn(`Tool "${registration.meta.id}" is already registered, overwriting...`)
  }
  toolRegistry.set(registration.meta.id, registration)
}

/**
 * 获取工具
 */
export function getTool(id: string): ToolRegistration | undefined {
  return toolRegistry.get(id)
}

/**
 * 获取所有工具
 */
export function getAllTools(): ToolRegistration[] {
  return Array.from(toolRegistry.values())
}

/**
 * 按分类获取工具
 */
export function getToolsByCategory(category: ToolCategoryId): ToolRegistration[] {
  return getAllTools().filter(tool => tool.meta.category === category)
}

/**
 * 获取所有工具元数据
 */
export function getAllToolMetas(): ToolMeta[] {
  return getAllTools().map(tool => tool.meta)
}

/**
 * 搜索工具
 */
export function searchTools(query: string): ToolRegistration[] {
  const lowerQuery = query.toLowerCase()
  return getAllTools().filter(tool => {
    const meta = tool.meta
    return (
      meta.name.toLowerCase().includes(lowerQuery) ||
      meta.description.toLowerCase().includes(lowerQuery) ||
      meta.keywords.some(kw => kw.toLowerCase().includes(lowerQuery))
    )
  })
}

/**
 * 检查工具是否存在
 */
export function hasTool(id: string): boolean {
  return toolRegistry.has(id)
}

/**
 * 获取工具数量
 */
export function getToolCount(): number {
  return toolRegistry.size
}

// 导出类型
export type { ToolRegistration, ToolMeta }