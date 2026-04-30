/**
 * 工具提交 API
 * 用于保存用户提交的工具推荐
 */

import { NextResponse } from 'next/server'
import { pendingToolService } from '@/lib/db'

// 获取提交列表
export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const status = url.searchParams.get('status') || 'pending'
    
    const tools = status === 'pending' 
      ? await pendingToolService.getPending()
      : await pendingToolService.getAll()
    
    return NextResponse.json({
      success: true,
      submissions: tools.map(tool => ({
        id: tool.id,
        number: parseInt(tool.id.replace('pt-', ''), 10) || 0,
        title: `工具推荐: ${tool.name}`,
        status: tool.status,
        createdAt: tool.createdAt,
        submissionData: {
          name: tool.name,
          url: tool.url,
          categoryId: tool.categoryId,
          description: tool.summary || '',
          submitterNote: '',
          submitterEmail: ''
        }
      }))
    })
  } catch (error) {
    console.error('获取提交列表失败:', error)
    return NextResponse.json(
      { success: false, message: '获取失败' },
      { status: 500 }
    )
  }
}

// 提交新工具
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, url, category, description, email } = body
    
    // 验证必填字段
    if (!name || !url) {
      return NextResponse.json(
        { success: false, message: '缺少必填字段：工具名称和网址' },
        { status: 400 }
      )
    }
    
    // 验证URL格式
    try {
      new URL(url)
    } catch {
      return NextResponse.json(
        { success: false, message: 'URL格式错误，请输入有效的网址' },
        { status: 400 }
      )
    }
    
    // 保存到待审核表
    const pendingTool = await pendingToolService.add({
      name,
      url,
      categoryId: category || null,
      tags: [],
      summary: description || '',
      sourceId: null,
      sourceType: 'user_submission',
      rawData: {
        submitterEmail: email || '',
        submitterNote: description || '',
        submittedAt: new Date().toISOString()
      },
      detectionStatus: 'pending',
      detectionReason: null,
      isLoginFree: null,
      isFree: null,
      sourceKeyword: null,
      collectedAt: new Date().toISOString()
    })
    
    if (pendingTool) {
      return NextResponse.json({
        success: true,
        message: '提交成功，我们会尽快审核',
        id: pendingTool.id
      })
    } else {
      return NextResponse.json(
        { success: false, message: '保存失败，请稍后重试' },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('提交工具失败:', error)
    return NextResponse.json(
      { success: false, message: '提交失败，请稍后重试: ' + (error as Error).message },
      { status: 500 }
    )
  }
}
