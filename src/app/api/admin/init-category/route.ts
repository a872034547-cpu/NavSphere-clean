/**
 * 初始化分类 API
 * 用于添加缺失的分类到数据库
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// 需要确保存在的分类
const REQUIRED_CATEGORIES = [
  { id: 'office', name: '办公效率', icon: 'Briefcase', description: '文档处理、格式转换、批量操作、PDF工具、表格处理', order: 1, enabled: true },
  { id: 'creative', name: '内容创作', icon: 'Palette', description: '图片编辑、视频处理、设计素材、音频处理、AI创作', order: 2, enabled: true },
  { id: 'learning', name: '学习研究', icon: 'GraduationCap', description: 'AI工具、翻译、笔记整理、学术辅助、知识管理', order: 3, enabled: true },
  { id: 'dev', name: '开发调试', icon: 'Code', description: '编码解码、接口测试、数据分析、正则表达式、开发工具', order: 4, enabled: true },
  { id: 'life', name: '生活服务', icon: 'Heart', description: '查询计算、证件照、二维码、单位换算、日常工具', order: 5, enabled: true },
  { id: 'linux-do', name: 'Linux.do', icon: 'Linux', description: 'Linux.do社区推荐工具（隐藏分类）', order: 99, enabled: true }
]

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const results: Array<{ id: string; action: string; success: boolean }> = []
    
    for (const category of REQUIRED_CATEGORIES) {
      // 检查分类是否存在
      const { data: existing } = await supabase
        .from('categories')
        .select('id')
        .eq('id', category.id)
        .single()
      
      if (existing) {
        results.push({ id: category.id, action: 'exists', success: true })
      } else {
        // 插入新分类
        const { error } = await supabase
          .from('categories')
          .insert({
            id: category.id,
            name: category.name,
            icon: category.icon,
            description: category.description,
            order: category.order,
            enabled: category.enabled
          })
        
        if (error) {
          console.error(`创建分类 ${category.id} 失败:`, error)
          results.push({ id: category.id, action: 'create', success: false })
        } else {
          results.push({ id: category.id, action: 'create', success: true })
        }
      }
    }
    
    const created = results.filter(r => r.action === 'create' && r.success)
    const failed = results.filter(r => !r.success)
    
    return NextResponse.json({
      success: true,
      message: `初始化完成：${created.length} 个分类已创建`,
      results,
      summary: {
        total: REQUIRED_CATEGORIES.length,
        existing: results.filter(r => r.action === 'exists').length,
        created: created.length,
        failed: failed.length
      }
    })
  } catch (error) {
    console.error('初始化分类失败:', error)
    return NextResponse.json({ 
      success: false, 
      error: '初始化分类失败',
      message: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 })
  }
}
