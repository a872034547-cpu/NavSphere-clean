'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Menu, X, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useSiteConfig } from './site-config-provider'
import type { Category } from '@/types/category'

interface FloatingSidebarProps {
  categories: Category[]
  activeCategory: string
  onCategoryClick: (categoryId: string) => void
  toolCounts?: Record<string, number>
}

export function FloatingSidebar({ categories, activeCategory, onCategoryClick, toolCounts }: FloatingSidebarProps) {
  const [isExpanded, setIsExpanded] = useState(true)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const { config } = useSiteConfig()

  return (
    <>
      {/* 移动端菜单按钮 */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed left-3 top-3 z-50 lg:hidden bg-[#12121a]/90 backdrop-blur border border-white/10 text-white shadow-lg hover:bg-[#1a1a24]"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
      >
        {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* 移动端遮罩 */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* 侧边栏 - 黑色科技风 */}
      <aside
        className={cn(
          "fixed left-0 top-0 bottom-0 z-40 transition-all duration-300 bg-[#0d0d12]/95 backdrop-blur-xl border-r border-white/5",
          "lg:translate-x-0",
          isExpanded ? "w-64" : "w-16",
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo区域 */}
        {isExpanded && (
          <div className="h-16 flex items-center px-4 border-b border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0066ff] to-[#00a8ff] flex items-center justify-center shadow-lg shadow-[#0066ff]/20 animate-pulse">
                {config.logoUrl ? (
                  <Image src={config.logoUrl} alt="Logo" width={24} height={24} className="rounded" />
                ) : (
                  <Zap className="w-5 h-5 text-white" />
                )}
              </div>
              <div>
                <h1 className="font-bold text-white text-base">{config.siteTitle || 'Tool Go'}</h1>
                <p className="text-xs text-[#6b7b8f]">工具导航</p>
              </div>
            </div>
          </div>
        )}

        {/* 折叠按钮 */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute -right-3 top-4 z-50 h-6 w-6 rounded-full border border-white/10 bg-[#12121a] shadow-lg hidden lg:flex hover:bg-[#1a1a24] text-[#6b7b8f] hover:text-white transition-colors"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? (
            <ChevronLeft className="h-3 w-3" />
          ) : (
            <ChevronRight className="h-3 w-3" />
          )}
        </Button>

        <ScrollArea className="h-full py-4">
          <nav className={cn("space-y-1", isExpanded ? "px-3" : "px-2")}>
            {/* 全部分类 */}
            <button
              onClick={() => {
                onCategoryClick('all')
                setIsMobileOpen(false)
              }}
              className={cn(
                "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200",
                activeCategory === 'all' 
                  ? "bg-gradient-to-r from-[#0066ff] to-[#0052cc] text-white shadow-lg shadow-[#0066ff]/20" 
                  : "text-[#8b9ab8] hover:bg-white/5 hover:text-white"
              )}
            >
              <Zap className={cn("w-4 h-4 flex-shrink-0", !isExpanded && "mx-auto")} />
              {isExpanded && (
                <>
                  <span className="font-medium flex-1 text-left">全部工具</span>
                  {toolCounts && toolCounts['all'] !== undefined && (
                    <Badge className="bg-white/20 text-white text-xs">
                      {toolCounts['all']}
                    </Badge>
                  )}
                </>
              )}
            </button>

            {/* 分类列表 */}
            {categories.map((category, index) => {
              const count = toolCounts?.[category.id] || 0
              return (
                <button
                  key={category.id}
                  onClick={() => {
                    onCategoryClick(category.id)
                    setIsMobileOpen(false)
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200",
                    activeCategory === category.id 
                      ? "bg-gradient-to-r from-[#0066ff] to-[#0052cc] text-white shadow-lg shadow-[#0066ff]/20" 
                      : "text-[#8b9ab8] hover:bg-white/5 hover:text-white"
                  )}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div 
                    className={cn(
                      "w-2 h-2 rounded-full flex-shrink-0",
                      activeCategory === category.id ? "bg-white" : "bg-[#0066ff]"
                    )} 
                  />
                  {isExpanded && (
                    <>
                      <span className="font-medium flex-1 text-left truncate">{category.name}</span>
                      {count > 0 && (
                        <Badge className={cn(
                          "text-xs",
                          activeCategory === category.id 
                            ? "bg-white/20 text-white" 
                            : "bg-white/10 text-[#6b7b8f]"
                        )}>
                          {count}
                        </Badge>
                      )}
                    </>
                  )}
                </button>
              )
            })}
          </nav>
        </ScrollArea>

        {/* 底部装饰 */}
        {isExpanded && (
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/5">
            <div className="flex items-center gap-2 text-xs text-[#6b7b8f]">
              <div className="w-2 h-2 rounded-full bg-[#22c55e] animate-pulse"></div>
              <span>系统运行正常</span>
            </div>
          </div>
        )}
      </aside>
    </>
  )
}
