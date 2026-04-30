'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  ArrowLeft,
  ExternalLink,
  Star,
  Eye,
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  Image as ImageIcon,
  FileText,
  Code,
  Video,
  Music,
  Palette,
  Calculator,
  Globe,
  Lock,
  Zap,
  FolderOpen,
  Search,
  Menu,
  ChevronRight,
  X,
  Heart,
  Info,
  FileQuestion,
  Monitor,
  Terminal,
  Server
} from 'lucide-react'
import { toolService } from '@/lib/db'
import type { Tool } from '@/types/tool'

// Linux.do 专属分类 - 只有一个分类
const LINUX_CATEGORIES = [
  { id: 'linux-do', name: 'Linux.do 收录', icon: 'terminal' },
]

// 分类图标映射
const getCategoryIcon = (iconName?: string) => {
  const icons: Record<string, typeof Sparkles> = {
    'sparkles': Sparkles,
    'image': ImageIcon,
    'file-text': FileText,
    'code': Code,
    'video': Video,
    'music': Music,
    'palette': Palette,
    'calculator': Calculator,
    'globe': Globe,
    'lock': Lock,
    'zap': Zap,
    'folder-open': FolderOpen,
    'terminal': Terminal,
    'server': Server,
    'monitor': Monitor,
  }
  return icons[iconName || 'sparkles'] || Sparkles
}

// 获取 favicon URL
function getFaviconUrl(url: string): string {
  try {
    const domain = new URL(url).hostname
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`
  } catch {
    return '/favicon.webp'
  }
}

// 格式化时间
function formatTime(isoString: string): string {
  const date = new Date(isoString)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  
  if (days === 0) return '今天'
  if (days === 1) return '昨天'
  if (days < 7) return `${days}天前`
  if (days < 30) return `${Math.floor(days / 7)}周前`
  return date.toLocaleDateString('zh-CN')
}

export default function LinuxPage() {
  const [tools, setTools] = useState<Tool[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    const loadTools = async () => {
      try {
        // 从数据库获取 Linux.do 分类工具
        const allTools = await toolService.getAll()
        // 只筛选 linux-do 分类的工具
        const linuxTools = allTools.filter(t => t.categoryId === 'linux-do')
        setTools(linuxTools)
      } catch (error) {
        console.error('加载数据失败:', error)
      } finally {
        setLoading(false)
      }
    }
    loadTools()
  }, [])

  // 按分类分组工具
  const toolsByCategory = LINUX_CATEGORIES.map(cat => ({
    category: cat,
    tools: tools.filter(t => t.categoryId === cat.id)
  }))

  // 筛选后的工具
  const filteredTools = useMemo(() => {
    let result = tools
    
    if (activeCategory !== 'all') {
      result = result.filter(t => t.categoryId === activeCategory)
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(t => 
        t.name.toLowerCase().includes(query) ||
        t.summary.toLowerCase().includes(query) ||
        t.tags?.some(tag => tag.toLowerCase().includes(query))
      )
    }
    
    return result
  }, [tools, activeCategory, searchQuery])

  // 渲染工具卡片
  const renderToolCard = (tool: Tool) => {
    return (
      <Card
        key={tool.id}
        className="group cursor-pointer hover:shadow-lg transition-all duration-300 border-gray-200/50 hover:border-blue-300/50 bg-white/80 backdrop-blur-sm"
      >
        <CardContent className="p-3">
          <div className="flex items-start gap-3">
            {/* 图标 */}
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center flex-shrink-0 overflow-hidden border border-gray-100">
              <img
                src={getFaviconUrl(tool.url)}
                alt={tool.name}
                className="w-6 h-6 object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/favicon.webp'
                }}
              />
            </div>
            
            {/* 内容 */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-medium text-gray-800 truncate text-sm">
                  {tool.name}
                </h3>
                {tool.isEditorPick && (
                  <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                )}
              </div>
              <p className="text-xs text-gray-500 line-clamp-2 mb-2">
                {tool.summary}
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {tool.isNoLogin && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-green-50 text-green-600 border-0">
                    免登录
                  </Badge>
                )}
                {tool.isFree && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-blue-50 text-blue-600 border-0">
                    免费
                  </Badge>
                )}
                {tool.mobileFriendly && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-purple-50 text-purple-600 border-0">
                    移动端
                  </Badge>
                )}
              </div>
            </div>
            
            {/* 访问按钮 */}
            <Link
              href={tool.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                <ExternalLink className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      {/* 左侧边栏 */}
      <aside className={`fixed left-0 top-0 bottom-0 bg-gradient-to-b from-emerald-50 via-teal-100/50 to-white border-r border-emerald-200/50 z-50 transform transition-all duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} ${sidebarCollapsed ? 'w-16' : 'w-52'}`}>
        <div className="h-16 flex items-center justify-between px-3 border-b border-emerald-200/50">
          <Link href="/" className="flex items-center gap-2 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-sm">L</span>
            </div>
            {!sidebarCollapsed && (
              <span className="font-bold text-gray-800 truncate">Linux.do</span>
            )}
          </Link>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:flex h-7 w-7"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            >
              <ChevronRight className={`w-4 h-4 transition-transform ${sidebarCollapsed ? 'rotate-0' : 'rotate-180'}`} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden h-7 w-7"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <nav className={`relative space-y-1 overflow-y-auto h-[calc(100vh-4rem)] ${sidebarCollapsed ? 'p-2' : 'p-3'}`}>
          {/* 全部分类 */}
          <Button
            variant="ghost"
            className={`w-full justify-start gap-3 text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 ${activeCategory === 'all' ? 'bg-emerald-100 text-emerald-600' : ''}`}
            onClick={() => {
              setActiveCategory('all')
              setSidebarOpen(false)
            }}
          >
            <Sparkles className="w-4 h-4" />
            <span>全部资源</span>
            <Badge variant="secondary" className="ml-auto bg-emerald-100 text-emerald-600">
              {tools.length}
            </Badge>
          </Button>

          {/* 分类列表 */}
          {LINUX_CATEGORIES.map((category) => {
            const IconComponent = getCategoryIcon(category.icon)
            const count = tools.filter(t => t.categoryId === category.id).length
            
            return (
              <Button
                key={category.id}
                variant="ghost"
                className={`w-full justify-start gap-3 text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 ${activeCategory === category.id ? 'bg-emerald-100 text-emerald-600' : ''}`}
                onClick={() => {
                  setActiveCategory(category.id)
                  setSidebarOpen(false)
                }}
              >
                <IconComponent className="w-4 h-4" />
                <span>{category.name}</span>
                {count > 0 && (
                  <Badge variant="secondary" className="ml-auto bg-gray-100 text-gray-500">
                    {count}
                  </Badge>
                )}
              </Button>
            )
          })}
        </nav>
      </aside>

      {/* 主内容区 */}
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-52'}`}>
        {/* 顶部导航 */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-gray-200">
          <div className="flex items-center gap-4 px-4 py-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </Button>
            
            {/* 搜索框 */}
            <div className="flex-1 max-w-2xl relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                type="text"
                placeholder="搜索 Linux.do 资源..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-gray-50 border-gray-200"
              />
            </div>

            {/* 返回首页 */}
            <Link href="/">
              <Button variant="ghost" size="sm" className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden md:inline">返回首页</span>
              </Button>
            </Link>
          </div>
        </header>

        {/* 主内容 */}
        <main className="p-4 md:p-6">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
            </div>
          ) : tools.length === 0 ? (
            <Card className="bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200">
              <CardContent className="py-12 text-center">
                <FolderOpen className="w-16 h-16 mx-auto mb-4 text-emerald-300" />
                <h3 className="text-lg font-medium text-gray-700 mb-2">暂无收录资源</h3>
                <p className="text-sm text-gray-500">
                  Linux.do 专属目录正在建设中，敬请期待...
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* 按分类展示 */}
              {activeCategory === 'all' && !searchQuery ? (
                toolsByCategory.map(({ category, tools: categoryTools }) => {
                  if (categoryTools.length === 0) return null
                  
                  return (
                    <section key={category.id} id={category.id}>
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                          {category.name}
                          <Badge variant="secondary" className="bg-emerald-100 text-emerald-600">
                            {categoryTools.length}
                          </Badge>
                        </h2>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-emerald-600 hover:text-emerald-700"
                          onClick={() => setActiveCategory(category.id)}
                        >
                          查看全部
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {categoryTools.slice(0, 8).map(renderToolCard)}
                      </div>
                    </section>
                  )
                })
              ) : (
                <section>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-gray-800">
                      {activeCategory === 'all' ? '全部资源' : LINUX_CATEGORIES.find(c => c.id === activeCategory)?.name}
                      <Badge variant="secondary" className="ml-2 bg-emerald-100 text-emerald-600">
                        {filteredTools.length}
                      </Badge>
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {filteredTools.map(renderToolCard)}
                  </div>
                </section>
              )}
            </div>
          )}
        </main>

        {/* 底部 */}
        <footer className="border-t border-gray-200 bg-white py-8 px-4">
          <div className="max-w-4xl mx-auto space-y-6 text-xs text-gray-500">
            <div className="text-center space-y-2">
              <p className="text-gray-600">
                本目录收录来自 Linux.do 社区的优质资源
              </p>
              <p className="text-gray-500">
                感谢所有贡献者的付出，让我们的工作和生活更加便捷
              </p>
            </div>

            <div className="flex justify-center">
              <div className="flex flex-wrap gap-4 justify-center">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>Linux.do 专属</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  <span>精选资源</span>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 space-y-2 text-center">
              <p className="text-gray-600">
                © {new Date().getFullYear()} Linux.do 专属目录 · 用 <Heart className="w-3 h-3 text-emerald-500 inline" /> 构建
              </p>
              <p className="text-gray-400 text-[10px]">
                本页面独立于主站，不公开收录
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* 移动端遮罩 */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}
