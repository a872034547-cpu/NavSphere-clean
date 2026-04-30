/**
 * 巡检结果通知服务
 */

import type { BatchCheckResult, CheckResult, NotificationConfig } from './types'

// 发送通知
export async function sendNotification(
  result: BatchCheckResult,
  config: NotificationConfig
): Promise<boolean> {
  if (!config.enabled) {
    return false
  }

  const message = formatNotificationMessage(result)
  
  // Webhook 通知
  if (config.webhook) {
    try {
      await fetch(config.webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: message,
          data: result
        })
      })
      return true
    } catch (error) {
      console.error('Webhook notification failed:', error)
    }
  }

  return false
}

// 格式化通知消息
function formatNotificationMessage(result: BatchCheckResult): string {
  const lines = [
    '🔧 工具巡检报告',
    `📅 时间: ${result.startedAt}`,
    `⏱️ 耗时: ${(result.duration / 1000).toFixed(2)}s`,
    '',
    '📊 统计:',
    `  ✅ 正常: ${result.activeCount}`,
    `  ⚠️ 异常: ${result.inactiveCount}`,
    `  ❌ 错误: ${result.errorCount}`,
    `  📝 总计: ${result.totalChecked}`
  ]

  // 列出异常工具
  const inactiveTools = result.results.filter(r => r.status === 'inactive' || r.status === 'error')
  if (inactiveTools.length > 0) {
    lines.push('', '⚠️ 异常工具:')
    inactiveTools.slice(0, 10).forEach(tool => {
      lines.push(`  - ${tool.toolName}: ${tool.errorMessage || `HTTP ${tool.statusCode}`}`)
    })
    if (inactiveTools.length > 10) {
      lines.push(`  ... 还有 ${inactiveTools.length - 10} 个`)
    }
  }

  return lines.join('\n')
}

// 发送变更通知（用于检测到状态变化时）
export async function sendChangeNotification(
  changes: { newlyInactive: CheckResult[]; recovered: CheckResult[] },
  config: NotificationConfig
): Promise<boolean> {
  if (!config.enabled) return false
  if (changes.newlyInactive.length === 0 && changes.recovered.length === 0) {
    return false
  }

  const lines = ['🔔 工具状态变更通知', '']

  if (changes.newlyInactive.length > 0) {
    lines.push('❌ 新增异常工具:')
    changes.newlyInactive.forEach(tool => {
      lines.push(`  - ${tool.toolName} (${tool.toolUrl})`)
    })
    lines.push('')
  }

  if (changes.recovered.length > 0) {
    lines.push('✅ 已恢复工具:')
    changes.recovered.forEach(tool => {
      lines.push(`  - ${tool.toolName} (${tool.toolUrl})`)
    })
  }

  const message = lines.join('\n')

  if (config.webhook) {
    try {
      await fetch(config.webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: message })
      })
      return true
    } catch (error) {
      console.error('Change notification failed:', error)
    }
  }

  return false
}