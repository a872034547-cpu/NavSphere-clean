'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Wrench, AlertTriangle, MessageSquare, TrendingUp, Plus, Play } from 'lucide-react'
import { toolService, feedbackService, categoryService, statsService } from '@/lib/db'
import type { Tool } from '@/types/tool'
import type { Feedback } from '@/types/feedback'
import type { Category } from '@/types/category'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function DashboardPage() {
  const router = useRouter()
  const [tools, setTools] = useState<Tool[]>([])
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const loadData = async () => {
      setMounted(true)
      try {
        const [toolsData, feedbacksData, categoriesData] = await Promise.all([
          toolService.getAll(),
          feedbackService.getAll(),
          categoryService.getAll()
        ])
        setTools(toolsData)
        setFeedbacks(feedbacksData)
        setCategories(categoriesData)
      } catch (error) {
        console.error('加载数据失败:', error)
      }
    }
    loadData()
  }, [])

  // 统计数据
  const totalTools = tools.length
  const pendingTools = tools.filter(t => t.checkStatus === 'pending').length
  const todayAnomalies = tools.filter(t => {
    if (t.checkStatus !== 'suspected_failed' && t.checkStatus !== 'need_login') return false
    if (!t.lastCheckTime) return false
    const checkDate = new Date(t.lastCheckTime)
    const today = new Date()
    return checkDate.toDateString() === today.toDateString()
  }).length
  const pendingFeedbacks = feedbacks.filter(f => f.status === 'pending').length

  // 最近添加的工具（5条）
  const recentTools = [...tools]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)

  // 获取分类名称
  const getCategoryName = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId)
    return category?.name || '未分类'
  }

  // 获取状态标签
  const getStatusLabel = (status: string) => {
    const statusMap: Record<string, string> = {
      normal: '正常',
      need_login: '需要登录',
      suspected_failed: '疑似失效',
      pending: '待审核'
    }
    return statusMap[status] || status
  }

  // 获取状态颜色
  const getStatusColor = (status: string) => {
    const colorMap: Record<string, string> = {
      normal: 'text-green-600',
      need_login: 'text-yellow-600',
      suspected_failed: 'text-red-600',
      pending: 'text-blue-600'
    }
    return colorMap[status] || 'text-gray-600'
  }

  // 运行模拟检测
  const runCheck = async () => {
    const statuses: Tool['checkStatus'][] = ['normal', 'need_login', 'suspected_failed', 'pending']
    const now = new Date().toISOString()
    
    // 随机修改5-10个工具的状态
    const count = Math.floor(Math.random() * 6) + 5
    const shuffled = [...tools].sort(() => Math.random() - 0.5)
    const toUpdate = shuffled.slice(0, count)
    
    try {
      for (const tool of toUpdate) {
        const newStatus = statuses[Math.floor(Math.random() * statuses.length)]
        await toolService.update(tool.id, {
          checkStatus: newStatus,
          lastCheckTime: now
        })
      }
      
      // 刷新数据
      const updatedTools = await toolService.getAll()
      setTools(updatedTools)
      alert(`检测完成！已更新 ${count} 个工具的状态`)
    } catch (error) {
      console.error('检测失败:', error)
      alert('检测失败，请重试')
    }
  }

  if (!mounted) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-muted-foreground">加载中...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">仪表盘</h1>
        <div className="flex gap-2">
          <Button onClick={() => router.push('/admin/tools/add')}>
            <Plus className="h-4 w-4 mr-2" />
            添加工具
          </Button>
          <Button variant="outline" onClick={runCheck}>
            <Play className="h-4 w-4 mr-2" />
            运行检测
          </Button>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总工具数</CardTitle>
            <Wrench className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTools}</div>
            <p className="text-xs text-muted-foreground">
              已收录工具总数
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">待审核数</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingTools}</div>
            <p className="text-xs text-muted-foreground">
              等待审核的工具
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">今日异常数</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{todayAnomalies}</div>
            <p className="text-xs text-muted-foreground">
              今日检测异常的工具
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">未处理反馈</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingFeedbacks}</div>
            <p className="text-xs text-muted-foreground">
              待处理的用户反馈
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 最近添加的工具 */}
      <Card>
        <CardHeader>
          <CardTitle>最近添加的工具</CardTitle>
        </CardHeader>
        <CardContent>
          {recentTools.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              暂无工具数据
            </div>
          ) : (
            <div className="space-y-4">
              {recentTools.map((tool) => (
                <div
                  key={tool.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer"
                  onClick={() => router.push(`/admin/tools/${tool.id}`)}
                >
                  <div className="space-y-1">
                    <div className="font-medium">{tool.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {getCategoryName(tool.categoryId)}
                      {tool.subCategoryName && ` / ${tool.subCategoryName}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-sm">
                      <span className={`font-medium ${getStatusColor(tool.checkStatus)}`}>
                        {getStatusLabel(tool.checkStatus)}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {tool.isNoLogin && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs mr-2">
                          免登录
                        </span>
                      )}
                      {tool.isFree && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full bg-blue-100 text-blue-700 text-xs">
                          免费
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
      )}
        </CardContent>
      </Card>
    </div>
  )
}