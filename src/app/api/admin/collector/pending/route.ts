/**
 * 待审核工具 API
 */

import { NextRequest, NextResponse } from 'next/server'
import { pendingToolService } from '@/lib/db'

// 获取待审核工具
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'pending'
    
    let tools
    if (status === 'all') {
      tools = await pendingToolService.getAll()
    } else {
      tools = await pendingToolService.getPending()
    }
    
    return NextResponse.json({ tools })
  } catch (error) {
    console.error('获取待审核工具失败:', error)
    return NextResponse.json({ tools: [] })
  }
}