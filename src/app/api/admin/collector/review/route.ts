/**
 * 工具审核 API
 */

import { NextRequest, NextResponse } from 'next/server'
import { pendingToolService, toolService, categoryService } from '@/lib/db'

// 审核工具
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, action, note } = body
    
    if (!id || !action) {
      return NextResponse.json({ error: '缺少参数' }, { status: 400 })
    }
    
    if (action === 'approve') {
      // 批准工具 - 获取待审核工具详情并添加到工具表
      const pendingTools = await pendingToolService.getAll()
      const pendingTool = pendingTools.find(t => t.id === id)
      
      if (!pendingTool) {
        return NextResponse.json({ error: '待审核工具不存在' }, { status: 404 })
      }
      
      // 获取分类列表，用于匹配分类
      const categories = await categoryService.getAll()
      let categoryId = pendingTool.categoryId
      
      // 如果没有分类，尝试根据名称自动匹配
      if (!categoryId) {
        const text = `${pendingTool.name} ${pendingTool.summary || ''}`.toLowerCase()
        for (const cat of categories) {
          if (text.includes(cat.id.toLowerCase()) || text.includes(cat.name.toLowerCase())) {
            categoryId = cat.id
            break
          }
        }
        // 默认分类
        if (!categoryId && categories.length > 0) {
          categoryId = categories[0].id
        }
      }
      
      // 创建工具 ID
      const toolId = `tool_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`
      
      // 添加到工具表
      const newTool = await toolService.add({
        name: pendingTool.name,
        url: pendingTool.url,
        categoryId: categoryId || 'dev',
        tags: pendingTool.tags || [],
        summary: pendingTool.summary || `${pendingTool.name} - 在线工具`,
        targetAudience: [],
        usageScenario: [],
        isNoLogin: pendingTool.isLoginFree ?? true,  // 使用检测结果或默认免登录
        isFree: pendingTool.isFree ?? true,     // 使用检测结果或默认免费
        isChinese: true,  // 默认中文
        noDownload: true,
        mobileFriendly: false,
        hasExportLimit: false,
        supportsBatch: false,
        detailIntro: '',
        usageSteps: [],
        precautions: [],
        alternativeTools: [],
        checkStatus: 'normal',
        lastCheckTime: new Date().toISOString(),
        isRedirected: false,
        isEditorPick: false,
        enabled: true
      })
      
      if (!newTool) {
        return NextResponse.json({ error: '添加工具失败' }, { status: 500 })
      }
      
      // 更新待审核工具状态
      await pendingToolService.review(id, 'approve', note)
      
      return NextResponse.json({
        success: true,
        message: '工具已批准并添加到工具库',
        toolId: newTool.id
      })
    } else if (action === 'reject') {
      const success = await pendingToolService.review(id, 'reject', note)
      
      if (!success) {
        return NextResponse.json({ error: '审核失败' }, { status: 500 })
      }
      
      return NextResponse.json({ success: true, message: '工具已拒绝' })
    } else {
      return NextResponse.json({ error: '无效操作' }, { status: 400 })
    }
  } catch (error) {
    console.error('审核失败:', error)
    return NextResponse.json({ error: '审核失败' }, { status: 500 })
  }
}