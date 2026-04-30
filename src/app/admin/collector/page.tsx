'use client'

/**
 * 采集管理后台页面
 * 支持自动采集和手动触发
 * 新增：SearXNG搜索采集、SSE实时进度、免登录/免费检测
 */

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  RefreshCw, Play, CheckCircle, XCircle, Clock,
  Database, Globe, Github, ArrowLeft, Settings,
  Plus, Trash2, Edit, Calendar, Zap, AlertCircle,
  Sparkles, Bot, Loader2, Search, Shield, Eye,
  Server, Activity, Terminal, Check, Ban, History
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { CollectSource, PendingTool, CollectHistory } from '@/types/collector'

export default function CollectorPage() {
  const router = useRouter()
  const [sources, setSources] = useState<CollectSource[]>([])
  const [pendingTools, setPendingTools] = useState<PendingTool[]>([])
  const [history, setHistory] = useState<CollectHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [collecting, setCollecting] = useState(false)
  const [showAddSource, setShowAddSource] = useState(false)
  const [editingSource, setEditingSource] = useState<CollectSource | null>(null)
  const [autoCollectEnabled, setAutoCollectEnabled] = useState(false)
  const [cronExpression, setCronExpression] = useState('0 0 * * *')
  const [collectKeywords, setCollectKeywords] = useState('')
  const [useNavigationSites, setUseNavigationSites] = useState(true)
  const [useSearch, setUseSearch] = useState(true)
  
  // 批量选择状态
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  
  // 采集进度状态
  const [progress, setProgress] = useState<{
    current: number
    total: number
    percentage: number
    message: string
    sourceName: string
    toolsFound: number
    toolsAdded: number
    estimatedTimeRemaining: number
    logs: Array<{ time: string; message: string; type: 'info' | 'success' | 'error' }>
  }>({
    current: 0,
    total: 0,
    percentage: 0,
    message: '',
    sourceName: '',
    toolsFound: 0,
    toolsAdded: 0,
    estimatedTimeRemaining: 0,
    logs: []
  })
  
  // AI 采集状态
  const [aiCollecting, setAiCollecting] = useState(false)
  const [aiPlatform, setAiPlatform] = useState('deepseek')
  const [aiApiKey, setAiApiKey] = useState('')
  const [aiApiUrl, setAiApiUrl] = useState('')  // 自定义API URL
  const [aiModel, setAiModel] = useState('')    // 自定义模型
  const [aiPromptType, setAiPromptType] = useState('general')
  const [aiCategory, setAiCategory] = useState('')
  const [aiCustomQuery, setAiCustomQuery] = useState('')
  
  // Linux.do 采集状态
  const [linuxPostContent, setLinuxPostContent] = useState('')
  const [linuxParsing, setLinuxParsing] = useState(false)
  const [linuxParsedTools, setLinuxParsedTools] = useState<Array<{
    name: string
    url: string
    description: string
    accessible: boolean
    responseTime: number
    statusCode: number
    error?: string
  }>>([])
  const [linuxSelectedTools, setLinuxSelectedTools] = useState<Set<string>>(new Set())
  const [linuxSubmitting, setLinuxSubmitting] = useState(false)
  const [aiPlatforms, setAiPlatforms] = useState<Array<{id: string, name: string}>>([])
  const [aiCategories, setAiCategories] = useState<string[]>([])
  
  // SearXNG 采集状态
  const [searxngCollecting, setSearxngCollecting] = useState(false)
  const [searxngKeywords, setSearxngKeywords] = useState('免登录 在线工具\n免费 PDF转换\n免登录 图片压缩\n免费 JSON格式化\n免登录 二维码生成')
  const [requireLoginFree, setRequireLoginFree] = useState(true)
  const [requireFree, setRequireFree] = useState(true)
  
  // SSE 实时进度状态
  const [sseProgress, setSseProgress] = useState(0)
  const [sseStage, setSseStage] = useState('')
  const [sseLogs, setSseLogs] = useState<Array<{ time: string; message: string; level: string }>>([])
  const [sseResult, setSseResult] = useState<{
    success: boolean
    stats?: {
      candidates: number
      passed: number
      added: number
      skipped: number
      loginFree: number
      free: number
    }
  } | null>(null)
  const logsEndRef = useRef<HTMLDivElement>(null)

  // 新采集源表单
  const [newSource, setNewSource] = useState({
    name: '',
    type: 'navigation' as 'navigation' | 'github' | 'api',
    url: '',
    enabled: true
  })

  // 加载数据
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      await Promise.all([
        loadSources(),
        loadPendingTools(),
        loadHistory(),
        loadAIConfig()
      ])
    } finally {
      setLoading(false)
    }
  }
  
  const loadAIConfig = async () => {
    try {
      const res = await fetch('/api/admin/collector/ai-collect')
      if (res.ok) {
        const data = await res.json()
        setAiPlatforms(data.platforms || [])
        setAiCategories(data.categories || [])
      }
    } catch (error) {
      console.error('加载 AI 配置失败:', error)
    }
  }

  const loadSources = async () => {
    try {
      const res = await fetch('/api/admin/collector/sources')
      if (res.ok) {
        const data = await res.json()
        setSources(data.sources || [])
      }
    } catch (error) {
      console.error('加载采集源失败:', error)
    }
  }

  const loadPendingTools = async () => {
    try {
      const res = await fetch('/api/admin/collector/pending')
      if (res.ok) {
        const data = await res.json()
        setPendingTools(data.tools || [])
      }
    } catch (error) {
      console.error('加载待审核工具失败:', error)
    }
  }

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/admin/collector/history')
      if (res.ok) {
        const data = await res.json()
        setHistory(data.history || [])
      }
    } catch (error) {
      console.error('加载采集历史失败:', error)
    }
  }

  // 执行采集（使用 SSE 流式进度）
  const runCollection = async (sourceId?: string) => {
    setCollecting(true)
    
    // 重置进度状态
    setProgress({
      current: 0,
      total: 0,
      percentage: 0,
      message: '正在初始化采集...',
      sourceName: '',
      toolsFound: 0,
      toolsAdded: 0,
      estimatedTimeRemaining: 0,
      logs: []
    })
    
    try {
      // 解析关键词
      const keywords = collectKeywords
        .split(/[,，\n]/)
        .map(k => k.trim())
        .filter(k => k.length > 0)
      
      // 根据 sourceId 解析采集源类型和名称
      let sourceType: string | undefined
      let sourceName: string | undefined
      
      if (sourceId) {
        const source = sources.find(s => s.id === sourceId)
        if (source) {
          sourceType = source.type === 'api' ? 'search' : source.type
          sourceName = source.name
        }
      }
      
      // 使用 SSE 流式 API
      const res = await fetch('/api/admin/collector/collect-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType,
          sourceName,
          keywords,
          useNavigationSites,
          useSearch
        })
      })
      
      if (!res.ok) {
        throw new Error('采集请求失败')
      }
      
      const reader = res.body?.getReader()
      if (!reader) {
        throw new Error('无法读取响应流')
      }
      
      const decoder = new TextDecoder()
      let buffer = ''
      
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const event = JSON.parse(line.slice(6))
              handleProgressEvent(event)
            } catch (e) {
              console.error('解析事件失败:', e)
            }
          }
        }
      }
      
      loadData()
    } catch (error) {
      console.error('采集失败:', error)
      setProgress(prev => ({
        ...prev,
        message: `采集失败: ${error}`,
        logs: [...prev.logs, { time: new Date().toLocaleTimeString(), message: `错误: ${error}`, type: 'error' }]
      }))
    } finally {
      setCollecting(false)
    }
  }
  
  // 处理进度事件
  const handleProgressEvent = (event: {
    type: string
    message: string
    current?: number
    total?: number
    percentage?: number
    sourceName?: string
    toolName?: string
    toolUrl?: string
    toolsFound?: number
    toolsAdded?: number
    errors?: string[]
    estimatedTimeRemaining?: number
  }) => {
    const time = new Date().toLocaleTimeString()
    
    setProgress(prev => {
      const newLogs = [...prev.logs]
      
      // 添加日志
      if (event.type === 'source_start') {
        newLogs.push({ time, message: `开始采集: ${event.sourceName}`, type: 'info' })
      } else if (event.type === 'source_complete') {
        newLogs.push({ time, message: `完成采集: ${event.sourceName}`, type: 'success' })
      } else if (event.type === 'tool_found') {
        newLogs.push({ time, message: `发现工具: ${event.toolName}`, type: 'success' })
      } else if (event.type === 'error') {
        newLogs.push({ time, message: event.message, type: 'error' })
      } else if (event.type === 'complete') {
        newLogs.push({ time, message: event.message, type: 'success' })
      }
      
      // 限制日志数量
      if (newLogs.length > 100) {
        newLogs.splice(0, newLogs.length - 100)
      }
      
      return {
        current: event.current ?? prev.current,
        total: event.total ?? prev.total,
        percentage: event.percentage ?? prev.percentage,
        message: event.message || prev.message,
        sourceName: event.sourceName || prev.sourceName,
        toolsFound: event.toolsFound ?? prev.toolsFound,
        toolsAdded: event.toolsAdded ?? prev.toolsAdded,
        estimatedTimeRemaining: event.estimatedTimeRemaining ?? prev.estimatedTimeRemaining,
        logs: newLogs
      }
    })
  }

  // 添加采集源
  const handleAddSource = async () => {
    try {
      const res = await fetch('/api/admin/collector/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSource)
      })
      
      if (res.ok) {
        setShowAddSource(false)
        setNewSource({ name: '', type: 'navigation', url: '', enabled: true })
        loadSources()
      }
    } catch (error) {
      console.error('添加采集源失败:', error)
    }
  }

  // 删除采集源
  const handleDeleteSource = async (id: string) => {
    if (!confirm('确定要删除此采集源吗？')) return
    
    try {
      const res = await fetch(`/api/admin/collector/sources?id=${id}`, {
        method: 'DELETE'
      })
      
      if (res.ok) {
        loadSources()
      }
    } catch (error) {
      console.error('删除采集源失败:', error)
    }
  }
  
  // Linux.do 解析帖子内容
  const handleLinuxParse = async () => {
    if (!linuxPostContent.trim()) return
    
    setLinuxParsing(true)
    setLinuxParsedTools([])
    setLinuxSelectedTools(new Set())
    
    try {
      const res = await fetch('/api/admin/collector/linux-do', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: linuxPostContent })
      })
      
      const data = await res.json()
      
      if (data.success) {
        setLinuxParsedTools(data.tools)
        // 默认选中所有可访问的工具
        const accessibleUrls = data.tools
          .filter((t: any) => t.accessible)
          .map((t: any) => t.url)
        setLinuxSelectedTools(new Set(accessibleUrls))
      } else {
        alert(data.error || '解析失败')
      }
    } catch (error) {
      console.error('解析失败:', error)
      alert('解析失败，请重试')
    } finally {
      setLinuxParsing(false)
    }
  }
  
  // Linux.do 提交审核
  const handleLinuxSubmit = async () => {
    if (linuxSelectedTools.size === 0) return
    
    setLinuxSubmitting(true)
    
    try {
      const selectedTools = linuxParsedTools.filter(t => linuxSelectedTools.has(t.url))
      
      const res = await fetch('/api/admin/collector/linux-do', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tools: selectedTools })
      })
      
      const data = await res.json()
      
      if (data.success) {
        alert(`成功提交 ${data.saved} 个工具到待审核队列`)
        setLinuxParsedTools([])
        setLinuxSelectedTools(new Set())
        setLinuxPostContent('')
        // 刷新待审核列表
        loadPendingTools()
      } else {
        alert(data.error || '提交失败')
      }
    } catch (error) {
      console.error('提交失败:', error)
      alert('提交失败，请重试')
    } finally {
      setLinuxSubmitting(false)
    }
  }
  
  // AI 采集
  const runAICollect = async () => {
    setAiCollecting(true)
    try {
      const res = await fetch('/api/admin/collector/ai-collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'api',
          platform: aiPlatform,
          apiKey: aiApiKey || undefined,
          apiUrl: aiPlatform === 'custom' ? aiApiUrl : undefined,
          model: aiPlatform === 'custom' ? aiModel : undefined,
          promptType: aiPromptType,
          category: aiCategory,
          customQuery: aiCustomQuery,
        })
      })
      
      if (res.ok) {
        const data = await res.json()
        alert(`AI 采集完成！发现 ${data.toolsFound} 个工具，新增 ${data.toolsAdded} 个`)
        loadData()
      } else {
        const errorData = await res.json()
        alert(`AI 采集失败: ${errorData.error || '请检查 API Key 配置'}`)
      }
    } catch (error) {
      console.error('AI 采集失败:', error)
      alert('AI 采集失败，请检查网络连接')
    } finally {
      setAiCollecting(false)
    }
  }
  
  // SearXNG 采集（使用 SSE 实时进度）
  const runSearXNGCollect = async () => {
    setSearxngCollecting(true)
    setSseProgress(0)
    setSseStage('初始化')
    setSseLogs([])
    setSseResult(null)
    
    try {
      // 解析关键词
      const keywords = searxngKeywords
        .split(/[,，\n]/)
        .map(k => k.trim())
        .filter(k => k.length > 0)
      
      if (keywords.length === 0) {
        alert('请输入至少一个搜索关键词')
        setSearxngCollecting(false)
        return
      }
      
      // 使用 SSE API
      const res = await fetch('/api/admin/collector/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'searxng',
          keywords,
          requireLoginFree,
          requireFree,
        })
      })
      
      if (!res.ok) {
        throw new Error('采集请求失败')
      }
      
      const reader = res.body?.getReader()
      if (!reader) {
        throw new Error('无法读取响应流')
      }
      
      const decoder = new TextDecoder()
      let buffer = ''
      
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            const eventType = line.slice(7)
            continue
          }
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))
              
              // 处理不同类型的事件
              if (data.message && data.level) {
                // 日志事件
                setSseLogs(prev => {
                  const newLogs = [...prev, {
                    time: new Date().toLocaleTimeString(),
                    message: data.message,
                    level: data.level
                  }]
                  // 限制日志数量
                  if (newLogs.length > 200) {
                    return newLogs.slice(-200)
                  }
                  return newLogs
                })
              } else if (data.progress !== undefined && data.stage) {
                // 进度事件
                setSseProgress(data.progress)
                setSseStage(data.stage)
              } else if (data.success !== undefined) {
                // 结果事件
                setSseResult(data)
              }
            } catch (e) {
              console.error('解析事件失败:', e)
            }
          }
        }
      }
      
      // 滚动到日志底部
      setTimeout(() => {
        logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
      
      loadData()
    } catch (error) {
      console.error('SearXNG 采集失败:', error)
      setSseLogs(prev => [...prev, {
        time: new Date().toLocaleTimeString(),
        message: `采集失败: ${error}`,
        level: 'error'
      }])
    } finally {
      setSearxngCollecting(false)
    }
  }
  
  // AI 采集（使用 SSE 实时进度）
  const runAICollectSSE = async () => {
    setSearxngCollecting(true)
    setSseProgress(0)
    setSseStage('初始化')
    setSseLogs([])
    setSseResult(null)
    
    try {
      // 使用 SSE API
      const res = await fetch('/api/admin/collector/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'ai',
          aiConfig: {
            platform: aiPlatform,
            apiKey: aiApiKey || undefined,
            apiUrl: aiPlatform === 'custom' ? aiApiUrl : undefined,
            model: aiPlatform === 'custom' ? aiModel : undefined,
          },
          requireLoginFree,
          requireFree,
        })
      })
      
      if (!res.ok) {
        throw new Error('采集请求失败')
      }
      
      const reader = res.body?.getReader()
      if (!reader) {
        throw new Error('无法读取响应流')
      }
      
      const decoder = new TextDecoder()
      let buffer = ''
      
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))
              
              if (data.message && data.level) {
                setSseLogs(prev => {
                  const newLogs = [...prev, {
                    time: new Date().toLocaleTimeString(),
                    message: data.message,
                    level: data.level
                  }]
                  if (newLogs.length > 200) return newLogs.slice(-200)
                  return newLogs
                })
              } else if (data.progress !== undefined && data.stage) {
                setSseProgress(data.progress)
                setSseStage(data.stage)
              } else if (data.success !== undefined) {
                setSseResult(data)
              }
            } catch (e) {
              console.error('解析事件失败:', e)
            }
          }
        }
      }
      
      loadData()
    } catch (error) {
      console.error('AI 采集失败:', error)
      setSseLogs(prev => [...prev, {
        time: new Date().toLocaleTimeString(),
        message: `采集失败: ${error}`,
        level: 'error'
      }])
    } finally {
      setSearxngCollecting(false)
    }
  }

  // 审核工具
  const handleReviewTool = async (id: string, action: 'approve' | 'reject') => {
    try {
      const res = await fetch('/api/admin/collector/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action })
      })
      
      if (res.ok) {
        loadPendingTools()
      }
    } catch (error) {
      console.error('审核失败:', error)
    }
  }

  // 批量审核操作
  const handleBatchReview = async (action: 'approve' | 'reject') => {
    if (selectedIds.size === 0) return
    
    try {
      const promises = Array.from(selectedIds).map(id =>
        fetch('/api/admin/collector/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, action })
        })
      )
      
      await Promise.all(promises)
      setSelectedIds(new Set())
      loadPendingTools()
    } catch (error) {
      console.error('批量审核失败:', error)
    }
  }

  // 全选/取消全选
  const toggleSelectAll = () => {
    if (selectedIds.size === pendingTools.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(pendingTools.map(t => t.id)))
    }
  }

  // 切换单个选择
  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedIds(newSelected)
  }

  // 获取采集源图标
  const getSourceIcon = (type: string) => {
    switch (type) {
      case 'github':
        return <Github className="w-4 h-4" />
      case 'api':
        return <Database className="w-4 h-4" />
      default:
        return <Globe className="w-4 h-4" />
    }
  }

  // 格式化时间
  const formatTime = (timeStr: string | null) => {
    if (!timeStr) return '-'
    return new Date(timeStr).toLocaleString('zh-CN')
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* 头部 */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.push('/admin/dashboard')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              返回仪表盘
            </Button>
            <h1 className="text-lg font-semibold">采集管理</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => runCollection()}
              disabled={collecting}
            >
              {collecting ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Play className="w-4 h-4 mr-2" />
              )}
              {collecting ? '采集中...' : '全部采集'}
            </Button>
            <Button size="sm" onClick={() => setShowAddSource(true)}>
              <Plus className="w-4 h-4 mr-2" />
              添加采集源
            </Button>
          </div>
        </div>
      </header>

      {/* 采集进度条 */}
      {collecting && (
        <div className="bg-white border-b px-4 py-4">
          <div className="container">
            <div className="space-y-3">
              {/* 进度条 */}
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">{progress.message}</span>
                    <span className="text-gray-500">{progress.percentage}%</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all duration-300 ease-out"
                      style={{ width: `${progress.percentage}%` }}
                    />
                  </div>
                </div>
              </div>
              
              {/* 详细信息 */}
              <div className="flex items-center gap-6 text-sm text-gray-600">
                {progress.sourceName && (
                  <span className="flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    当前源: {progress.sourceName}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  发现: {progress.toolsFound} 个
                </span>
                <span className="flex items-center gap-1">
                  <Database className="w-3 h-3" />
                  新增: {progress.toolsAdded} 个
                </span>
                {progress.estimatedTimeRemaining > 0 && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    预计剩余: {Math.ceil(progress.estimatedTimeRemaining)} 秒
                  </span>
                )}
              </div>
              
              {/* 实时日志 */}
              {progress.logs.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-3 max-h-32 overflow-y-auto">
                  <div className="space-y-1 text-xs font-mono">
                    {progress.logs.slice(-5).map((log, i) => (
                      <div
                        key={i}
                        className={`${
                          log.type === 'success' ? 'text-green-600' :
                          log.type === 'error' ? 'text-red-600' :
                          'text-gray-600'
                        }`}
                      >
                        <span className="text-gray-400">[{log.time}]</span> {log.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 主内容 */}
      <main className="container px-4 py-6">
        <Tabs defaultValue="sources" className="space-y-4">
          <TabsList>
            <TabsTrigger value="sources" className="gap-2">
              <Database className="w-4 h-4" />
              采集源
            </TabsTrigger>
            <TabsTrigger value="pending" className="gap-2">
              <Clock className="w-4 h-4" />
              待审核
              {pendingTools.length > 0 && (
                <Badge variant="destructive" className="ml-1">
                  {pendingTools.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              <Calendar className="w-4 h-4" />
              采集历史
            </TabsTrigger>
            <TabsTrigger value="ai" className="gap-2">
              <Sparkles className="w-4 h-4" />
              AI 采集
            </TabsTrigger>
            <TabsTrigger value="linux" className="gap-2">
              <Terminal className="w-4 h-4" />
              Linux.do
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-2">
              <Settings className="w-4 h-4" />
              自动采集设置
            </TabsTrigger>
          </TabsList>

          {/* 采集源列表 */}
          <TabsContent value="sources">
            <Card>
              <CardHeader>
                <CardTitle>采集源管理</CardTitle>
                <CardDescription>
                  管理工具采集来源，支持导航站、GitHub、API 等多种类型
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-gray-500">加载中...</div>
                ) : sources.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    暂无采集源，点击上方按钮添加
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>名称</TableHead>
                        <TableHead>类型</TableHead>
                        <TableHead>地址</TableHead>
                        <TableHead>状态</TableHead>
                        <TableHead>最后采集</TableHead>
                        <TableHead>采集次数</TableHead>
                        <TableHead className="text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sources.map((source) => (
                        <TableRow key={source.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              {getSourceIcon(source.type)}
                              {source.name}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{source.type}</Badge>
                          </TableCell>
                          <TableCell className="max-w-xs truncate">
                            {source.url}
                          </TableCell>
                          <TableCell>
                            {source.enabled ? (
                              <Badge variant="default" className="bg-green-500">
                                启用
                              </Badge>
                            ) : (
                              <Badge variant="secondary">禁用</Badge>
                            )}
                          </TableCell>
                          <TableCell>{formatTime(source.lastCollectAt)}</TableCell>
                          <TableCell>{source.collectCount}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => runCollection(source.id)}
                                disabled={collecting}
                              >
                                <Play className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingSource(source)}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteSource(source.id)}
                              >
                                <Trash2 className="w-4 h-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 待审核工具 */}
          <TabsContent value="pending">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>待审核工具</CardTitle>
                    <CardDescription>
                      审核采集到的工具，批准后将添加到工具列表
                    </CardDescription>
                  </div>
                  {/* 批量操作按钮 */}
                  {pendingTools.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500">
                        已选择 {selectedIds.size} 个
                      </span>
                      <Button
                        variant="default"
                        size="sm"
                        disabled={selectedIds.size === 0}
                        onClick={() => handleBatchReview('approve')}
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        批量批准
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={selectedIds.size === 0}
                        onClick={() => handleBatchReview('reject')}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        批量拒绝
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-gray-500">加载中...</div>
                ) : pendingTools.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    暂无待审核工具
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <input
                            type="checkbox"
                            checked={selectedIds.size === pendingTools.length}
                            onChange={toggleSelectAll}
                            className="w-4 h-4 rounded border-gray-300"
                          />
                        </TableHead>
                        <TableHead>名称</TableHead>
                        <TableHead>地址</TableHead>
                        <TableHead>来源</TableHead>
                        <TableHead>检测状态</TableHead>
                        <TableHead>免登录/免费</TableHead>
                        <TableHead>采集时间</TableHead>
                        <TableHead className="text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingTools.map((tool) => (
                        <TableRow key={tool.id} className={selectedIds.has(tool.id) ? 'bg-blue-50' : ''}>
                          <TableCell>
                            <input
                              type="checkbox"
                              checked={selectedIds.has(tool.id)}
                              onChange={() => toggleSelect(tool.id)}
                              className="w-4 h-4 rounded border-gray-300"
                            />
                          </TableCell>
                          <TableCell className="font-medium">{tool.name}</TableCell>
                          <TableCell>
                            <a
                              href={tool.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline max-w-xs truncate block"
                            >
                              {tool.url}
                            </a>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{tool.sourceType}</Badge>
                            {tool.sourceKeyword && (
                              <div className="text-xs text-gray-500 mt-1">{tool.sourceKeyword}</div>
                            )}
                          </TableCell>
                          <TableCell>
                            {tool.detectionStatus === 'valid' && (
                              <Badge className="bg-green-100 text-green-700 border-green-200">
                                <Check className="w-3 h-3 mr-1" />有效
                              </Badge>
                            )}
                            {tool.detectionStatus === 'invalid' && (
                              <Badge className="bg-red-100 text-red-700 border-red-200">
                                <Ban className="w-3 h-3 mr-1" />无效
                              </Badge>
                            )}
                            {tool.detectionStatus === 'checking' && (
                              <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">
                                <Activity className="w-3 h-3 mr-1 animate-pulse" />检测中
                              </Badge>
                            )}
                            {(!tool.detectionStatus || tool.detectionStatus === 'pending') && (
                              <Badge variant="secondary">待检测</Badge>
                            )}
                            {tool.detectionReason && (
                              <div className="text-xs text-gray-500 mt-1 max-w-[150px] truncate" title={tool.detectionReason}>
                                {tool.detectionReason}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {tool.isLoginFree === true ? (
                                <Badge className="bg-blue-100 text-blue-700 border-blue-200 text-xs">
                                  <Shield className="w-3 h-3 mr-1" />免登
                                </Badge>
                              ) : tool.isLoginFree === false ? (
                                <Badge className="bg-gray-100 text-gray-500 border-gray-200 text-xs">
                                  需登录
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-xs">未知</Badge>
                              )}
                              {tool.isFree === true ? (
                                <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 text-xs">
                                  免费
                                </Badge>
                              ) : tool.isFree === false ? (
                                <Badge className="bg-orange-100 text-orange-700 border-orange-200 text-xs">
                                  付费
                                </Badge>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell>{formatTime(tool.collectedAt || tool.createdAt)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => handleReviewTool(tool.id, 'approve')}
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                批准
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleReviewTool(tool.id, 'reject')}
                              >
                                <XCircle className="w-4 h-4 mr-1" />
                                拒绝
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 采集历史 */}
          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>采集历史</CardTitle>
                <CardDescription>
                  查看历史采集记录和结果
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-gray-500">加载中...</div>
                ) : history.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    暂无采集历史
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>采集源</TableHead>
                        <TableHead>状态</TableHead>
                        <TableHead>发现工具</TableHead>
                        <TableHead>新增工具</TableHead>
                        <TableHead>开始时间</TableHead>
                        <TableHead>完成时间</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {history.map((record) => (
                        <TableRow key={record.id}>
                          <TableCell>{record.sourceId || '全部'}</TableCell>
                          <TableCell>
                            {record.status === 'completed' ? (
                              <Badge variant="default" className="bg-green-500">
                                完成
                              </Badge>
                            ) : record.status === 'running' ? (
                              <Badge variant="default" className="bg-blue-500">
                                进行中
                              </Badge>
                            ) : (
                              <Badge variant="destructive">
                                失败
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>{record.toolsFound}</TableCell>
                          <TableCell>{record.toolsAdded}</TableCell>
                          <TableCell>{formatTime(record.startedAt)}</TableCell>
                          <TableCell>{formatTime(record.completedAt)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI 采集 */}
          <TabsContent value="ai">
            <div className="space-y-6">
              {/* SearXNG 搜索采集 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Search className="w-5 h-5" />
                    SearXNG 搜索采集
                  </CardTitle>
                  <CardDescription>
                    通过 SearXNG 公共实例搜索采集工具，无需 API Key，自动检测免登录/免费
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* 关键词输入 */}
                  <div className="space-y-2">
                    <Label>搜索关键词（每行一个）</Label>
                    <Textarea
                      value={searxngKeywords}
                      onChange={(e) => setSearxngKeywords(e.target.value)}
                      placeholder="免登录 在线工具&#10;免费 PDF转换&#10;免登录 图片压缩"
                      rows={5}
                    />
                    <p className="text-sm text-gray-500">
                      支持多个关键词，每行一个，将依次搜索并采集
                    </p>
                  </div>
                  
                  {/* 检测选项 */}
                  <div className="space-y-4">
                    <Label className="text-base">检测筛选</Label>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-green-600" />
                        <div>
                          <p className="font-medium">仅收录免登录工具</p>
                          <p className="text-sm text-gray-500">自动过滤需要登录的工具</p>
                        </div>
                      </div>
                      <Switch
                        checked={requireLoginFree}
                        onCheckedChange={setRequireLoginFree}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Ban className="w-4 h-4 text-red-600" />
                        <div>
                          <p className="font-medium">仅收录免费工具</p>
                          <p className="text-sm text-gray-500">自动过滤付费工具</p>
                        </div>
                      </div>
                      <Switch
                        checked={requireFree}
                        onCheckedChange={setRequireFree}
                      />
                    </div>
                  </div>
                  
                  {/* 执行按钮 */}
                  <Button
                    onClick={runSearXNGCollect}
                    disabled={searxngCollecting}
                    className="w-full"
                    variant="default"
                  >
                    {searxngCollecting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        采集中...
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4 mr-2" />
                        开始 SearXNG 采集
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
              
              {/* AI API 采集 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="w-5 h-5" />
                    AI API 采集
                  </CardTitle>
                  <CardDescription>
                    通过 AI API（DeepSeek/OpenAI 等）获取工具推荐，无需浏览器
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* 平台选择 */}
                  <div className="space-y-2">
                    <Label>AI 平台</Label>
                    <Select value={aiPlatform} onValueChange={setAiPlatform}>
                      <SelectTrigger>
                        <SelectValue placeholder="选择 AI 平台" />
                      </SelectTrigger>
                      <SelectContent>
                        {aiPlatforms.map(p => (
                          <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                        ))}
                        <SelectItem value="deepseek">DeepSeek</SelectItem>
                        <SelectItem value="openai">OpenAI</SelectItem>
                        <SelectItem value="siliconflow">硅基流动</SelectItem>
                        <SelectItem value="moonshot">Moonshot</SelectItem>
                        <SelectItem value="custom">自定义（OpenAI兼容）</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* 自定义API URL - 仅在选择自定义时显示 */}
                  {aiPlatform === 'custom' && (
                    <div className="space-y-2">
                      <Label>API 地址 <span className="text-red-500">*</span></Label>
                      <Input
                        type="url"
                        value={aiApiUrl}
                        onChange={(e) => setAiApiUrl(e.target.value)}
                        placeholder="https://api.example.com/v1/chat/completions"
                      />
                      <p className="text-sm text-gray-500">
                        输入OpenAI兼容的API地址，如：https://api.example.com/v1/chat/completions
                      </p>
                    </div>
                  )}
                  
                  {/* 自定义模型 - 仅在选择自定义时显示 */}
                  {aiPlatform === 'custom' && (
                    <div className="space-y-2">
                      <Label>模型名称 <span className="text-red-500">*</span></Label>
                      <Input
                        type="text"
                        value={aiModel}
                        onChange={(e) => setAiModel(e.target.value)}
                        placeholder="gpt-4o-mini / deepseek-chat / qwen-plus"
                      />
                      <p className="text-sm text-gray-500">
                        输入模型名称，如：gpt-4o-mini、deepseek-chat、qwen-plus等
                      </p>
                    </div>
                  )}
                  
                  {/* API Key */}
                  <div className="space-y-2">
                    <Label>API Key {aiPlatform === 'custom' && <span className="text-red-500">*</span>}</Label>
                    <Input
                      type="password"
                      value={aiApiKey}
                      onChange={(e) => setAiApiKey(e.target.value)}
                      placeholder="sk-..."
                    />
                    <p className="text-sm text-gray-500">
                      {aiPlatform === 'custom'
                        ? '输入您的API Key'
                        : '可在环境变量 AI_API_KEY 中配置，或在此临时输入'}
                    </p>
                  </div>
                  
                  {/* 提示词类型 */}
                  <div className="space-y-2">
                    <Label>推荐类型</Label>
                    <Select value={aiPromptType} onValueChange={setAiPromptType}>
                      <SelectTrigger>
                        <SelectValue placeholder="选择推荐类型" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">通用推荐</SelectItem>
                        <SelectItem value="category">分类推荐</SelectItem>
                        <SelectItem value="custom">自定义需求</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* 分类选择 */}
                  {aiPromptType === 'category' && (
                    <div className="space-y-2">
                      <Label>工具分类</Label>
                      <Select value={aiCategory} onValueChange={setAiCategory}>
                        <SelectTrigger>
                          <SelectValue placeholder="选择分类" />
                        </SelectTrigger>
                        <SelectContent>
                          {aiCategories.map(c => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                          <SelectItem value="图片工具">图片工具</SelectItem>
                          <SelectItem value="PDF工具">PDF工具</SelectItem>
                          <SelectItem value="视频音频">视频音频</SelectItem>
                          <SelectItem value="文本处理">文本处理</SelectItem>
                          <SelectItem value="AI工具">AI工具</SelectItem>
                          <SelectItem value="开发工具">开发工具</SelectItem>
                          <SelectItem value="设计工具">设计工具</SelectItem>
                          <SelectItem value="新媒体">新媒体</SelectItem>
                          <SelectItem value="生活查询">生活查询</SelectItem>
                          <SelectItem value="站长工具">站长工具</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  
                  {/* 自定义需求 */}
                  {aiPromptType === 'custom' && (
                    <div className="space-y-2">
                      <Label>需求描述</Label>
                      <Textarea
                        value={aiCustomQuery}
                        onChange={(e) => setAiCustomQuery(e.target.value)}
                        placeholder="例如：需要能在线压缩图片的工具，支持 PNG 和 JPG 格式"
                        rows={3}
                      />
                    </div>
                  )}
                  
                  {/* 执行按钮 */}
                  <Button
                    onClick={runAICollect}
                    disabled={aiCollecting}
                    className="w-full"
                  >
                    {aiCollecting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        AI 采集中...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        开始 AI 采集
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
              
              {/* 实时进度显示 */}
              {(searxngCollecting || sseLogs.length > 0) && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="w-5 h-5" />
                      采集进度
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* 进度条 */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>{sseStage}</span>
                        <span>{sseProgress}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${sseProgress}%` }}
                        />
                      </div>
                    </div>
                    
                    {/* 实时日志 */}
                    <div className="bg-gray-900 rounded-lg p-3 max-h-[300px] overflow-y-auto">
                      <div className="space-y-1 font-mono text-sm">
                        {sseLogs.map((log, i) => (
                          <div key={i} className={`flex gap-2 ${
                            log.level === 'error' ? 'text-red-400' :
                            log.level === 'warn' ? 'text-yellow-400' :
                            'text-green-400'
                          }`}>
                            <span className="text-gray-500">[{log.time}]</span>
                            <span>{log.message}</span>
                          </div>
                        ))}
                        <div ref={logsEndRef} />
                      </div>
                    </div>
                    
                    {/* 结果统计 */}
                    {sseResult && (
                      <div className="bg-green-50 rounded-lg p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Check className="w-5 h-5 text-green-600" />
                          <span className="font-medium text-green-700">采集完成</span>
                        </div>
                        {sseResult.stats && (
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>候选 URL: <span className="font-medium">{sseResult.stats.candidates}</span></div>
                            <div>检测通过: <span className="font-medium">{sseResult.stats.passed}</span></div>
                            <div>新增入库: <span className="font-medium text-green-600">{sseResult.stats.added}</span></div>
                            <div>跳过重复: <span className="font-medium">{sseResult.stats.skipped}</span></div>
                            <div>免登录: <span className="font-medium">{sseResult.stats.loginFree}</span></div>
                            <div>免费: <span className="font-medium">{sseResult.stats.free}</span></div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
              
              {/* 使用说明 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">使用说明</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-gray-600">
                  <div className="flex items-start gap-2">
                    <Search className="w-4 h-4 text-blue-600 mt-0.5" />
                    <p><strong>SearXNG 采集：</strong>无需 API Key，通过公共搜索引擎实例搜索采集，自动检测免登录/免费属性</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <Bot className="w-4 h-4 text-purple-600 mt-0.5" />
                    <p><strong>AI 采集：</strong>通过 AI API 获取工具推荐，适合发现新工具，需配置 API Key</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <Shield className="w-4 h-4 text-green-600 mt-0.5" />
                    <p><strong>自动检测：</strong>采集后自动检测工具是否免登录、是否免费，过滤不符合条件的工具</p>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-lg mt-4">
                    <p className="text-blue-700">
                      💡 推荐：优先使用 SearXNG 采集，无需 API Key，采集量大且免费
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* 自动采集设置 */}
          <TabsContent value="settings">
            <div className="space-y-6">
              {/* 采集选项 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    采集选项
                  </CardTitle>
                  <CardDescription>
                    配置采集来源和关键词
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* 采集来源 */}
                  <div className="space-y-4">
                    <Label className="text-base">采集来源</Label>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">导航站采集</p>
                        <p className="text-sm text-gray-500">
                          从内置导航站和数据库采集源采集工具
                        </p>
                      </div>
                      <Switch
                        checked={useNavigationSites}
                        onCheckedChange={setUseNavigationSites}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">搜索引擎采集</p>
                        <p className="text-sm text-gray-500">
                          通过搜索引擎搜索关键词采集工具
                        </p>
                      </div>
                      <Switch
                        checked={useSearch}
                        onCheckedChange={setUseSearch}
                      />
                    </div>
                  </div>

                  {/* 关键词输入 */}
                  <div className="space-y-2">
                    <Label htmlFor="keywords">搜索关键词</Label>
                    <Textarea
                      id="keywords"
                      value={collectKeywords}
                      onChange={(e) => setCollectKeywords(e.target.value)}
                      placeholder="输入关键词，用逗号或换行分隔&#10;例如：&#10;图片压缩, PDF转换&#10;在线翻译&#10;二维码生成"
                      rows={4}
                    />
                    <p className="text-sm text-gray-500">
                      搜索引擎采集时使用的关键词，每行一个或用逗号分隔
                    </p>
                  </div>

                  {/* 快捷关键词 */}
                  <div className="space-y-2">
                    <Label className="text-sm">快捷关键词（点击添加）</Label>
                    <div className="flex flex-wrap gap-2">
                      {['图片压缩', 'PDF转换', '在线翻译', '二维码', 'JSON格式化', '视频下载', 'AI写作', '抠图'].map(kw => (
                        <Button
                          key={kw}
                          variant="outline"
                          size="sm"
                          onClick={() => setCollectKeywords(prev =>
                            prev ? `${prev}, ${kw}` : kw
                          )}
                        >
                          {kw}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* 执行采集按钮 */}
                  <Button
                    onClick={() => runCollection()}
                    disabled={collecting}
                    className="w-full"
                  >
                    {collecting ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        采集中...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 mr-2" />
                        开始采集
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* 定时任务设置 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="w-5 h-5" />
                    定时自动采集
                  </CardTitle>
                  <CardDescription>
                    配置定时自动采集任务，系统将按设定的时间自动执行采集
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-base">启用自动采集</Label>
                      <p className="text-sm text-gray-500">
                        开启后系统将按设定的时间自动执行采集任务
                      </p>
                    </div>
                    <Switch
                      checked={autoCollectEnabled}
                      onCheckedChange={setAutoCollectEnabled}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cron">Cron 表达式</Label>
                    <Input
                      id="cron"
                      value={cronExpression}
                      onChange={(e) => setCronExpression(e.target.value)}
                      placeholder="0 0 * * *"
                    />
                    <p className="text-sm text-gray-500">
                      默认每天凌晨执行。常用配置：
                    </p>
                    <ul className="text-sm text-gray-500 space-y-1">
                      <li><code className="bg-gray-100 px-1 rounded">0 0 * * *</code> - 每天凌晨</li>
                      <li><code className="bg-gray-100 px-1 rounded">0 */6 * * *</code> - 每6小时</li>
                      <li><code className="bg-gray-100 px-1 rounded">0 0 * * 1</code> - 每周一</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-yellow-800">注意事项</p>
                        <p className="text-sm text-yellow-700 mt-1">
                          自动采集需要配置 Vercel Cron 或外部定时任务服务。
                          本地开发环境不支持自动执行，需要手动触发。
                        </p>
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={() => alert('自动采集设置已保存（需要后端支持）')}
                    variant="outline"
                    className="w-full"
                  >
                    保存定时设置
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Linux.do 采集 */}
          <TabsContent value="linux">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Terminal className="w-5 h-5" />
                    Linux.do 帖子采集
                  </CardTitle>
                  <CardDescription>
                    粘贴帖子内容，自动解析链接并检测可访问性
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="linux-content">帖子内容</Label>
                    <Textarea
                      id="linux-content"
                      value={linuxPostContent}
                      onChange={(e) => setLinuxPostContent(e.target.value)}
                      placeholder={`粘贴 Linux.do 帖子内容，支持以下格式：

1. [工具名称](https://example.com) - 描述
2. **工具名称** - https://example.com
3. 工具名称：https://example.com
4. 1. 工具名称 | https://example.com`}
                      rows={10}
                      className="font-mono text-sm"
                    />
                    <p className="text-sm text-gray-500">
                      系统将自动解析帖子中的链接和名称
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={handleLinuxParse}
                      disabled={linuxParsing || !linuxPostContent.trim()}
                      className="flex-1"
                    >
                      {linuxParsing ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          解析检测中...
                        </>
                      ) : (
                        <>
                          <Search className="w-4 h-4 mr-2" />
                          解析并检测
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setLinuxPostContent('')}
                      disabled={!linuxPostContent.trim()}
                    >
                      清空
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* 解析结果 */}
              {linuxParsedTools.length > 0 && (
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <CheckCircle className="w-5 h-5" />
                        解析结果
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="bg-green-100 text-green-700">
                          可访问: {linuxParsedTools.filter(t => t.accessible).length}
                        </Badge>
                        <Badge variant="secondary" className="bg-red-100 text-red-700">
                          失败: {linuxParsedTools.filter(t => !t.accessible).length}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">
                            <input
                              type="checkbox"
                              checked={linuxSelectedTools.size === linuxParsedTools.filter(t => t.accessible).length}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  const accessibleIds = linuxParsedTools.filter(t => t.accessible).map(t => t.url)
                                  setLinuxSelectedTools(new Set(accessibleIds))
                                } else {
                                  setLinuxSelectedTools(new Set())
                                }
                              }}
                            />
                          </TableHead>
                          <TableHead>工具名称</TableHead>
                          <TableHead>链接</TableHead>
                          <TableHead>响应时间</TableHead>
                          <TableHead>状态</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {linuxParsedTools.map((tool, index) => (
                          <TableRow key={index} className={!tool.accessible ? 'opacity-50' : ''}>
                            <TableCell>
                              {tool.accessible && (
                                <input
                                  type="checkbox"
                                  checked={linuxSelectedTools.has(tool.url)}
                                  onChange={(e) => {
                                    const newSet = new Set(linuxSelectedTools)
                                    if (e.target.checked) {
                                      newSet.add(tool.url)
                                    } else {
                                      newSet.delete(tool.url)
                                    }
                                    setLinuxSelectedTools(newSet)
                                  }}
                                />
                              )}
                            </TableCell>
                            <TableCell className="font-medium">{tool.name}</TableCell>
                            <TableCell>
                              <a
                                href={tool.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline text-sm truncate max-w-xs block"
                              >
                                {tool.url}
                              </a>
                            </TableCell>
                            <TableCell>
                              <span className={`text-sm ${tool.responseTime < 1000 ? 'text-green-600' : tool.responseTime < 3000 ? 'text-yellow-600' : 'text-red-600'}`}>
                                {tool.responseTime}ms
                              </span>
                            </TableCell>
                            <TableCell>
                              {tool.accessible ? (
                                <Badge variant="secondary" className="bg-green-100 text-green-700">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  可访问
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="bg-red-100 text-red-700">
                                  <XCircle className="w-3 h-3 mr-1" />
                                  失败
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>

                    <div className="flex justify-end gap-2 mt-4">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setLinuxParsedTools([])
                          setLinuxSelectedTools(new Set())
                        }}
                      >
                        清除结果
                      </Button>
                      <Button
                        onClick={handleLinuxSubmit}
                        disabled={linuxSelectedTools.size === 0 || linuxSubmitting}
                      >
                        {linuxSubmitting ? (
                          <>
                            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                            提交中...
                          </>
                        ) : (
                          <>
                            <Check className="w-4 h-4 mr-2" />
                            提交审核 ({linuxSelectedTools.size})
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* 使用说明 */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    使用说明
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <p className="font-medium text-blue-800 mb-2">1. 粘贴内容</p>
                      <p className="text-sm text-blue-600">复制 Linux.do 帖子内容粘贴到文本框</p>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg">
                      <p className="font-medium text-green-800 mb-2">2. 检测链接</p>
                      <p className="text-sm text-green-600">系统自动解析链接并检测可访问性</p>
                    </div>
                    <div className="p-4 bg-purple-50 rounded-lg">
                      <p className="font-medium text-purple-800 mb-2">3. 提交审核</p>
                      <p className="text-sm text-purple-600">选择有效工具提交到待审核队列</p>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-800">
                      <strong>注意：</strong>提交后工具将进入待审核队列，审核通过后自动归类到 linux-do 分类。
                      已发布的工具会自动进行状态检测，连续3天检测失败将自动下架。
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* 添加采集源对话框 */}
      <Dialog open={showAddSource} onOpenChange={setShowAddSource}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加采集源</DialogTitle>
            <DialogDescription>
              添加新的工具采集来源
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">名称</Label>
              <Input
                id="name"
                value={newSource.name}
                onChange={(e) => setNewSource({ ...newSource, name: e.target.value })}
                placeholder="例如：GitHub Trending"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="type">类型</Label>
              <Select
                value={newSource.type}
                onValueChange={(value) => setNewSource({ ...newSource, type: value as any })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="navigation">导航站</SelectItem>
                  <SelectItem value="github">GitHub</SelectItem>
                  <SelectItem value="api">API</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="url">地址</Label>
              <Input
                id="url"
                value={newSource.url}
                onChange={(e) => setNewSource({ ...newSource, url: e.target.value })}
                placeholder="https://example.com"
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="enabled">启用</Label>
              <Switch
                id="enabled"
                checked={newSource.enabled}
                onCheckedChange={(checked) => setNewSource({ ...newSource, enabled: checked })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddSource(false)}>
              取消
            </Button>
            <Button onClick={handleAddSource}>
              添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}