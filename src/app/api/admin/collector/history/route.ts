/**
 * 采集历史 API
 */

import { NextRequest, NextResponse } from 'next/server'
import { collectHistoryService } from '@/lib/db'

// 获取采集历史
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    
    const history = await collectHistoryService.getRecent(limit)
    
    return NextResponse.json({ history })
  } catch (error) {
    console.error('获取采集历史失败:', error)
    return NextResponse.json({ history: [] })
  }
}