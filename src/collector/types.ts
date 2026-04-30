/**
 * 采集系统类型定义
 */

// 采集源类型
export type SourceType = 'navigation' | 'github' | 'social' | 'manual'

// 采集源配置
export interface CollectSource {
  id: string
  name: string
  type: SourceType
  url: string
  enabled: boolean
  schedule?: string           // cron 表达式
  lastCollected?: string      // 最后采集时间
  config: SourceConfig
}

// 源配置
export interface SourceConfig {
  // HTML 解析配置
  selectors?: {
    container?: string        // 工具列表容器选择器
    title?: string           // 标题选择器
    url?: string             // URL 选择器
    description?: string     // 描述选择器
    icon?: string            // 图标选择器
  }
  // GitHub 特殊配置
  github?: {
    topic?: string           // GitHub topic
    language?: string        // 编程语言
    stars?: string           // 最小 star 数
  }
  // 请求配置
  request?: {
    headers?: Record<string, string>
    timeout?: number
  }
}

// 采集到的原始工具数据
export interface RawToolData {
  title: string
  url: string
  description?: string
  icon?: string
  source: string              // 来源 ID
  collectedAt: string
  rawHtml?: string           // 原始 HTML（用于调试）
}

// 待审核工具
export interface PendingTool extends RawToolData {
  id: string
  status: 'pending' | 'approved' | 'rejected'
  suggestedCategory?: string  // AI 建议的分类
  suggestedTags?: string[]   // AI 建议的标签
  submittedBy?: string       // 提交者（如果是用户投稿）
  reviewedBy?: string        // 审核人
  reviewedAt?: string        // 审核时间
  rejectReason?: string      // 拒绝原因
  createdAt: string
  updatedAt: string
}

// 解析规则
export interface ParseRule {
  sourceId: string
  rules: ParseRuleItem[]
}

export interface ParseRuleItem {
  field: 'title' | 'url' | 'description' | 'icon'
  selector: string
  attribute?: string         // 要提取的属性，如 href, src
  processor?: string        // 处理函数名
}

// 采集结果
export interface CollectResult {
  source: string
  success: boolean
  toolsFound: number
  toolsNew: number
  toolsDuplicate: number
  error?: string
  duration: number           // 耗时（毫秒）
  collectedAt: string
}

// 去重结果
export interface DedupResult {
  tool: RawToolData
  isDuplicate: boolean
  duplicateOf?: string       // 重复的工具 ID
  similarity?: number        // 相似度 0-1
}

// 分类结果
export interface ClassifyResult {
  tool: RawToolData
  category: string
  subCategory?: string
  tags: string[]
  confidence: number         // 置信度 0-1
}

// 工具状态
export type ToolStatus = 'active' | 'inactive' | 'unknown'

// 工具检测记录
export interface ToolCheckRecord {
  toolId: string
  url: string
  status: ToolStatus
  statusCode?: number
  responseTime?: number      // 响应时间（毫秒）
  errorMessage?: string
  checkedAt: string
}

// 采集统计
export interface CollectStats {
  totalSources: number
  activeSources: number
  totalTools: number
  pendingTools: number
  approvedTools: number
  rejectedTools: number
  lastCollectAt?: string
}