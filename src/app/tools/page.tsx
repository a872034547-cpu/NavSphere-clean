/**
 * 工具箱首页
 */

'use client'

import React from 'react'
import Link from 'next/link'
import { Search, ArrowRight } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/registry/new-york/ui/card'
import { Input } from '@/registry/new-york/ui/input'
import { Badge } from '@/registry/new-york/ui/badge'
import { allTools } from '@/tools/utils'
import { TOOL_CATEGORIES } from '@/tools/core/types'

export default function ToolsPage() {
  const [searchQuery, setSearchQuery] = React.useState('')

  // 过滤工具
  const filteredTools = React.useMemo(() => {
    if (!searchQuery.trim()) return allTools
    const query = searchQuery.toLowerCase()
    return allTools.filter(tool => 
      tool.meta.name.toLowerCase().includes(query) ||
      tool.meta.description.toLowerCase().includes(query) ||
      tool.meta.keywords.some(kw => kw.toLowerCase().includes(query))
    )
  }, [searchQuery])

  // 按分类分组
  const toolsByCategory = React.useMemo(() => {
    const grouped: Record<string, typeof allTools> = {}
    for (const tool of filteredTools) {
      const cat = tool.meta.category
      if (!grouped[cat]) grouped[cat] = []
      grouped[cat].push(tool)
    }
    return grouped
  }, [filteredTools])

  return (
    <div className="min-h-screen bg-background">
      {/* 头部 */}
      <header className="border-b">
        <div className="container px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">工具箱</h1>
              <p className="text-muted-foreground mt-1">
                免登录在线工具，打开即用
              </p>
            </div>
            <Link href="/">
              <Button variant="ghost">返回首页</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* 搜索栏 */}
      <div className="container px-4 py-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索工具..."
            className="pl-10"
          />
        </div>
      </div>

      {/* 工具列表 */}
      <main className="container px-4 pb-12">
        {TOOL_CATEGORIES.map(category => {
          const tools = toolsByCategory[category.id]
          if (!tools || tools.length === 0) return null

          return (
            <section key={category.id} className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-xl font-semibold">{category.name}</h2>
                <Badge variant="secondary">{tools.length}</Badge>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {tools.map(tool => (
                  <Link key={tool.meta.id} href={`/tools/${tool.meta.id}`}>
                    <Card className="h-full transition-colors hover:border-primary hover:bg-muted/50">
                      <CardHeader className="pb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{tool.meta.icon}</span>
                          <CardTitle className="text-lg">{tool.meta.name}</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <CardDescription className="line-clamp-2">
                          {tool.meta.description}
                        </CardDescription>
                        <div className="mt-3 flex flex-wrap gap-1">
                          {tool.meta.keywords.slice(0, 3).map(kw => (
                            <Badge key={kw} variant="outline" className="text-xs">
                              {kw}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )
        })}

        {/* 无结果 */}
        {filteredTools.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">未找到匹配的工具</p>
          </div>
        )}
      </main>
    </div>
  )
}