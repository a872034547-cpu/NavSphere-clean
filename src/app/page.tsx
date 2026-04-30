'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Search,
  Image as ImageIcon,
  FileText,
  Video,
  FileEdit,
  Bot,
  Code,
  Palette,
  Share2,
  Heart,
  CheckCircle,
  Clock,
  TrendingUp,
  Sparkles,
  ExternalLink,
  Gauge,
  Menu,
  X,
  ChevronRight,
  Zap,
  Star,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  Briefcase,
  GraduationCap,
  Trophy,
  Flame,
  Info,
  FileQuestion,
  Eye,
  Lock
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { categoryService, toolService } from '@/lib/db'
import { useSiteConfig } from '@/components/site-config-provider'
import { SubmitToolFab } from '@/components/submit-tool-fab'
import type { Category } from '@/types/category'
import type { Tool, CheckStatus } from '@/types/tool'
import { DEFAULT_CATEGORIES } from '@/types/category'

// 图标映射
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Image: ImageIcon,
  FileText,
  Video,
  FileEdit,
  Bot,
  Code,
  Palette,
  Share2,
  Heart,
  Search,
  Gauge,
  Briefcase,
  GraduationCap
}

// 状态颜色映射
const statusColors: Record<CheckStatus, { bg: string; text: string; dot: string }> = {
  normal: { bg: 'bg-emerald-50', text: 'text-emerald-600', dot: 'bg-emerald-500' },
  need_login: { bg: 'bg-amber-50', text: 'text-amber-600', dot: 'bg-amber-500' },
  suspected_failed: { bg: 'bg-red-50', text: 'text-red-600', dot: 'bg-red-500' },
  pending: { bg: 'bg-gray-50', text: 'text-gray-500', dot: 'bg-gray-400' }
}

// 状态文本映射
const statusText: Record<CheckStatus, string> = {
  normal: '正常',
  need_login: '需登录',
  suspected_failed: '疑似失效',
  pending: '待检测'
}

// 获取网站图标URL
function getFaviconUrl(url: string): string {
  try {
    const domain = new URL(url).hostname
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`
  } catch {
    return ''
  }
}

// 格式化时间
function formatTime(isoString: string): string {
  if (!isoString) return '未检测'
  const date = new Date(isoString)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(hours / 24)
  
  if (days > 0) return `${days}天前`
  if (hours > 0) return `${hours}小时前`
  return '刚刚'
}

export default function HomePage() {
  const { config } = useSiteConfig()
  const [categories, setCategories] = useState<Category[]>([])
  const [tools, setTools] = useState<Tool[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false) // 侧边栏折叠状态
  
  // 口令验证状态
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [passwordInput, setPasswordInput] = useState('')
  const [passwordError, setPasswordError] = useState(false)
  const [isTransitioning, setIsTransitioning] = useState(false)

  // 加载数据
  useEffect(() => {
    const loadData = async () => {
      try {
        const [loadedCategories, loadedTools] = await Promise.all([
          categoryService.getAll(),
          toolService.getEnabled()
        ])
        
        const cats = loadedCategories.length > 0 
          ? loadedCategories.filter(c => c.enabled).sort((a, b) => a.order - b.order)
          : DEFAULT_CATEGORIES.map(c => ({
              ...c,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }))
        
        setCategories(cats)
        setTools(loadedTools)
      } catch (error) {
        console.error('加载数据失败:', error)
        setCategories(DEFAULT_CATEGORIES.map(c => ({
          ...c,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })))
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  // 获取分类图标组件
  const getCategoryIcon = (iconName: string) => {
    return iconMap[iconName] || Search
  }

  // 按分类分组工具
  const toolsByCategory = categories.map(cat => ({
    category: cat,
    tools: tools.filter(t => t.categoryId === cat.id)
  }))

  // 搜索结果
  const searchResults = searchQuery 
    ? tools.filter(t => 
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : activeCategory === 'all' 
      ? tools 
      : tools.filter(t => t.categoryId === activeCategory)

  // 打开工具链接并增加浏览次数
  const openTool = async (tool: Tool) => {
    // 打开链接
    window.open(tool.url, '_blank', 'noopener,noreferrer')
    
    // 异步增加浏览次数
    try {
      await fetch('/api/tools/view', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toolId: tool.id })
      })
      
      // 更新本地状态
      setTools(prev => prev.map(t =>
        t.id === tool.id
          ? { ...t, viewCount: (t.viewCount || 0) + 1 }
          : t
      ))
    } catch (error) {
      console.error('增加浏览次数失败:', error)
    }
  }

  // 渲染工具卡片
  const renderToolCard = (tool: Tool) => {
    const status = tool.checkStatus || 'pending'
    const statusStyle = statusColors[status]
    const faviconUrl = getFaviconUrl(tool.url)
    
    return (
      <Card
        key={tool.id}
        className="group cursor-pointer bg-white border-gray-200 hover:border-blue-300 hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
        onClick={() => openTool(tool)}
      >
        <CardContent className="p-3">
          <div className="flex items-start gap-2.5">
            {/* 图标 */}
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center flex-shrink-0 border border-gray-200 group-hover:border-blue-300 transition-colors overflow-hidden">
              {faviconUrl ? (
                <img
                  src={faviconUrl}
                  alt={tool.name}
                  className="w-6 h-6 object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.style.display = 'none'
                  }}
                />
              ) : (
                <Gauge className="w-5 h-5 text-gray-400" />
              )}
            </div>
            {/* 信息 */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-medium text-sm truncate group-hover:text-blue-600 transition-colors">
                  {tool.name}
                </h3>
                {/* 状态指示器 */}
                <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot} flex-shrink-0`}></span>
              </div>
              <p className="text-xs text-gray-500 truncate mt-0.5">
                {tool.summary}
              </p>
              {/* 推荐理由标签 */}
              <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                {tool.isNoLogin && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-blue-50 text-blue-600 border-0">
                    免登录
                  </Badge>
                )}
                {tool.isFree && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-green-50 text-green-600 border-0">
                    免费
                  </Badge>
                )}
                {tool.isChinese && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-purple-50 text-purple-600 border-0">
                    中文
                  </Badge>
                )}
                {tool.mobileFriendly && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-amber-50 text-amber-600 border-0">
                    移动端
                  </Badge>
                )}
                {tool.supportsBatch && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-rose-50 text-rose-600 border-0">
                    批量
                  </Badge>
                )}
                {tool.isEditorPick && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-yellow-50 text-yellow-600 border-0">
                    <Star className="w-2.5 h-2.5 mr-0.5" />
                    推荐
                  </Badge>
                )}
                {status === 'suspected_failed' && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-red-50 text-red-600 border-0">
                    疑似失效
                  </Badge>
                )}
              </div>
              {/* 浏览量 */}
              {tool.viewCount > 0 && (
                <div className="flex items-center gap-1 mt-1 text-[10px] text-gray-400">
                  <Eye className="w-3 h-3" />
                  {tool.viewCount} 次访问
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      {/* 左侧边栏 */}
      <aside className={`fixed left-0 top-0 bottom-0 bg-gradient-to-b from-blue-50 via-blue-100/50 to-white border-r border-blue-200/50 z-50 transform transition-all duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} ${sidebarCollapsed ? 'w-16' : 'w-52'}`}>
        <div className="h-16 flex items-center justify-between px-3 border-b border-blue-200/50">
          <Link href="/" className="flex items-center gap-2 overflow-hidden">
            {config.logoUrl ? (
              <img
                src={config.logoUrl}
                alt={config.siteTitle || 'Tool Go'}
                className="h-8 w-auto object-contain flex-shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center flex-shrink-0">
                <Zap className="w-5 h-5 text-white" />
              </div>
            )}
            {!sidebarCollapsed && (
              <span className="font-bold text-gray-800 truncate">{config.siteTitle || 'Tool Go'}</span>
            )}
          </Link>
          <div className="flex items-center gap-1">
            {/* 折叠按钮 - 桌面端 */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:flex h-7 w-7"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            >
              <ChevronRight className={`w-4 h-4 transition-transform ${sidebarCollapsed ? 'rotate-0' : 'rotate-180'}`} />
            </Button>
            {/* 关闭按钮 - 移动端 */}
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
            className={`w-full justify-start gap-3 text-gray-600 hover:text-blue-600 hover:bg-blue-50 ${activeCategory === 'all' ? 'bg-blue-100 text-blue-600' : ''}`}
            onClick={() => {
              setActiveCategory('all')
              setSidebarOpen(false)
            }}
          >
            <Sparkles className="w-4 h-4" />
            <span>全部工具</span>
            <Badge variant="secondary" className="ml-auto bg-blue-100 text-blue-600">
              {tools.length}
            </Badge>
          </Button>

          {/* 分类列表 */}
          {categories.map((category) => {
            const IconComponent = getCategoryIcon(category.icon)
            const count = tools.filter(t => t.categoryId === category.id).length
            
            return (
              <Button
                key={category.id}
                variant="ghost"
                className={`w-full justify-start gap-3 text-gray-600 hover:text-blue-600 hover:bg-blue-50 ${activeCategory === category.id ? 'bg-blue-100 text-blue-600' : ''}`}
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

          {/* 隐藏的L图标入口 - Linux.do专属目录 */}
          <button
            onClick={() => setShowPasswordModal(true)}
            className="absolute bottom-2 left-0 right-0 flex items-center justify-center opacity-20 hover:opacity-70 transition-opacity duration-300 cursor-pointer bg-transparent border-none"
            title=""
          >
            <div className="w-18 h-18 flex items-center justify-center text-blue-300/50 hover:text-blue-400 font-bold text-5xl select-none" style={{ width: '4.5rem', height: '4.5rem' }}>
              L
            </div>
          </button>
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
            
            <div className="flex-1 max-w-2xl relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                type="text"
                placeholder="搜索工具..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-gray-50 border-gray-200 focus:border-blue-300 focus:ring-blue-200"
              />
            </div>

            <div className="hidden md:flex items-center gap-2">
              <Link href="/admin/login">
                <Button variant="ghost" size="sm" className="text-gray-600 hover:text-blue-600">
                  管理入口
                </Button>
              </Link>
            </div>
          </div>
        </header>

        {/* 主内容 */}
        <main className="p-4 md:p-6">
          {activeCategory === 'all' && !searchQuery ? (
            // 首页分类展示
            <div className="space-y-8">
              {/* 热门榜单 + 最新收录 */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* 热门榜单 */}
                <section className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-4 border border-orange-200">
                  <div className="flex items-center gap-2 mb-3">
                    <Flame className="w-5 h-5 text-orange-500" />
                    <h2 className="text-lg font-bold text-orange-700">热门榜单</h2>
                    <Badge variant="secondary" className="bg-orange-100 text-orange-600 font-normal border-0">
                      TOP 10
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {tools
                      .sort((a, b) => b.viewCount - a.viewCount)
                      .slice(0, 10)
                      .map((tool, index) => {
                        const faviconUrl = getFaviconUrl(tool.url)
                        return (
                          <div
                            key={tool.id}
                            className="flex items-center gap-2 p-2 bg-white rounded-lg hover:bg-orange-100 cursor-pointer transition-colors group"
                            onClick={() => openTool(tool)}
                          >
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                              index < 3 ? 'bg-orange-500 text-white' : 'bg-orange-100 text-orange-600'
                            }`}>
                              {index + 1}
                            </span>
                            <div className="w-6 h-6 rounded bg-gray-50 flex items-center justify-center overflow-hidden flex-shrink-0">
                              {faviconUrl ? (
                                <img src={faviconUrl} alt="" className="w-4 h-4 object-contain" />
                              ) : (
                                <Gauge className="w-3 h-3 text-gray-400" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-gray-800 truncate group-hover:text-orange-600">
                                {tool.name}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                    {tools.length === 0 && (
                      <div className="col-span-2 text-center py-4 text-gray-500 text-sm">
                        暂无数据
                      </div>
                    )}
                  </div>
                </section>

                {/* 最新收录 */}
                <section className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-4 border border-blue-200">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-5 h-5 text-blue-500" />
                    <h2 className="text-lg font-bold text-blue-700">最新收录</h2>
                    <Badge variant="secondary" className="bg-blue-100 text-blue-600 font-normal border-0">
                      NEW
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {tools
                      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                      .slice(0, 10)
                      .map((tool, index) => {
                        const faviconUrl = getFaviconUrl(tool.url)
                        return (
                          <div
                            key={tool.id}
                            className="flex items-center gap-2 p-2 bg-white rounded-lg hover:bg-blue-100 cursor-pointer transition-colors group"
                            onClick={() => openTool(tool)}
                          >
                            <span className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                              <Sparkles className="w-3 h-3 text-blue-500" />
                            </span>
                            <div className="w-6 h-6 rounded bg-gray-50 flex items-center justify-center overflow-hidden flex-shrink-0">
                              {faviconUrl ? (
                                <img src={faviconUrl} alt="" className="w-4 h-4 object-contain" />
                              ) : (
                                <Gauge className="w-3 h-3 text-gray-400" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-gray-800 truncate group-hover:text-blue-600">
                                {tool.name}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                    {tools.length === 0 && (
                      <div className="text-center py-8 text-gray-500 text-sm">
                        暂无数据
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* 分类展示 */}
              {toolsByCategory.map(({ category, tools: categoryTools }) => {
                if (categoryTools.length === 0) return null
                
                return (
                  <section key={category.id} id={category.id}>
                    {/* 分类标题 */}
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-lg font-bold flex items-center gap-2 text-gray-800">
                        {category.name}
                        <Badge variant="secondary" className="bg-gradient-to-r from-blue-500 to-cyan-400 text-white font-normal border-0 shadow-lg shadow-blue-500/20">
                          {categoryTools.length}
                        </Badge>
                      </h2>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-gray-500 hover:text-blue-600 hover:bg-blue-50"
                        onClick={() => setActiveCategory(category.id)}
                      >
                        查看更多 <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>

                    {/* 工具网格 */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                      {categoryTools.slice(0, 12).map(renderToolCard)}
                    </div>
                  </section>
                )
              })}
            </div>
          ) : (
            // 单分类或搜索结果视图
            <div>
              {/* 标题 */}
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-800">
                  {searchQuery ? `搜索结果 (${searchResults.length})` : 
                    activeCategory === 'all' ? '全部工具' : 
                    categories.find(c => c.id === activeCategory)?.name}
                </h2>
              </div>

              {/* 工具网格 */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                {searchResults.map(renderToolCard)}
              </div>

              {searchResults.length === 0 && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
                    <Search className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-gray-500">没有找到相关工具</p>
                </div>
              )}
            </div>
          )}
        </main>

        {/* 底部区域 */}
        <footer className="border-t border-gray-200 bg-white py-8 px-4">
          <div className="max-w-4xl mx-auto space-y-6 text-xs text-gray-500">
            {/* 网站说明 */}
            <div className="text-center space-y-2">
              <p className="text-gray-600">
                本站收录的工具均来自互联网公开资源，仅提供信息整理和导航服务。
              </p>
              <p className="text-gray-500">
                感谢所有工具网站开发者做出的贡献，让我们的工作和生活更加便捷。
              </p>
            </div>

            {/* 状态说明 */}
            <div className="flex justify-center">
              <div className="flex flex-wrap gap-4 justify-center">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>正常访问</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  <span>需要登录</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500"></span>
                  <span>疑似失效</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-gray-400"></span>
                  <span>待检测</span>
                </div>
              </div>
            </div>

            {/* 底部链接 */}
            <div className="flex items-center justify-center gap-6">
              <Link href="/about" className="hover:text-blue-600 transition-colors flex items-center gap-1">
                <Info className="w-3 h-3" />
                关于本站
              </Link>
              <Link href="/feedback" className="hover:text-blue-600 transition-colors flex items-center gap-1">
                <FileQuestion className="w-3 h-3" />
                问题反馈
              </Link>
              <Link href="/admin/login" className="hover:text-blue-600 transition-colors">
                管理入口
              </Link>
            </div>

            {/* 版权声明 */}
            <div className="border-t border-gray-100 pt-4 space-y-2 text-center">
              <p className="text-gray-600">
                © {new Date().getFullYear()} {config.siteTitle || 'Tool Go'} · 用 <Heart className="w-3 h-3 text-blue-500 inline" /> 构建
              </p>
              <p className="text-gray-400 text-[10px]">
                本项目基于 <a href="https://github.com/tianyaxiang/NavSphere" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">NavSphere</a> 开发，遵循 <a href="https://opensource.org/licenses/MIT" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">MIT License</a>
              </p>
              <p className="text-gray-400 text-[10px]">
                Copyright © 2026 tianyaxiang. All rights reserved.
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

      {/* 悬浮提交按钮 */}
      <SubmitToolFab />

      {/* 科技化口令验证模态框 */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          {/* 背景遮罩 - 科技感网格 */}
          <div
            className="absolute inset-0 bg-black/90 backdrop-blur-sm"
            onClick={() => {
              setShowPasswordModal(false)
              setPasswordInput('')
              setPasswordError(false)
            }}
          >
            {/* 动态网格背景 */}
            <div className="absolute inset-0 opacity-20" style={{
              backgroundImage: `
                linear-gradient(rgba(0, 255, 255, 0.1) 1px, transparent 1px),
                linear-gradient(90deg, rgba(0, 255, 255, 0.1) 1px, transparent 1px)
              `,
              backgroundSize: '50px 50px',
              animation: 'grid-move 20s linear infinite'
            }} />
          </div>

          {/* 主内容 */}
          <div className={`relative z-10 w-full max-w-md mx-4 transition-all duration-500 ${isTransitioning ? 'scale-150 opacity-0' : 'scale-100 opacity-100'}`}>
            {/* 科技感边框 */}
            <div className="relative p-[2px] rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500">
              <div className="bg-gray-900 rounded-2xl p-8">
                {/* 标题 */}
                <div className="text-center mb-6">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 mb-4">
                    <Lock className="w-8 h-8 text-white" />
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2">访问验证</h2>
                  <p className="text-gray-400 text-sm">请输入访问口令</p>
                </div>

                {/* 输入框 */}
                <div className="relative mb-4">
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value)
                      setPasswordError(false)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (passwordInput === 'linux.do') {
                          setIsTransitioning(true)
                          setTimeout(() => {
                            window.location.href = '/linux'
                          }, 500)
                        } else {
                          setPasswordError(true)
                        }
                      }
                    }}
                    placeholder="输入口令..."
                    className={`w-full px-4 py-3 bg-gray-800 border-2 rounded-lg text-white placeholder-gray-500 focus:outline-none transition-colors ${
                      passwordError ? 'border-red-500 animate-shake' : 'border-gray-700 focus:border-cyan-500'
                    }`}
                    autoFocus
                  />
                  {/* 扫描线效果 */}
                  <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-lg">
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/10 to-transparent animate-scan" />
                  </div>
                </div>

                {/* 错误提示 */}
                {passwordError && (
                  <p className="text-red-400 text-sm text-center mb-4 animate-pulse">
                    口令错误，请重试
                  </p>
                )}

                {/* 按钮 */}
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowPasswordModal(false)
                      setPasswordInput('')
                      setPasswordError(false)
                    }}
                    className="flex-1 px-4 py-3 bg-gray-800 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    取消
                  </button>
                  <button
                    onClick={() => {
                      if (passwordInput === 'linux.do') {
                        setIsTransitioning(true)
                        setTimeout(() => {
                          window.location.href = '/linux'
                        }, 500)
                      } else {
                        setPasswordError(true)
                      }
                    }}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-lg hover:from-cyan-400 hover:to-blue-500 transition-all"
                  >
                    确认
                  </button>
                </div>

                {/* 底部装饰 */}
                <div className="mt-6 flex items-center justify-center gap-2 text-gray-500 text-xs">
                  <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
                  <span>安全验证</span>
                  <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CSS 动画 */}
      <style jsx>{`
        @keyframes grid-move {
          0% { transform: translate(0, 0); }
          100% { transform: translate(50px, 50px); }
        }
        @keyframes scan {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100%); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-scan {
          animation: scan 2s linear infinite;
        }
        .animate-shake {
          animation: shake 0.3s ease-in-out;
        }
      `}</style>
    </div>
  )
}
