/**
 * 反馈类型定义
 */

// 反馈状态
export type FeedbackStatus = 'pending' | 'processed'

// 反馈模型
export interface Feedback {
  id: string
  toolId: string                  // 工具ID
  toolName: string                // 工具名称（冗余，方便显示）
  reason: string                  // 报告原因
  createdAt: string               // 报告时间
  status: FeedbackStatus          // 处理状态
  processedAt?: string            // 处理时间
  processedAction?: string        // 处理动作描述
}

// 反馈原因选项
export const FEEDBACK_REASONS = [
  '工具无法访问',
  '需要登录才能使用',
  '功能已失效',
  '链接已变更',
  '存在安全问题',
  '其他问题'
]