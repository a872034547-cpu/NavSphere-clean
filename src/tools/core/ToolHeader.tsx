/**
 * 工具头部组件
 */

'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowLeft, Bookmark, Share2, Settings } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Badge } from '@/registry/new-york/ui/badge'
import type { ToolMeta } from './types'

export interface ToolHeaderProps {
  meta: ToolMeta
  showBackButton?: boolean
}

export function ToolHeader({ meta, showBackButton = true }: ToolHeaderProps) {
  return (
    <div className="flex items-center justify-between border-b pb-4">
      <div className="flex items-center gap-3">
        {showBackButton && (
          <Link href="/tools">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
        )}
        <div className="flex items-center gap-2">
          <span className="text-2xl">{meta.icon}</span>
          <div>
    <h1 className="text-xl font-bold">{meta.name}</h1>
            <p className="text-sm text-muted-foreground">{meta.description}</p>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="secondary">{meta.category}</Badge>
        <Button variant="ghost" size="icon" title="收藏">
          <Bookmark className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" title="分享">
          <Share2 className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" title="设置">
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

export default ToolHeader