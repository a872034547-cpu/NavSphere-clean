/**
 * 工具类型定义
 */

// 检测状态
export type CheckStatus = 'normal' | 'need_login' | 'suspected_failed' | 'pending'

// 工具模型
export interface Tool {
  id: string
  // 基础信息
  name: string                    // 工具名称
  url: string                     // 官网链接
  backupUrl?: string              // 备用链接
  
  // 分类
  categoryId: string              // 一级分类ID
  subCategoryName?: string        // 二级分类名（字符串）
  
  // 标签
  tags: string[]                  // 标签数组（如["压缩","在线","免费"]）
  
  // 描述
  summary: string                 // 短摘要 30-80字
  
  // 适用信息
  targetAudience: string[]        // 适用人群（如["学生","办公","创作者"]）
  usageScenario: string[]         // 适用场景（如["批量处理图片"]）
  
  // 属性标志
  isNoLogin: boolean              // 是否免登录
  isFree: boolean                 // 是否免费
  isChinese: boolean              // 是否中文界面
  noDownload: boolean             // 是否无需下载
  mobileFriendly: boolean         // 是否移动端可用
  
  // 限制说明
  hasExportLimit: boolean         // 是否有导出限制
  supportsBatch: boolean          // 是否支持批量
  
  // 详细介绍
  detailIntro: string             // 详细介绍（富文本/HTML）
  usageSteps: string[]            // 使用步骤
  precautions: string[]           // 注意事项
  
  // 替代工具
  alternativeTools: string[]      // 替代工具ID数组
  
  // 检测状态
  checkStatus: CheckStatus
  lastCheckTime: string          // 最后检测时间（ISO字符串）
  isRedirected: boolean          // 是否跳转
  redirectUrl?: string           // 跳转后的URL
  httpStatus?: number            // HTTP状态码
  responseTime?: number          // 响应时间(ms)
  
  // 统计
  viewCount: number              // 浏览量
  isEditorPick: boolean          // 是否编辑推荐
  
  // 时间戳
  createdAt: string
  updatedAt: string
  enabled: boolean
}

// 工具列表项（简化版，用于列表展示）
export interface ToolListItem {
  id: string
  name: string
  summary: string
  categoryId: string
  categoryName: string
  tags: string[]
  isNoLogin: boolean
  isFree: boolean
  isChinese: boolean
  mobileFriendly: boolean
  checkStatus: CheckStatus
  viewCount: number
  isEditorPick: boolean
}

// 工具筛选条件
export interface ToolFilter {
  categoryId?: string
  isNoLogin?: boolean
  isFree?: boolean
  isChinese?: boolean
  mobileFriendly?: boolean
  checkStatus?: CheckStatus
  search?: string
}

// 工具排序选项
export type ToolSortOption = 'recommend' | 'latest' | 'updated' | 'popular'

// 功能标签列表
export const FUNCTIONAL_TAGS = [
  '压缩', '转换', '合并', '拆分', 'OCR', '抠图', '去水印', 
  '批量处理', '在线编辑', '格式转换', '提取', '生成'
]

// 属性标签列表
export const ATTRIBUTE_TAGS = [
  '免登录', '免费', '中文', '无需下载', '移动端可用', '无需注册'
]

// 场景标签列表
export const SCENARIO_TAGS = [
  '学生', '办公', '创作者', '程序员', '新媒体', '设计', '站长'
]