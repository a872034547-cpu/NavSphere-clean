/**
 * 工具管理页面
 */

'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Plus, Edit, Trash2, Search, Filter, CheckCircle, XCircle, AlertTriangle, Clock } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Input } from '@/registry/new-york/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/registry/new-york/ui/card'
import { Badge } from '@/registry/new-york/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/registry/new-york/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/registry/new-york/ui/dialog'
import { Label } from '@/registry/new-york/ui/label'
import { Textarea } from '@/registry/new-york/ui/textarea'
import { useToast } from '@/registry/new-york/hooks/use-toast'
import { toolService, categoryService } from '@/lib/db'
import type { Tool, CheckStatus } from '@/types/tool'
import type { Category } from '@/types/category'

// 检测状态颜色映射
const statusColors: Record<CheckStatus, string> = {
  normal: 'bg-green-500',
  need_login: 'bg-yellow-500',
  suspected_failed: 'bg-red-500',
  pending: 'bg-gray-500'
}

// 检测状态文字映射
const statusLabels: Record<CheckStatus, string> = {
  normal: '正常',
  need_login: '需登录',
  suspected_failed: '疑似失效',
  pending: '待审核'
}

export default function ToolsAdminPage() {
  const { toast } = useToast()
  const [tools, setTools] = useState<Tool[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingTool, setEditingTool] = useState<Tool | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  // 新工具表单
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
    checkStatus: 'pending' as CheckStatus
  })

  // 加载数据
  useEffect(() => {
    const loadData = async () => {
      try {
        const [toolsData, categoriesData] = await Promise.all([
          toolService.getAll(),
          categoryService.getAll()
        ])
        setTools(toolsData)
        setCategories(categoriesData)
      } catch (error) {
        console.error('加载数据失败:', error)
        toast({ title: '加载数据失败', variant: 'destructive' })
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [toast])

  // 筛选后的工具列表
  const filteredTools = useMemo(() => {
    return tools.filter(tool => {
      // 搜索过滤
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        const nameMatch = tool.name.toLowerCase().includes(query)
        const tagsMatch = tool.tags.some(t => t.toLowerCase().includes(query))
        if (!nameMatch && !tagsMatch) return false
      }
      
      // 分类过滤
      if (filterCategory !== 'all' && tool.categoryId !== filterCategory) return false
      
      // 状态过滤
      if (filterStatus !== 'all' && tool.checkStatus !== filterStatus) return false
      
      return true
    })
  }, [tools, searchQuery, filterCategory, filterStatus])

  // 获取分类名称
  const getCategoryName = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId)
    return category?.name || categoryId
  }

  // 添加工具
  const handleAddTool = async () => {
    if (!formData.name || !formData.url || !formData.categoryId) {
      toast({ title: '请填写必要信息', variant: 'destructive' })
      return
    }

    const now = new Date().toISOString()
    const newToolData = {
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
      alternativeTools: [],
      checkStatus: formData.checkStatus,
      lastCheckTime: now,
      isRedirected: false,
      isEditorPick: false,
      enabled: true
    }

    try {
      const addedTool = await toolService.add(newToolData)
      if (addedTool) {
        setTools([...tools, addedTool])
        setShowAddDialog(false)
        resetForm()
        toast({ title: '工具已添加' })
      } else {
        toast({ title: '添加失败', variant: 'destructive' })
      }
    } catch (error) {
      console.error('添加工具失败:', error)
      toast({ title: '添加失败', variant: 'destructive' })
    }
  }

  // 删除工具
  const handleDeleteTool = async (id: string) => {
    if (!confirm('确定要删除此工具吗？')) return
    try {
      const success = await toolService.delete(id)
      if (success) {
        setTools(tools.filter(t => t.id !== id))
        toast({ title: '工具已删除' })
      } else {
        toast({ title: '删除失败', variant: 'destructive' })
      }
    } catch (error) {
      console.error('删除工具失败:', error)
      toast({ title: '删除失败', variant: 'destructive' })
    }
  }

  // 批量删除
  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) {
      toast({ title: '请选择要删除的工具', variant: 'destructive' })
      return
    }
    if (!confirm(`确定要删除选中的 ${selectedIds.length} 个工具吗？`)) return
    
    try {
      // 逐个删除
      for (const id of selectedIds) {
        await toolService.delete(id)
      }
      setTools(tools.filter(t => !selectedIds.includes(t.id)))
      toast({ title: `已删除 ${selectedIds.length} 个工具` })
      setSelectedIds([])
    } catch (error) {
      console.error('批量删除失败:', error)
      toast({ title: '批量删除失败', variant: 'destructive' })
    }
  }

  // 批量修改状态
  const handleBatchStatusChange = async (status: CheckStatus) => {
    if (selectedIds.length === 0) {
      toast({ title: '请选择要修改的工具', variant: 'destructive' })
      return
    }
    
    const now = new Date().toISOString()
    try {
      // 逐个更新
      for (const id of selectedIds) {
        await toolService.update(id, { checkStatus: status, lastCheckTime: now, updatedAt: now })
      }
      // 更新本地状态
      const updatedTools = tools.map(t => {
        if (selectedIds.includes(t.id)) {
          return { ...t, checkStatus: status, lastCheckTime: now, updatedAt: now }
        }
        return t
      })
      setTools(updatedTools)
      toast({ title: `已修改 ${selectedIds.length} 个工具状态` })
      setSelectedIds([])
    } catch (error) {
      console.error('批量修改状态失败:', error)
      toast({ title: '批量修改失败', variant: 'destructive' })
    }
  }

  // 重置表单
  const resetForm = () => {
    setFormData({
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
      checkStatus: 'pending'
    })
  }

  // 切换选择
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  // 全选/取消全选
  const toggleSelectAll = () => {
    if (selectedIds.length === filteredTools.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(filteredTools.map(t => t.id))
    }
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">工具管理</h1>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          添加工具
        </Button>
      </div>

      {/* 搜索和筛选 */}
      <Card>
        <CardContent className="py-4">
          <div className="flex flex-wrap gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="搜索工具名称或标签..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <select
              className="border rounded-md px-3 py-2"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <option value="all">全部分类</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            <select
              className="border rounded-md px-3 py-2"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">全部状态</option>
              <option value="normal">正常</option>
              <option value="need_login">需登录</option>
              <option value="suspected_failed">疑似失效</option>
              <option value="pending">待审核</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* 批量操作 */}
      {selectedIds.length > 0 && (
        <Card className="bg-muted">
          <CardContent className="py-3">
            <div className="flex items-center gap-4">
              <span className="text-sm">已选择 {selectedIds.length} 个工具</span>
              <Button variant="outline" size="sm" onClick={() => handleBatchStatusChange('normal')}>
                标记正常
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleBatchStatusChange('need_login')}>
                标记需登录
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleBatchStatusChange('suspected_failed')}>
                标记失效
              </Button>
              <Button variant="destructive" size="sm" onClick={handleBatchDelete}>
                批量删除
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 工具列表 */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <input
                  type="checkbox"
                  checked={selectedIds.length === filteredTools.length && filteredTools.length > 0}
                  onChange={toggleSelectAll}
                />
              </TableHead>
              <TableHead>工具名称</TableHead>
              <TableHead>分类</TableHead>
              <TableHead>检测状态</TableHead>
              <TableHead>免登录</TableHead>
              <TableHead>最后检测</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTools.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  暂无工具数据
                </TableCell>
              </TableRow>
            ) : (
              filteredTools.map(tool => (
                <TableRow key={tool.id}>
                  <TableCell>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(tool.id)}
                      onChange={() => toggleSelect(tool.id)}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{tool.name}</TableCell>
                  <TableCell>{getCategoryName(tool.categoryId)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="gap-1">
                      <span className={`w-2 h-2 rounded-full ${statusColors[tool.checkStatus]}`} />
                      {statusLabels[tool.checkStatus]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {tool.isNoLogin ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : (
                      <XCircle className="w-5 h-5 text-gray-300" />
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(tool.lastCheckTime).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon" onClick={() => setEditingTool(tool)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteTool(tool.id)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* 添加工具对话框 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>添加工具</DialogTitle>
            <DialogDescription>填写工具信息，带 * 为必填项</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">工具名称 *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="例如：TinyPNG"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="categoryId">所属分类 *</Label>
                <select
                  id="categoryId"
                  className="w-full border rounded-md px-3 py-2"
                  value={formData.categoryId}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                >
                  <option value="">请选择分类</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="url">官网链接 *</Label>
              <Input
                id="url"
                type="url"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                placeholder="https://example.com"
              />
            </div>
            <div className="space-y-2">
            <Label htmlFor="backupUrl">备用链接</Label>
              <Input
                id="backupUrl"
                type="url"
                value={formData.backupUrl}
                onChange={(e) => setFormData({ ...formData, backupUrl: e.target.value })}
                placeholder="https://backup.example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">标签（逗号分隔）</Label>
              <Input
                id="tags"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="压缩,图片,免费"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="summary">短摘要（30-80字）*</Label>
              <Textarea
                id="summary"
                value={formData.summary}
                onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                placeholder="简要描述工具功能..."
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="targetAudience">适用人群（逗号分隔）</Label>
                <Input
                  id="targetAudience"
                  value={formData.targetAudience}
                  onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                  placeholder="学生,办公,创作者"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="usageScenario">适用场景（逗号分隔）</Label>
                <Input
                  id="usageScenario"
                  value={formData.usageScenario}
                  onChange={(e) => setFormData({ ...formData, usageScenario: e.target.value })}
                  placeholder="批量处理图片"
                />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.isNoLogin}
                  onChange={(e) => setFormData({ ...formData, isNoLogin: e.target.checked })}
                />
                <span className="text-sm">免登录</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.isFree}
                  onChange={(e) => setFormData({ ...formData, isFree: e.target.checked })}
                />
                <span className="text-sm">免费</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.isChinese}
                  onChange={(e) => setFormData({ ...formData, isChinese: e.target.checked })}
                />
                <span className="text-sm">中文界面</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.mobileFriendly}
                  onChange={(e) => setFormData({ ...formData, mobileFriendly: e.target.checked })}
                />
                <span className="text-sm">移动端可用</span>
              </label>
            </div>
            <div className="space-y-2">
              <Label htmlFor="detailIntro">详细介绍</Label>
              <Textarea
                id="detailIntro"
                value={formData.detailIntro}
                onChange={(e) => setFormData({ ...formData, detailIntro: e.target.value })}
                placeholder="详细介绍工具功能..."
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="usageSteps">使用步骤（每行一步）</Label>
              <Textarea
                id="usageSteps"
                value={formData.usageSteps}
                onChange={(e) => setFormData({ ...formData, usageSteps: e.target.value })}
                placeholder="第一步：打开网站&#10;第二步：上传文件"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="precautions">注意事项（每行一条）</Label>
              <Textarea
                id="precautions"
                value={formData.precautions}
                onChange={(e) => setFormData({ ...formData, precautions: e.target.value })}
                placeholder="注意：免费版有数量限制"
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>取消</Button>
            <Button onClick={handleAddTool}>添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 编辑工具对话框 */}
      <Dialog open={!!editingTool} onOpenChange={(open) => !open && setEditingTool(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>编辑工具</DialogTitle>
            <DialogDescription>修改工具信息</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">工具名称 *</Label>
                <Input
                  id="edit-name"
                  value={editingTool?.name || ''}
                  onChange={(e) => editingTool && setEditingTool({ ...editingTool, name: e.target.value })}
                  placeholder="例如：TinyPNG"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-category">所属分类 *</Label>
                <select
                  id="edit-category"
                  className="w-full border rounded-md px-3 py-2"
                  value={editingTool?.categoryId || ''}
                  onChange={(e) => editingTool && setEditingTool({ ...editingTool, categoryId: e.target.value })}
                >
                  <option value="">请选择分类</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-url">官网链接 *</Label>
              <Input
                id="edit-url"
                type="url"
                value={editingTool?.url || ''}
                onChange={(e) => editingTool && setEditingTool({ ...editingTool, url: e.target.value })}
                placeholder="https://example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-summary">简介</Label>
              <Textarea
                id="edit-summary"
                value={editingTool?.summary || ''}
                onChange={(e) => editingTool && setEditingTool({ ...editingTool, summary: e.target.value })}
                placeholder="简要描述工具功能..."
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-tags">标签（逗号分隔）</Label>
              <Input
                id="edit-tags"
                value={editingTool?.tags?.join(', ') || ''}
                onChange={(e) => editingTool && setEditingTool({ ...editingTool, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) })}
                placeholder="压缩,图片,免费"
              />
            </div>
            <div className="grid grid-cols-4 gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingTool?.isNoLogin || false}
                  onChange={(e) => editingTool && setEditingTool({ ...editingTool, isNoLogin: e.target.checked })}
                />
                <span className="text-sm">免登录</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingTool?.isFree || false}
                  onChange={(e) => editingTool && setEditingTool({ ...editingTool, isFree: e.target.checked })}
                />
                <span className="text-sm">免费</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingTool?.isChinese || false}
                  onChange={(e) => editingTool && setEditingTool({ ...editingTool, isChinese: e.target.checked })}
                />
                <span className="text-sm">中文界面</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingTool?.enabled ?? true}
                  onChange={(e) => editingTool && setEditingTool({ ...editingTool, enabled: e.target.checked })}
                />
                <span className="text-sm">启用</span>
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingTool(null)}>取消</Button>
            <Button onClick={async () => {
              if (!editingTool) return
              try {
                const updated = await toolService.update(editingTool.id, {
                  name: editingTool.name,
                  url: editingTool.url,
                  categoryId: editingTool.categoryId,
                  tags: editingTool.tags || [],
                  summary: editingTool.summary || '',
                  isNoLogin: editingTool.isNoLogin,
                  isFree: editingTool.isFree,
                  isChinese: editingTool.isChinese,
                  enabled: editingTool.enabled
                })
                if (updated) {
                  setTools(tools.map(t => t.id === editingTool.id ? updated : t))
                  setEditingTool(null)
                  toast({ title: '保存成功' })
                } else {
                  toast({ title: '保存失败', variant: 'destructive' })
                }
              } catch (error) {
                console.error('保存失败:', error)
                toast({ title: '保存失败', variant: 'destructive' })
              }
            }}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}