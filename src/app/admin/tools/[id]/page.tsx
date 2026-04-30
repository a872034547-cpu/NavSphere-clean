/**
 * 工具详情/编辑页面
 */

'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Save, Trash2 } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Input } from '@/registry/new-york/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/registry/new-york/ui/card'
import { Label } from '@/registry/new-york/ui/label'
import { Textarea } from '@/registry/new-york/ui/textarea'
import { Switch } from '@/registry/new-york/ui/switch'
import { Badge } from '@/registry/new-york/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/registry/new-york/ui/select'
import { useToast } from '@/registry/new-york/hooks/use-toast'
import { toolService, categoryService } from '@/lib/db'
import type { Tool, CheckStatus } from '@/types/tool'
import type { Category } from '@/types/category'

// 检测状态文字映射
const statusLabels: Record<CheckStatus, string> = {
  normal: '正常',
  need_login: '需登录',
  suspected_failed: '疑似失效',
  pending: '待审核'
}

export default function ToolDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [tool, setTool] = useState<Tool | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // 表单数据
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    backupUrl: '',
    categoryId: '',
    subCategoryName: '',
    tags: '',
    summary: '',
    targetAudience: '',
    usageScenario: '',
    isNoLogin: true,
    isFree: true,
    isChinese: true,
    noDownload: true,
    mobileFriendly: false,
    hasExportLimit: false,
    supportsBatch: false,
    detailIntro: '',
    usageSteps: '',
    precautions: '',
    checkStatus: 'pending' as CheckStatus,
    enabled: true
  })

  // 加载数据
  useEffect(() => {
    const loadData = async () => {
      try {
        const [toolData, categoriesData] = await Promise.all([
          toolService.getById(params.id as string),
          categoryService.getAll()
        ])
        
        if (!toolData) {
          toast({ title: '工具不存在', variant: 'destructive' })
          router.push('/admin/tools')
          return
        }
        
        setTool(toolData)
        setCategories(categoriesData)
        
        // 填充表单
        setFormData({
          name: toolData.name || '',
          url: toolData.url || '',
          backupUrl: toolData.backupUrl || '',
          categoryId: toolData.categoryId || '',
          subCategoryName: toolData.subCategoryName || '',
          tags: toolData.tags?.join(', ') || '',
          summary: toolData.summary || '',
          targetAudience: toolData.targetAudience?.join(', ') || '',
          usageScenario: toolData.usageScenario?.join(', ') || '',
          isNoLogin: toolData.isNoLogin ?? true,
          isFree: toolData.isFree ?? true,
          isChinese: toolData.isChinese ?? true,
          noDownload: toolData.noDownload ?? true,
          mobileFriendly: toolData.mobileFriendly ?? false,
          hasExportLimit: toolData.hasExportLimit ?? false,
          supportsBatch: toolData.supportsBatch ?? false,
          detailIntro: toolData.detailIntro || '',
          usageSteps: toolData.usageSteps?.join('\n') || '',
          precautions: toolData.precautions?.join('\n') || '',
          checkStatus: toolData.checkStatus || 'pending',
          enabled: toolData.enabled ?? true
        })
      } catch (error) {
        console.error('加载数据失败:', error)
        toast({ title: '加载数据失败', variant: 'destructive' })
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [params.id, router, toast])

  // 保存工具
  const handleSave = async () => {
    if (!formData.name || !formData.url || !formData.categoryId) {
      toast({ title: '请填写必要信息', variant: 'destructive' })
      return
    }

    setSaving(true)
    try {
      const updateData = {
        name: formData.name,
        url: formData.url,
        backupUrl: formData.backupUrl || undefined,
        categoryId: formData.categoryId,
        subCategoryName: formData.subCategoryName || undefined,
        tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
        summary: formData.summary,
        targetAudience: formData.targetAudience.split(',').map(t => t.trim()).filter(Boolean),
        usageScenario: formData.usageScenario.split(',').map(t => t.trim()).filter(Boolean),
        isNoLogin: formData.isNoLogin,
        isFree: formData.isFree,
        isChinese: formData.isChinese,
        noDownload: formData.noDownload,
        mobileFriendly: formData.mobileFriendly,
        hasExportLimit: formData.hasExportLimit,
        supportsBatch: formData.supportsBatch,
        detailIntro: formData.detailIntro,
        usageSteps: formData.usageSteps.split('\n').filter(Boolean),
        precautions: formData.precautions.split('\n').filter(Boolean),
        checkStatus: formData.checkStatus,
        enabled: formData.enabled
      }

      const updated = await toolService.update(params.id as string, updateData)
      
      if (updated) {
        setTool(updated)
        toast({ title: '保存成功' })
      } else {
        toast({ title: '保存失败', variant: 'destructive' })
      }
    } catch (error) {
      console.error('保存失败:', error)
      toast({ title: '保存失败', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  // 删除工具
  const handleDelete = async () => {
    if (!confirm('确定要删除此工具吗？此操作不可恢复。')) return
    
    try {
      const success = await toolService.delete(params.id as string)
      if (success) {
        toast({ title: '删除成功' })
        router.push('/admin/tools')
      } else {
        toast({ title: '删除失败', variant: 'destructive' })
      }
    } catch (error) {
      console.error('删除失败:', error)
      toast({ title: '删除失败', variant: 'destructive' })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* 头部 */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.push('/admin/tools')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              返回列表
            </Button>
            <h1 className="text-lg font-semibold">{tool?.name || '工具详情'}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="destructive" size="sm" onClick={handleDelete}>
              <Trash2 className="w-4 h-4 mr-2" />
              删除
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              <Save className="w-4 h-4 mr-2" />
              {saving ? '保存中...' : '保存'}
            </Button>
          </div>
        </div>
      </header>

      {/* 内容 */}
      <main className="container px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 基本信息 */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">工具名称 *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="输入工具名称"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="categoryId">分类 *</Label>
                  <Select
                    value={formData.categoryId}
                    onValueChange={value => setFormData({ ...formData, categoryId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择分类" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="url">网址 *</Label>
                <Input
                  id="url"
                  value={formData.url}
                  onChange={e => setFormData({ ...formData, url: e.target.value })}
                  placeholder="https://example.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="backupUrl">备用网址</Label>
                <Input
                  id="backupUrl"
                  value={formData.backupUrl}
                  onChange={e => setFormData({ ...formData, backupUrl: e.target.value })}
                  placeholder="https://backup.example.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="summary">简介</Label>
                <Textarea
                  id="summary"
                  value={formData.summary}
                  onChange={e => setFormData({ ...formData, summary: e.target.value })}
                  placeholder="工具简介..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">标签（逗号分隔）</Label>
                <Input
                  id="tags"
                  value={formData.tags}
                  onChange={e => setFormData({ ...formData, tags: e.target.value })}
                  placeholder="压缩, 图片, 免费"
                />
              </div>
            </CardContent>
          </Card>

          {/* 属性设置 */}
          <Card>
            <CardHeader>
              <CardTitle>属性设置</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="isNoLogin">免登录</Label>
                <Switch
                  id="isNoLogin"
                  checked={formData.isNoLogin}
                  onCheckedChange={checked => setFormData({ ...formData, isNoLogin: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="isFree">免费</Label>
                <Switch
                  id="isFree"
                  checked={formData.isFree}
                  onCheckedChange={checked => setFormData({ ...formData, isFree: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="isChinese">中文</Label>
                <Switch
                  id="isChinese"
                  checked={formData.isChinese}
                  onCheckedChange={checked => setFormData({ ...formData, isChinese: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="noDownload">无需下载</Label>
                <Switch
                  id="noDownload"
                  checked={formData.noDownload}
                  onCheckedChange={checked => setFormData({ ...formData, noDownload: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="mobileFriendly">移动端友好</Label>
                <Switch
                  id="mobileFriendly"
                  checked={formData.mobileFriendly}
                  onCheckedChange={checked => setFormData({ ...formData, mobileFriendly: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="enabled">启用</Label>
                <Switch
                  id="enabled"
                  checked={formData.enabled}
                  onCheckedChange={checked => setFormData({ ...formData, enabled: checked })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="checkStatus">检测状态</Label>
                <Select
                  value={formData.checkStatus}
                  onValueChange={value => setFormData({ ...formData, checkStatus: value as CheckStatus })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(statusLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* 详细介绍 */}
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>详细介绍</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="detailIntro">详细说明</Label>
                <Textarea
                  id="detailIntro"
                  value={formData.detailIntro}
                  onChange={e => setFormData({ ...formData, detailIntro: e.target.value })}
                  placeholder="工具的详细说明..."
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="usageSteps">使用步骤（每行一步）</Label>
                <Textarea
                  id="usageSteps"
                  value={formData.usageSteps}
                  onChange={e => setFormData({ ...formData, usageSteps: e.target.value })}
                  placeholder="1. 打开网站&#10;2. 上传文件&#10;3. 点击处理"
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="precautions">注意事项（每行一条）</Label>
                <Textarea
                  id="precautions"
                  value={formData.precautions}
                  onChange={e => setFormData({ ...formData, precautions: e.target.value })}
                  placeholder="注意：..."
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}