/**
 * 采集系统类型定义
 */

// 采集源类型
export type CollectSourceType = 'navigation' | 'github' | 'api'

// 采集源状态
export type CollectStatus = 'running' | 'completed' | 'failed'

// 待审核工具状态
export type PendingToolStatus = 'pending' | 'approved' | 'rejected'

// 采集源配置
export interface CollectSource {
  id: string
  name: string
  type: CollectSourceType
  url: string
  config: Record<string, unknown>
  enabled: boolean
  lastCollectAt: string | null
  collectCount: number
  createdAt: string
  updatedAt: string
}

// 数据库原始数据类型
export interface CollectSourceRaw {
  id: string
  name: string
  type: string
  url: string
  config: Record<string, unknown>
  enabled: boolean
  last_collect_at: string | null
  collect_count: number
  created_at: string
  updated_at: string
}

// 检测状态
export type DetectionStatus = 'pending' | 'checking' | 'valid' | 'invalid'

// 待审核工具
export interface PendingTool {
  id: string
  name: string
  url: string
  categoryId: string | null
  tags: string[]
  summary: string
  sourceId: string | null
  sourceType: string
  rawData: Record<string, unknown>
  status: PendingToolStatus
  reviewedAt: string | null
  reviewerNote: string | null
  createdAt: string
  // 新增检测字段（可选，兼容旧数据）
  detectionStatus?: DetectionStatus | null
  detectionReason?: string | null
  isLoginFree?: boolean | null
  isFree?: boolean | null
  sourceKeyword?: string | null
  collectedAt?: string | null
}

// 数据库原始数据类型
export interface PendingToolRaw {
  id: string
  name: string
  url: string
  category_id: string | null
  tags: string[]
  summary: string
  source_id: string | null
  source_type: string
  raw_data: Record<string, unknown>
  status: string
  reviewed_at: string | null
  reviewer_note: string | null
  created_at: string
  // 新增检测字段
  detection_status: string | null
  detection_reason: string | null
  is_login_free: boolean | null
  is_free: boolean | null
  source_keyword: string | null
  collected_at: string | null
}

// 采集历史
export interface CollectHistory {
  id: string
  sourceId: string | null
  status: CollectStatus
  toolsFound: number
  toolsAdded: number
  errorMessage: string | null
  startedAt: string
  completedAt: string | null
}

// 数据库原始数据类型
export interface CollectHistoryRaw {
  id: string
  source_id: string | null
  status: string
  tools_found: number
  tools_added: number
  error_message: string | null
  started_at: string
  completed_at: string | null
}

// 采集结果
export interface CollectResult {
  success: boolean
  sourceId: string
  sourceName: string
  toolsFound: number
  toolsAdded: number
  errors: string[]
}

// 默认采集源
export const DEFAULT_COLLECT_SOURCES: Omit<CollectSource, 'id' | 'createdAt' | 'updatedAt' | 'lastCollectAt' | 'collectCount'>[] = [
  // 搜索引擎（已验证可用）
  {
    name: 'Bing',
    type: 'api',
    url: 'https://www.bing.com/search',
    config: {
      note: '最稳定，推荐使用',
      keywords: ['在线工具', '免费工具', '免登录工具']
    },
    enabled: true
  },
  {
    name: '百度',
    type: 'api',
    url: 'https://www.baidu.com/s',
    config: {
      note: '链接可能加密，需解析',
      keywords: ['在线工具', '免费工具']
    },
    enabled: true
  },
  // 导航站
  {
    name: '工具达人',
    type: 'navigation',
    url: 'https://www.toolda.com',
    config: {},
    enabled: true
  },
  {
    name: '小众软件',
    type: 'navigation',
    url: 'https://www.appinn.com',
    config: {},
    enabled: true
  }
]