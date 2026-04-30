/**
 * 巡检系统类型定义
 */

// 工具状态
export type ToolStatus = 'active' | 'inactive' | 'error' | 'unknown'

// 巡检结果
export interface CheckResult {
  toolId: string
  toolUrl: string
  toolName: string
  status: ToolStatus
  responseTime?: number
  statusCode?: number
  errorMessage?: string
  checkedAt: string
}

// 批量巡检结果
export interface BatchCheckResult {
  totalChecked: number
  activeCount: number
  inactiveCount: number
  errorCount: number
  results: CheckResult[]
  startedAt: string
  completedAt: string
  duration: number
}

// 巡检配置
export interface CheckConfig {
  timeout: number
  retries: number
  concurrency: number
  userAgent: string
}

// 巡检历史记录
export interface CheckHistory {
  id: string
  timestamp: string
  summary: {
    total: number
    active: number
    inactive: number
    error: number
  }
  changes: {
    newlyInactive: string[]
    recovered: string[]
  }
}

// 通知配置
export interface NotificationConfig {
  webhook?: string
  email?: string
  enabled: boolean
}

// 默认巡检配置
export const DEFAULT_CHECK_CONFIG: CheckConfig = {
  timeout: 10000,
  retries: 2,
  concurrency: 5,
  userAgent: 'NavSphere-ToolChecker/1.0'
}