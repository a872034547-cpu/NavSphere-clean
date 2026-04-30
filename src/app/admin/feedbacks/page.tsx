'use client'

import { useState, useEffect } from 'react'
import { feedbackService, toolService } from '@/lib/db'
import type { Feedback } from '@/types/feedback'
import type { Tool } from '@/types/tool'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/registry/new-york/ui/table'
import { Button } from '@/registry/new-york/ui/button'
import { Badge } from '@/registry/new-york/ui/badge'
import { Check, X } from 'lucide-react'

// 格式化日期时间
function formatDateTime(isoString: string): string {
  const date = new Date(isoString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 状态标签映射
const statusLabels: Record<string, string> = {
  pending: '待处理',
  processed: '已处理'
}

// 工具状态选项
const toolStatusOptions = [
  { value: 'normal', label: '正常' },
  { value: 'need_login', label: '需要登录' },
  { value: 'suspected_failed', label: '疑似失效' },
  { value: 'pending', label: '待检测' }
]

export default function FeedbacksPage() {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([])
  const [loading, setLoading] = useState(true)
  const [toolStatusMap, setToolStatusMap] = useState<Record<string, Tool['checkStatus']>>({})

  // 加载反馈数据
  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await feedbackService.getAll()
        // 按时间倒序排列，待处理的在前
        data.sort((a, b) => {
          if (a.status === 'pending' && b.status !== 'pending') return -1
          if (a.status !== 'pending' && b.status === 'pending') return 1
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        })
        setFeedbacks(data)
        
        // 加载所有相关工具的状态
        const toolIds = [...new Set(data.map(f => f.toolId))]
        const statusMap: Record<string, Tool['checkStatus']> = {}
        for (const toolId of toolIds) {
          const tool = await toolService.getById(toolId)
          if (tool) {
            statusMap[toolId] = tool.checkStatus
          }
        }
        setToolStatusMap(statusMap)
      } catch (error) {
        console.error('加载反馈失败:', error)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  // 标记为已处理
  const handleProcess = async (feedbackId: string) => {
    try {
      await feedbackService.process(feedbackId, '标记为已处理')
      // 重新加载数据
      const data = await feedbackService.getAll()
      data.sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1
        if (a.status !== 'pending' && b.status === 'pending') return 1
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      })
      setFeedbacks(data)
    } catch (error) {
      console.error('处理反馈失败:', error)
    }
  }

  // 一键修改工具状态
  const handleUpdateToolStatus = async (feedback: Feedback, newStatus: Tool['checkStatus']) => {
    try {
      // 更新工具状态
      await toolService.update(feedback.toolId, { checkStatus: newStatus })
      // 标记反馈为已处理
      const statusLabel = toolStatusOptions.find(opt => opt.value === newStatus)?.label || newStatus
      await feedbackService.process(feedback.id, `已将工具状态修改为: ${statusLabel}`)
      
      // 更新本地状态
      setToolStatusMap(prev => ({ ...prev, [feedback.toolId]: newStatus }))
      
      // 重新加载反馈数据
      const data = await feedbackService.getAll()
      data.sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1
        if (a.status !== 'pending' && b.status === 'pending') return 1
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      })
      setFeedbacks(data)
    } catch (error) {
      console.error('更新工具状态失败:', error)
    }
  }

  // 获取工具当前状态
  const getToolStatus = (toolId: string): string => {
    return toolStatusMap[toolId] || 'unknown'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">加载中...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">反馈处理</h1>
          <p className="text-muted-foreground mt-1">
            管理用户提交的工具失效报告
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            待处理: {feedbacks.filter(f => f.status === 'pending').length}
          </Badge>
          <Badge variant="secondary">
            总计: {feedbacks.length}
          </Badge>
        </div>
      </div>

      {/* 反馈列表 */}
      {feedbacks.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          暂无反馈数据
        </div>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[150px]">工具名称</TableHead>
                <TableHead className="w-[200px]">报告原因</TableHead>
                <TableHead className="w-[80px]">当前状态</TableHead>
                <TableHead className="w-[150px]">报告时间</TableHead>
                <TableHead className="w-[100px]">处理状态</TableHead>
                <TableHead className="w-[250px]">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {feedbacks.map((feedback) => (
                <TableRow key={feedback.id}>
                  {/* 工具名称 */}
                  <TableCell className="font-medium">
                    {feedback.toolName}
                  </TableCell>
                  
                  {/* 报告原因 */}
                  <TableCell>
                    {feedback.reason}
                  </TableCell>
                  
                  {/* 当前工具状态 */}
                  <TableCell>
                    <Badge 
                      variant={
                        getToolStatus(feedback.toolId) === 'normal' ? 'default' :
                        getToolStatus(feedback.toolId) === 'need_login' ? 'secondary' :
                        getToolStatus(feedback.toolId) === 'suspected_failed' ? 'destructive' :
                        'outline'
                      }
                    >
                      {toolStatusOptions.find(opt => opt.value === getToolStatus(feedback.toolId))?.label || '未知'}
                    </Badge>
                  </TableCell>
                  
                  {/* 报告时间 */}
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDateTime(feedback.createdAt)}
                  </TableCell>
                  
                  {/* 处理状态 */}
                  <TableCell>
                    <Badge
                      variant={feedback.status === 'pending' ? 'outline' : 'secondary'}
                      className={
                        feedback.status === 'pending'
                          ? 'bg-yellow-100 text-yellow-800 border-yellow-300 hover:bg-yellow-200'
                          : 'bg-green-100 text-green-800 hover:bg-green-200'
                      }
                    >
                      {statusLabels[feedback.status]}
                    </Badge>
                  </TableCell>
                  
                  {/* 操作按钮 */}
                  <TableCell>
                    {feedback.status === 'pending' ? (
                      <div className="flex flex-wrap gap-2">
                        {/* 快捷修改状态按钮 */}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUpdateToolStatus(feedback, 'suspected_failed')}
                          className="text-red-600 hover:text-red-700"
                        >
                          <X className="w-4 h-4 mr-1" />
                          标记失效
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUpdateToolStatus(feedback, 'need_login')}
                          className="text-yellow-600 hover:text-yellow-700"
                        >
                          需登录
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUpdateToolStatus(feedback, 'normal')}
                          className="text-green-600 hover:text-green-700"
                        >
                          <Check className="w-4 h-4 mr-1" />
                          正常
                        </Button>
                        {/* 仅标记已处理 */}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleProcess(feedback.id)}
                        >
                          忽略
                        </Button>
                      </div>
                    ) : (
                      <div className="text-sm text-muted-foreground">
                        {feedback.processedAction || '已处理'}
                        {feedback.processedAt && (
                          <span className="block text-xs">
                            {formatDateTime(feedback.processedAt)}
                          </span>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}