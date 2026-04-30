/**
 * 工具通用布局组件
 */

'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowLeft, ExternalLink, Bookmark, Share2 } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Badge } from '@/registry/new-york/ui/badge'
import { Separator } from '@/registry/new-york/ui/separator'
import { ScrollArea } from '@/registry/new-york/ui/scroll-area'
import type { ToolMeta, ToolCategory } from './types'
import { TOOL_CATEGORIES } from './types'

export interface ToolLayoutProps {
  meta: ToolMeta
  children: React.ReactNode
  showRelated?: boolean
}

export function ToolLayout({ meta, children, showRelated = true }: ToolLayoutProps) {
  const category = TOOL_CATEGORIES.find(c => c.id === meta.category)

  return (
    <div className="min-h-screen bg-background">
      {/* 头部导航 */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center gap-4 px-4">
          <Link href="/tools">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              工具箱
            </Button>
          </Link>
          <Separator orientation="vertical" className="h-6" />
          <div className="flex items-center gap-2">
            <span className="text-lg">{meta.icon}</span>
            <h1 className="text-lg font-semibold">{meta.name}</h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="icon" title="收藏">
              <Bookmark className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" title="分享">
              <Share2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* 主内容区 */}
      <main className="container px-4 py-6">
        {/* 工具描述 */}
        <div className="mb-6">
          <p className="text-muted-foreground">{meta.description}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant="secondary">{category?.name}</Badge>
            {meta.keywords.slice(0, 5).map(kw => (
              <Badge key={kw} variant="outline" className="text-xs">
                {kw}
              </Badge>
            ))}
          </div>
        </div>

        {/* 工具主体 */}
        <div className="grid gap-6 lg:grid-cols-[1fr,300px]">
          {/* 工具区域 */}
          <div className="space-y-4">
            {children}
          </div>

          {/* 侧边栏 */}
          <aside className="space-y-4">
            {/* 功能说明 */}
            {meta.features && meta.features.length > 0 && (
              <div className="rounded-lg border bg-card p-4">
                <h3 className="mb-3 font-semibold">功能说明</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {meta.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-primary">•</span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 相关工具 */}
            {showRelated && meta.relatedTools && meta.relatedTools.length > 0 && (
              <div className="rounded-lg border bg-card p-4">
                <h3 className="mb-3 font-semibold">相关工具</h3>
                <div className="space-y-2">
                  {meta.relatedTools.map(toolId => (
                    <Link
                      key={toolId}
                      href={`/tools/${toolId}`}
                      className="flex items-center gap-2 rounded-md p-2 text-sm hover:bg-accent"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>{toolId}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  )
}

export default ToolLayout