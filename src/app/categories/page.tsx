'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Search,
  Image,
  FileText,
  Video,
  FileEdit,
  Bot,
  Code,
  Palette,
  Share2,
  Heart,
  Gauge,
  Sparkles
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { categoryService, toolService } from '@/lib/db'
import type { Category } from '@/types/category'
import type { Tool } from '@/types/tool'
import { DEFAULT_CATEGORIES } from '@/types/category'

// 图标映射
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Image,
  FileText,
  Video,
  FileEdit,
  Bot,
  Code,
  Palette,
  Share2,
  Search,
  Heart,
  Gauge
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [toolCounts, setToolCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    const loadData = async () => {
      try {
        const [loadedCategories, loadedTools] = await Promise.all([
          categoryService.getAll(),
          toolService.getEnabled()
        ])
        
        // 如果数据库无数据，使用默认分类
        const cats = loadedCategories.length > 0 
          ? loadedCategories.filter(c => c.enabled).sort((a, b) => a.order - b.order)
          : DEFAULT_CATEGORIES.map(c => ({
              ...c,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }))
        
        setCategories(cats)
        
        // 计算每个分类的工具数量
        const counts: Record<string, number> = {}
        cats.forEach(cat => {
          counts[cat.id] = loadedTools.filter(t => t.categoryId === cat.id).length
        })
        setToolCounts(counts)
      } catch (error) {
        console.error('加载数据失败:', error)
        // 使用默认分类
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

  // 过滤分类
  const filteredCategories = categories.filter(cat =>
    cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cat.description.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // 获取分类图标组件
  const getCategoryIcon = (iconName: string) => {
    return iconMap[iconName] || Search
  }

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

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* 头部 */}
      <section className="bg-gradient-to-r from-primary/10 via-primary/5 to-background py-12">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-bold mb-4 flex items-center justify-center gap-2">
              <Sparkles className="h-8 w-8 text-primary" />
              工具分类
            </h1>
            <p className="text-muted-foreground mb-6">
              共 {categories.length} 个分类，精选各类在线工具
            </p>
            
            {/* 搜索框 */}
            <div className="max-w-md mx-auto">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="搜索分类..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 分类网格 */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredCategories.map((category) => {
              const IconComponent = getCategoryIcon(category.icon)
              const toolCount = toolCounts[category.id] || 0
              
              return (
                <Link key={category.id} href={`/category/${category.id}`}>
                  <Card className="hover:shadow-lg transition-all hover:scale-105 cursor-pointer h-full group">
                    <CardContent className="p-6 text-center">
                      <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                        <IconComponent className="h-7 w-7 text-primary" />
                      </div>
                      <h3 className="font-semibold text-lg mb-2">{category.name}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                        {category.description}
                      </p>
                      <div className="text-xs text-muted-foreground">
                        {toolCount} 个工具
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>

          {filteredCategories.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p>未找到匹配的分类</p>
            </div>
          )}
        </div>
      </section>

      {/* 底部导航 */}
      <section className="py-8 border-t">
        <div className="container mx-auto px-4 text-center">
          <Link href="/">
            <Button variant="outline">
              返回首页
            </Button>
          </Link>
        </div>
      </section>
    </div>
  )
}