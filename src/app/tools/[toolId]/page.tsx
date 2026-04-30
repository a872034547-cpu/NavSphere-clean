/**
 * 工具详情页
 */

'use client'

import React from 'react'
import { useParams, notFound } from 'next/navigation'
import { allTools } from '@/tools/utils'

export default function ToolDetailPage() {
  const params = useParams()
  const toolId = params.toolId as string

  // 查找工具
  const tool = allTools.find(t => t.meta.id === toolId)

  if (!tool) {
    notFound()
  }

  // 动态渲染工具组件
  const ToolComponent = tool.component

  return <ToolComponent meta={tool.meta} />
}