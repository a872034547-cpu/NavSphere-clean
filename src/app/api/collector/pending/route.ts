/**
 * 待审核工具 API
 */

import { NextRequest, NextResponse } from 'next/server'
import type { PendingTool } from '@/collector/types'

// 模拟数据库（实际应使用 GitHub JSON 或数据库）
let pendingTools: PendingTool[] = []

// GET: 获取待审核列表
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') || 'pending'
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')

  const filtered = pendingTools.filter(t => 
    status === 'all' || t.status === status
  )

  const total = filtered.length
  const totalPages = Math.ceil(total / limit)
  const offset = (page - 1) * limit
  const items = filtered.slice(offset, offset + limit)

  return NextResponse.json({
    success: true,
    data: {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    }
  })
}

// POST: 添加待审核工具
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    const tool: PendingTool = {
      id: `pending-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title: body.title,
      url: body.url,
      description: body.description,
      icon: body.icon,
      source: body.source || 'manual',
      status: 'pending',
      suggestedCategory: body.suggestedCategory,
      suggestedTags: body.suggestedTags,
      submittedBy: body.submittedBy,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      collectedAt: new Date().toISOString()
    }

    pendingTools.push(tool)

    return NextResponse.json({
      success: true,
      data: tool
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: 'Failed to add pending tool'
    }, { status: 500 })
  }
}

// PATCH: 更新审核状态
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, action, rejectReason } = body

    const toolIndex = pendingTools.findIndex(t => t.id === id)
    if (toolIndex === -1) {
      return NextResponse.json({
        success: false,
        error: 'Tool not found'
      }, { status: 404 })
    }

    const tool = pendingTools[toolIndex]

    if (action === 'approve') {
      tool.status = 'approved'
      tool.reviewedAt = new Date().toISOString()
      tool.updatedAt = new Date().toISOString()
      
      // TODO: 将工具添加到正式列表
      
    } else if (action === 'reject') {
      tool.status = 'rejected'
      tool.rejectReason = rejectReason
      tool.reviewedAt = new Date().toISOString()
      tool.updatedAt = new Date().toISOString()
    }

    return NextResponse.json({
      success: true,
      data: tool
    })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: 'Failed to update tool status'
    }, { status: 500 })
  }
}

// DELETE: 删除待审核工具
export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')

  if (!id) {
    return NextResponse.json({
      success: false,
      error: 'ID is required'
    }, { status: 400 })
  }

  const index = pendingTools.findIndex(t => t.id === id)
  if (index === -1) {
    return NextResponse.json({
      success: false,
      error: 'Tool not found'
    }, { status: 404 })
  }

  pendingTools.splice(index, 1)

  return NextResponse.json({
    success: true,
    message: 'Tool deleted'
  })
}