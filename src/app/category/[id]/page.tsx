'use client'

import { useEffect, useState, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Search,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  Clock,
  Eye,
  ExternalLink,
  Sparkles,
  Image as ImageIcon,
  FileText,
  Video,
  FileEdit,
  Bot,
  Code,
  Palette,
  Share2,
  Heart,
  Zap,
  Globe,
  Smartphone
} from 'lucide-react'
import { categoryService, toolService } from '@/lib/db'
import type { Category } from '@/types/category'
import type { Tool, CheckStatus } from '@/types/tool'

// 排序选项
type SortOption = 'recommend' | 'latest' | 'popular' | 'updated'

// 筛选状态
interface FilterState {
  isNoLogin: boolean
  isFree: boolean
  isChinese: boolean
  mobileFriendly: boolean
}

// 状态图标和颜色
const statusConfig: Record<CheckStatus, { icon: React.ReactNode; color: string; label: string }> = {
  normal: { icon: <CheckCircle className="w-4 h-4" />, color: 'bg-green-500', label: '正常' },
  need_login: { icon: <AlertCircle className="w-4 h-4" />, color: 'bg-yellow-500', label: '需登录' },
  suspected_failed: { icon: <AlertCircle className="w-4 h-4" />, color: 'bg-red-500', label: '疑似失效' },
  pending: { icon: <Clock className="w-4 h-4" />, color: 'bg-gray-500', label: '待检测' }
}

// 分类图标映射
const categoryIcons: Record<string, React.ReactNode> = {
  image: <ImageIcon className="w-6 h-6" />,
  pdf: <FileText className="w-6 h-6" />,
  video: <Video className="w-6 h-6" />,
  text: <FileEdit className="w-6 h-6" />,
  ai: <Bot className="w-6 h-6" />,
  dev: <Code className="w-6 h-6" />,
  design: <Palette className="w-6 h-6" />,
  media: <Share2 className="w-6 h-6" />,
  life: <Heart className="w-6 h-6" />,
  webmaster: <Zap className="w-6 h-6" />
}

export default function CategoryPage() {
  const params = useParams()
  const router = useRouter()
  const categoryId = params.id as string

  const [category, setCategory] = useState<Category | null>(null)
  const [tools, setTools] = useState<Tool[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('recommend')
  const [filters, setFilters] = useState<FilterState>({
    isNoLogin: false,
    isFree: false,
    isChinese: false,
    mobileFriendly: false
  })
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12

  // 加载数据
  useEffect(() => {
    const loadData = async () => {
      try {
        const [foundCategory, categoryTools] = await Promise.all([
          categoryService.getById(categoryId),
          toolService.getByCategory(categoryId)
        ])
        if (foundCategory) {
          setCategory(foundCategory)
        }
        setTools(categoryTools)
      } catch (error) {
        console.error('加载数据失败:', error)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [categoryId])

  // 切换筛选
  const toggleFilter = (key: keyof FilterState) => {
    setFilters(prev => ({ ...prev, [key]: !prev[key] }))
    setCurrentPage(1)
  }

  // 筛选和排序后的工具列表
  const filteredTools = useMemo(() => {
    let result = [...tools]

    // 搜索筛选
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(tool =>
        tool.name.toLowerCase().includes(query) ||
        tool.summary.toLowerCase().includes(query) ||
        tool.tags.some(tag => tag.toLowerCase().includes(query))
      )
    }

    // 属性筛选
    if (filters.isNoLogin) result = result.filter(t => t.isNoLogin)
    if (filters.isFree) result = result.filter(t => t.isFree)
    if (filters.isChinese) result = result.filter(t => t.isChinese)
    if (filters.mobileFriendly) result = result.filter(t => t.mobileFriendly)

    // 排序
    switch (sortBy) {
      case 'recommend':
        result.sort((a, b) => {
          if (a.isEditorPick !== b.isEditorPick) return b.isEditorPick ? 1 : -1
          return b.viewCount - a.viewCount
        })
        break
      case 'latest':
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        break
      case 'popular':
        result.sort((a, b) => b.viewCount - a.viewCount)
        break
      case 'updated':
        result.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        break
    }

    return result
  }, [tools, searchQuery, filters, sortBy])

  // 分页
  const paginatedTools = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage
    return filteredTools.slice(start, start + itemsPerPage)
  }, [filteredTools, currentPage])

  const totalPages = Math.ceil(filteredTools.length / itemsPerPage)

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    )
  }

  if (!category) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">分类不存在</h1>
          <Button onClick={() => router.push('/')}>返回首页</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.push('/')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              返回首页
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                {categoryIcons[category.id] || <Sparkles className="w-6 h-6" />}
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{category.name}</h1>
                <p className="text-sm text-gray-500">{category.description}</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <div className="flex gap-6">
          {/* 左侧筛选栏 */}
          <aside className="w-64 flex-shrink-0 hidden lg:block">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle className="text-base">筛选条件</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* 搜索框 */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="搜索工具..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>

                {/* 筛选按钮 */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">属性筛选</p>
                  <div className="space-y-1">
                    <Button
                      variant={filters.isNoLogin ? 'default' : 'outline'}
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => toggleFilter('isNoLogin')}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      免登录
                      {filters.isNoLogin && <span className="ml-auto">✓</span>}
                    </Button>
                    <Button
                      variant={filters.isFree ? 'default' : 'outline'}
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => toggleFilter('isFree')}
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      免费
                      {filters.isFree && <span className="ml-auto">✓</span>}
                    </Button>
                    <Button
                      variant={filters.isChinese ? 'default' : 'outline'}
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => toggleFilter('isChinese')}
                    >
                      <Globe className="w-4 h-4 mr-2" />
                      中文界面
                      {filters.isChinese && <span className="ml-auto">✓</span>}
                    </Button>
                    <Button
                      variant={filters.mobileFriendly ? 'default' : 'outline'}
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => toggleFilter('mobileFriendly')}
                    >
                      <Smartphone className="w-4 h-4 mr-2" />
                      移动端可用
                      {filters.mobileFriendly && <span className="ml-auto">✓</span>}
                    </Button>
                  </div>
                </div>

                {/* 重置筛选 */}
                {(filters.isNoLogin || filters.isFree || filters.isChinese || filters.mobileFriendly) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() => setFilters({ isNoLogin: false, isFree: false, isChinese: false, mobileFriendly: false })}
                  >
                    重置筛选
                  </Button>
                )}
              </CardContent>
            </Card>
          </aside>

          {/* 右侧内容区 */}
          <main className="flex-1">
            {/* 工具栏 */}
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-gray-600">
                共找到 <span className="font-semibold text-gray-900">{filteredTools.length}</span> 个工具
              </p>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">排序：</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="border rounded-md px-3 py-1.5 text-sm bg-white"
                >
                  <option value="recommend">推荐优先</option>
                  <option value="latest">最新收录</option>
                  <option value="popular">最受欢迎</option>
                  <option value="updated">最近更新</option>
                </select>
              </div>
            </div>

            {/* 移动端搜索和筛选 */}
            <div className="lg:hidden mb-6 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="搜索工具..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={filters.isNoLogin ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => toggleFilter('isNoLogin')}
                >
                  免登录
                </Button>
                <Button
                  variant={filters.isFree ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => toggleFilter('isFree')}
                >
                  免费
                </Button>
                <Button
                  variant={filters.isChinese ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => toggleFilter('isChinese')}
                >
                  中文
                </Button>
                <Button
                  variant={filters.mobileFriendly ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => toggleFilter('mobileFriendly')}
                >
                  移动端
                </Button>
              </div>
            </div>

            {/* 工具网格 */}
            {paginatedTools.length > 0 ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {paginatedTools.map((tool) => (
                    <Link key={tool.id} href={`/tool/${tool.id}`}>
                      <Card className="h-full hover:shadow-lg transition-all duration-300 hover:-translate-y-1 cursor-pointer">
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between">
                            <CardTitle className="text-lg flex items-center gap-2">
                              {tool.name}
                              {tool.isEditorPick && (
                                <Sparkles className="w-4 h-4 text-yellow-500" />
                              )}
                            </CardTitle>
                            <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs text-white ${statusConfig[tool.checkStatus].color}`}>
                              {statusConfig[tool.checkStatus].icon}
                              {statusConfig[tool.checkStatus].label}
                            </div>
                          </div>
                          <CardDescription className="line-clamp-2">
                            {tool.summary}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          {/* 标签 */}
                          <div className="flex flex-wrap gap-1 mb-3">
                            {tool.tags.slice(0, 3).map((tag, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                          
                          {/* 属性图标 */}
                          <div className="flex items-center gap-3 text-gray-500 text-sm">
                            {tool.isNoLogin && (
                              <span className="flex items-center gap-1" title="免登录">
                                <CheckCircle className="w-4 h-4 text-green-500" />
                              </span>
                            )}
                            {tool.isFree && (
                              <span className="flex items-center gap-1" title="免费">
                                <Sparkles className="w-4 h-4 text-blue-500" />
                              </span>
                            )}
                            {tool.isChinese && (
                              <span className="flex items-center gap-1" title="中文界面">
                                <Globe className="w-4 h-4 text-orange-500" />
                              </span>
                            )}
                            {tool.mobileFriendly && (
                              <span className="flex items-center gap-1" title="移动端可用">
                                <Smartphone className="w-4 h-4 text-purple-500" />
                              </span>
                            )}
                            <span className="flex items-center gap-1 ml-auto">
                              <Eye className="w-4 h-4" />
                              {tool.viewCount}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>

                {/* 分页 */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(p => p - 1)}
                    >
                      上一页
                    </Button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum: number
                        if (totalPages <= 5) {
                          pageNum = i + 1
                        } else if (currentPage <= 3) {
                          pageNum = i + 1
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i
                        } else {
                          pageNum = currentPage - 2 + i
                        }
                        return (
                          <Button
                            key={pageNum}
                            variant={currentPage === pageNum ? 'default' : 'outline'}
                            size="sm"
                            className="w-8 h-8 p-0"
                            onClick={() => setCurrentPage(pageNum)}
                          >
                            {pageNum}
                          </Button>
                        )
                      })}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(p => p + 1)}
                    >
                      下一页
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">没有找到相关工具</h3>
                <p className="text-gray-500 mb-4">尝试调整筛选条件或搜索关键词</p>
                <Button variant="outline" onClick={() => {
                  setSearchQuery('')
                  setFilters({ isNoLogin: false, isFree: false, isChinese: false, mobileFriendly: false })
                }}>
                  重置筛选
                </Button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}