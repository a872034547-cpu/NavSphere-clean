'use client'

import { useState, useEffect, useCallback } from 'react'
import { Edit, GripVertical, Image, FileText, Video, Music, Code, Palette, Calculator, Globe, Database, Zap, MoreHorizontal, Share2, Search, Gauge, Bot, FileEdit, Lock } from 'lucide-react'
import { categoryService } from '@/lib/db'
import type { Category } from '@/types/category'
import { DEFAULT_CATEGORIES } from '@/types/category'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'

// 图标映射
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Image,
  FileText,
  Video,
  Music,
  Code,
  Palette,
  Calculator,
  Globe,
  Database,
  Zap,
  MoreHorizontal,
  Share2,
  Search,
  Gauge,
  Bot,
  FileEdit,
  Lock,
}

// 可用图标列表
const availableIcons = Object.keys(iconMap)

// 固定的10个一级分类ID
const FIXED_CATEGORY_IDS = DEFAULT_CATEGORIES.map(c => c.id)

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
  const { toast } = useToast()

  // 表单状态
  const [formData, setFormData] = useState({
    name: '',
    icon: 'Image',
    description: '',
    order: 1,
    enabled: true,
  })

  // 加载分类数据
  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await categoryService.getAll()
        
        // 如果数据库为空，使用默认分类初始化
        if (data.length === 0) {
          console.log('数据库无分类，使用默认分类初始化...')
          // 这里不自动初始化，只显示默认分类
          setCategories(DEFAULT_CATEGORIES.map(c => ({
            ...c,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          })))
        } else {
          // 按 order 排序
          const sorted = [...data].sort((a, b) => a.order - b.order)
          setCategories(sorted)
        }
      } catch (error) {
        console.error('加载分类失败:', error)
        // 加载失败时使用默认分类
        setCategories(DEFAULT_CATEGORIES.map(c => ({
          ...c,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })))
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  // 打开编辑对话框
  const handleEdit = (category: Category) => {
    setEditingCategory(category)
    setFormData({
      name: category.name,
      icon: category.icon,
      description: category.description,
      order: category.order,
      enabled: category.enabled,
    })
    setDialogOpen(true)
  }

  // 保存分类
  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast({
        title: '错误',
        description: '请输入分类名称',
        variant: 'destructive',
      })
      return
    }

    try {
      if (editingCategory) {
        // 编辑模式 - 只更新属性，不改变ID
        await categoryService.update(editingCategory.id, {
          name: formData.name,
          icon: formData.icon,
          description: formData.description,
          order: formData.order,
          enabled: formData.enabled,
        })
        toast({
          title: '成功',
          description: '分类已更新',
        })
      }

      setDialogOpen(false)
      // 重新加载数据
      const data = await categoryService.getAll()
      const sorted = [...data].sort((a, b) => a.order - b.order)
      setCategories(sorted)
    } catch (error) {
      console.error('保存分类失败:', error)
      toast({
        title: '错误',
        description: '保存失败，请重试',
        variant: 'destructive',
      })
    }
  }

  // 更新排序号
  const handleOrderChange = async (id: string, newOrder: number) => {
    if (newOrder < 1) return
    try {
      await categoryService.update(id, { order: newOrder })
      // 重新加载数据
      const data = await categoryService.getAll()
      const sorted = [...data].sort((a, b) => a.order - b.order)
      setCategories(sorted)
    } catch (error) {
      console.error('更新排序失败:', error)
    }
  }

  // 拖拽开始
  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  // 拖拽悬停
  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return

    const newCategories = [...categories]
    const [draggedItem] = newCategories.splice(draggedIndex, 1)
    newCategories.splice(index, 0, draggedItem)

    // 更新排序号
    newCategories.forEach((cat, i) => {
      cat.order = i + 1
    })

    setCategories(newCategories)
    setDraggedIndex(index)
  }

  // 拖拽结束
  const handleDragEnd = async () => {
    if (draggedIndex !== null) {
      try {
        // 批量更新排序
        for (const cat of categories) {
          await categoryService.update(cat.id, { order: cat.order })
        }
        toast({
          title: '成功',
          description: '排序已保存',
        })
      } catch (error) {
        console.error('保存排序失败:', error)
        toast({
          title: '错误',
          description: '保存排序失败',
          variant: 'destructive',
        })
      }
    }
    setDraggedIndex(null)
  }

  // 切换启用状态
  const handleToggleEnabled = async (category: Category) => {
    try {
      await categoryService.update(category.id, { enabled: !category.enabled })
      // 重新加载数据
      const data = await categoryService.getAll()
      const sorted = [...data].sort((a, b) => a.order - b.order)
      setCategories(sorted)
      toast({
        title: '成功',
        description: category.enabled ? '分类已禁用' : '分类已启用',
      })
    } catch (error) {
      console.error('切换状态失败:', error)
      toast({
        title: '错误',
        description: '操作失败',
        variant: 'destructive',
      })
    }
  }

  // 渲染图标
  const renderIcon = (iconName: string, className?: string) => {
    const IconComponent = iconMap[iconName] || MoreHorizontal
    return <IconComponent className={className || 'h-5 w-5'} />
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">加载中...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">分类管理</h1>
          <p className="text-muted-foreground mt-1">
            系统固定10个一级分类，支持编辑属性和拖动排序
          </p>
        </div>
        <div className="text-sm text-muted-foreground bg-muted px-3 py-1.5 rounded-md">
          固定 {categories.length} 个分类
        </div>
      </div>

      {/* 分类说明 */}
      <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <p className="text-sm text-blue-800 dark:text-blue-200">
          <strong>说明：</strong>一级分类固定为10个，不可新增或删除。您可以编辑分类的名称、图标、描述和启用状态。
        </p>
      </div>

      {/* 分类列表表格 */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12"></TableHead>
              <TableHead className="w-16">排序</TableHead>
              <TableHead className="w-16">图标</TableHead>
              <TableHead>名称</TableHead>
              <TableHead>描述</TableHead>
              <TableHead className="w-20">状态</TableHead>
              <TableHead className="w-24 text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  暂无分类数据
                </TableCell>
              </TableRow>
            ) : (
              categories.map((category, index) => (
                <TableRow
                  key={category.id}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragEnd={handleDragEnd}
                  className={draggedIndex === index ? 'opacity-50' : ''}
                >
                  <TableCell>
                    <GripVertical className="h-5 w-5 text-muted-foreground cursor-move" />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={category.order}
                      onChange={(e) => handleOrderChange(category.id, parseInt(e.target.value) || 1)}
                      className="w-16 h-8 text-center"
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center">
                      {renderIcon(category.icon)}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{category.name}</TableCell>
                  <TableCell className="text-muted-foreground max-w-xs truncate">
                    {category.description}
                  </TableCell>
                  <TableCell>
                    <button
                      onClick={() => handleToggleEnabled(category)}
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs cursor-pointer transition-colors ${
                        category.enabled
                          ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 hover:bg-green-200'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 hover:bg-gray-200'
                      }`}
                    >
                      {category.enabled ? '启用' : '禁用'}
                    </button>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(category)}
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      编辑
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* 编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑分类</DialogTitle>
            <DialogDescription>
              修改分类的名称、图标、描述等属性
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">分类名称</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="请输入分类名称"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="icon">图标</Label>
              <Select
                value={formData.icon}
                onValueChange={(value) => setFormData(prev => ({ ...prev, icon: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择图标" />
                </SelectTrigger>
                <SelectContent>
                  {availableIcons.map(icon => (
                    <SelectItem key={icon} value={icon}>
                      <div className="flex items-center gap-2">
                        {renderIcon(icon, 'h-4 w-4')}
                        <span>{icon}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">描述</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="请输入分类描述"
                rows={3}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="order">排序号</Label>
              <Input
                id="order"
                type="number"
                min={1}
                max={10}
                value={formData.order}
                onChange={(e) => setFormData(prev => ({ ...prev, order: parseInt(e.target.value) || 1 }))}
              />
              <p className="text-xs text-muted-foreground">数字越小越靠前</p>
            </div>
            
            <div className="flex items-center justify-between">
              <Label htmlFor="enabled">启用状态</Label>
              <Switch
                id="enabled"
                checked={formData.enabled}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, enabled: checked }))}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}