'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ExternalLink,
  Eye,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ChevronRight,
  Copy,
  Shield,
  User,
  Smartphone,
  Download,
  Layers,
  FileText,
  Home
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'

import { toolService, categoryService, feedbackService } from '@/lib/db'
import type { Tool } from '@/types/tool'
import type { Category } from '@/types/category'
import { FEEDBACK_REASONS } from '@/types/feedback'

// 检测状态配置
const CHECK_STATUS_CONFIG = {
  normal: { label: '正常', color: 'bg-green-500', icon: CheckCircle },
  need_login: { label: '需要登录', color: 'bg-yellow-500', icon: AlertTriangle },
  suspected_failed: { label: '疑似失效', color: 'bg-red-500', icon: XCircle },
  pending: { label: '待检测', color: 'bg-gray-500', icon: Clock }
}

// 报告原因选项
const REPORT_REASONS = [
  '无法访问',
  '需要登录',
  '功能异常',
  '其他问题'
]

export default function ToolDetailPage() {
  const params = useParams()
  const router = useRouter()
  const toolId = params.id as string

  const [tool, setTool] = useState<Tool | null>(null)
  const [category, setCategory] = useState<Category | null>(null)
  const [alternativeTools, setAlternativeTools] = useState<Tool[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  // 弹窗状态
  const [showDisclaimer, setShowDisclaimer] = useState(false)
  const [showReportDialog, setShowReportDialog] = useState(false)
  const [selectedReason, setSelectedReason] = useState('')
  const [reportSubmitted, setReportSubmitted] = useState(false)

  // 待跳转的链接
  const [pendingUrl, setPendingUrl] = useState('')

  useEffect(() => {
    if (!toolId) return

    const loadData = async () => {
      try {
        // 获取工具数据
        const toolData = await toolService.getById(toolId)
        if (!toolData) {
          setNotFound(true)
          setLoading(false)
          return
        }

        setTool(toolData)

        // 增加浏览量
        toolService.incrementViewCount(toolId)

        // 获取分类信息
        const categoryData = await categoryService.getById(toolData.categoryId)
        setCategory(categoryData)

        // 获取替代工具
        if (toolData.alternativeTools && toolData.alternativeTools.length > 0) {
          const allToolsData = await toolService.getAll()
          const alternatives = allToolsData.filter(
            (t: Tool) => toolData.alternativeTools.includes(t.id) && t.enabled
          )
          setAlternativeTools(alternatives)
        }
      } catch (error) {
        console.error('加载工具数据失败:', error)
        setNotFound(true)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [toolId])

  // 处理外链点击
  const handleLinkClick = (url: string) => {
    setPendingUrl(url)
    setShowDisclaimer(true)
  }

  // 确认跳转
  const confirmNavigation = () => {
    if (pendingUrl) {
      window.open(pendingUrl, '_blank', 'noopener,noreferrer')
    }
    setShowDisclaimer(false)
    setPendingUrl('')
  }

  // 提交报告
  const handleSubmitReport = async () => {
    if (!selectedReason || !tool) return

    try {
      await feedbackService.add({
        toolId: tool.id,
        toolName: tool.name,
        reason: selectedReason
      })
      setReportSubmitted(true)
      setTimeout(() => {
        setShowReportDialog(false)
        setReportSubmitted(false)
        setSelectedReason('')
      }, 1500)
    } catch (error) {
      console.error('提交反馈失败:', error)
    }
  }

  // 格式化时间
  const formatTime = (timeStr: string) => {
    try {
      return new Date(timeStr).toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch {
      return '-'
    }
  }

  // 加载中状态
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    )
  }

  // 404状态
  if (notFound || !tool) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <XCircle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">工具不存在</h1>
          <p className="text-muted-foreground mb-4">您访问的工具可能已被删除或不存在</p>
          <Button onClick={() => router.push('/')}>
            <Home className="h-4 w-4 mr-2" />
            返回首页
          </Button>
        </div>
      </div>
    )
  }

  const statusConfig = CHECK_STATUS_CONFIG[tool.checkStatus] || CHECK_STATUS_CONFIG.pending

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* 面包屑导航 */}
        <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-6">
          <Link href="/" className="hover:text-foreground transition-colors">
            首页
          </Link>
          <ChevronRight className="h-4 w-4" />
          {category && (
            <>
              <Link 
                href={`/category/${category.id}`} 
                className="hover:text-foreground transition-colors"
              >
                {category.name}
              </Link>
              <ChevronRight className="h-4 w-4" />
            </>
          )}
          <span className="text-foreground font-medium">{tool.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左侧：工具信息 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 工具标题卡片 */}
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-2xl mb-2">{tool.name}</CardTitle>
                    <p className="text-muted-foreground">{tool.summary}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Badge variant="outline" className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      {tool.viewCount}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* 属性标签 */}
                <div className="flex flex-wrap gap-2">
                  {tool.isNoLogin && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Shield className="h-3 w-3" />
                      免登录
                    </Badge>
                  )}
                  {tool.isFree && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      免费使用
                    </Badge>
                  )}
                  {tool.isChinese && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      中文界面
                    </Badge>
                  )}
                  {tool.noDownload && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Download className="h-3 w-3" />
                      无需下载
                    </Badge>
                  )}
                  {tool.mobileFriendly && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Smartphone className="h-3 w-3" />
                      移动端可用
                    </Badge>
                  )}
                  {tool.supportsBatch && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Layers className="h-3 w-3" />
                      支持批量
                    </Badge>
                  )}
                </div>

                {/* 检测状态 */}
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">检测状态：</span>
                  <Badge 
                    className={`${statusConfig.color} text-white flex items-center gap-1`}
                  >
                    <statusConfig.icon className="h-3 w-3" />
                    {statusConfig.label}
                  </Badge>
                  {tool.lastCheckTime && (
                    <span className="text-xs text-muted-foreground">
                      最后检测：{formatTime(tool.lastCheckTime)}
                    </span>
                  )}
                </div>

                {/* 操作按钮 */}
                <div className="flex flex-wrap gap-3">
                  <Button 
                    className="flex items-center gap-2"
                    onClick={() => handleLinkClick(tool.url)}
                  >
                    <ExternalLink className="h-4 w-4" />
                    访问官网
                  </Button>
                  {tool.backupUrl && (
                    <Button 
                      variant="outline"
                      className="flex items-center gap-2"
                      onClick={() => handleLinkClick(tool.backupUrl!)}
                    >
                      <Copy className="h-4 w-4" />
                      备用链接
                    </Button>
                  )}
                  <Button 
                    variant="ghost"
                    className="flex items-center gap-2 text-destructive hover:text-destructive"
                    onClick={() => setShowReportDialog(true)}
                  >
                    <AlertTriangle className="h-4 w-4" />
                    报告失效
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* 适用信息 */}
            {(tool.targetAudience.length > 0 || tool.usageScenario.length > 0) && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <User className="h-5 w-5" />
                    适用信息
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {tool.targetAudience.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-2">适用人群</h4>
                      <div className="flex flex-wrap gap-2">
                        {tool.targetAudience.map((audience, index) => (
                          <Badge key={index} variant="outline">
                            {audience}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {tool.usageScenario.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-2">适用场景</h4>
                      <div className="flex flex-wrap gap-2">
                        {tool.usageScenario.map((scenario, index) => (
                          <Badge key={index} variant="outline">
                            {scenario}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* 详细介绍 */}
            {tool.detailIntro && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    详细介绍
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div 
                    className="prose prose-sm dark:prose-invert max-w-none"
                    dangerouslySetInnerHTML={{ __html: tool.detailIntro }}
                  />
                </CardContent>
              </Card>
            )}

            {/* 使用步骤 */}
            {tool.usageSteps.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">使用步骤</CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-3">
                    {tool.usageSteps.map((step, index) => (
                      <li key={index} className="flex gap-3">
                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm flex items-center justify-center">
                          {index + 1}
                        </span>
                        <span className="text-sm leading-relaxed pt-0.5">{step}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            )}

            {/* 注意事项 */}
            {tool.precautions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2 text-amber-600">
                    <AlertTriangle className="h-5 w-5" />
                    注意事项
                  </CardTitle>
                </CardHeader>
                <CardContent>
       <ul className="space-y-2">
                    {tool.precautions.map((precaution, index) => (
                      <li key={index} className="flex gap-2 text-sm">
                        <span className="text-amber-500">•</span>
                        <span>{precaution}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* 标签 */}
            {tool.tags.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">相关标签</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {tool.tags.map((tag, index) => (
                      <Badge key={index} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* 右侧：相关工具推荐 */}
          <div className="space-y-6">
            {/* 替代工具推荐 */}
            {alternativeTools.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">替代工具推荐</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {alternativeTools.map((altTool) => (
                      <Link
                        key={altTool.id}
                        href={`/tool/${altTool.id}`}
                        className="block p-3 rounded-lg border hover:bg-accent transition-colors"
                      >
                        <h4 className="font-medium mb-1">{altTool.name}</h4>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {altTool.summary}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {altTool.isNoLogin && (
                            <Badge variant="outline" className="text-xs">免登录</Badge>
                          )}
                          {altTool.isFree && (
                            <Badge variant="outline" className="text-xs">免费</Badge>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 同分类工具 */}
            {category && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">同分类工具</CardTitle>
                </CardHeader>
                <CardContent>
                  <Link
                    href={`/category/${category.id}`}
                    className="block p-3 rounded-lg border hover:bg-accent transition-colors text-center"
                  >
                    <p className="text-sm text-muted-foreground mb-2">
                      查看更多 {category.name}
                    </p>
                    <Button variant="outline" size="sm">
                      查看全部
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}

            {/* 工具信息 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">工具信息</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">收录时间</span>
                  <span>{formatTime(tool.createdAt)}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">更新时间</span>
                  <span>{formatTime(tool.updatedAt)}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">浏览量</span>
                  <span className="flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    {tool.viewCount}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* 底部：报告问题区域 */}
        <div className="mt-8 p-4 bg-muted/50 rounded-lg">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="font-medium">发现问题？</h3>
              <p className="text-sm text-muted-foreground">
                如果您发现工具无法使用或有其他问题，请告诉我们
              </p>
            </div>
            <Button 
              variant="outline" 
              onClick={() => setShowReportDialog(true)}
              className="flex items-center gap-2"
            >
              <AlertTriangle className="h-4 w-4" />
              报告问题
            </Button>
          </div>
        </div>
      </div>

      {/* 免责声明弹窗 */}
      <Dialog open={showDisclaimer} onOpenChange={setShowDisclaimer}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>免责声明</DialogTitle>
            <DialogDescription>
              您即将离开 NavSphere，访问第三方网站。请注意：
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <p>1. 本站仅提供工具导航，不对第三方网站的内容负责。</p>
            <p>2. 请自行判断网站安全性，注意保护个人隐私。</p>
            <p>3. 如遇到问题，可返回本站报告。</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDisclaimer(false)}>
              取消
            </Button>
            <Button onClick={confirmNavigation}>
              我已了解，继续访问
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 报告失效弹窗 */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              报告工具问题
            </DialogTitle>
            <DialogDescription>
              请选择您遇到的问题类型
            </DialogDescription>
          </DialogHeader>
          
          {!reportSubmitted ? (
            <>
              <div className="space-y-3 py-4">
                {REPORT_REASONS.map((reason) => (
                  <button
                    key={reason}
                    onClick={() => setSelectedReason(reason)}
                    className={`w-full p-3 text-left rounded-lg border transition-colors ${
                      selectedReason === reason
                        ? 'border-primary bg-primary/10'
                        : 'hover:bg-accent'
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowReportDialog(false)}>
                  取消
                </Button>
                <Button 
                  onClick={handleSubmitReport}
                  disabled={!selectedReason}
                >
                  提交报告
                </Button>
              </DialogFooter>
            </>
          ) : (
            <div className="py-8 text-center">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
              <p className="font-medium">感谢您的反馈！</p>
              <p className="text-sm text-muted-foreground">我们会尽快处理</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}