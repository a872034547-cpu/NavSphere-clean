/**
 * 工具浏览次数 API
 * 用于记录用户点击工具的次数
 */

import { NextRequest, NextResponse } from 'next/server'
import { toolService } from '@/lib/db'

// 增加工具浏览次数
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { toolId } = body
    
    if (!toolId) {
      return NextResponse.json({ error: '缺少工具ID' }, { status: 400 })
    }
    
    await toolService.incrementViewCount(toolId)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('增加浏览次数失败:', error)
    return NextResponse.json({ error: '操作失败' }, { status: 500 })
  }
}
