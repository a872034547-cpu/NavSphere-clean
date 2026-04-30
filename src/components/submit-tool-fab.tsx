'use client'

import { useState } from 'react'
import { Plus, X, Send, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { DEFAULT_CATEGORIES } from '@/types/category'

interface SubmitToolFabProps {
  className?: string
}

export function SubmitToolFab({ className }: SubmitToolFabProps) {
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const { toast } = useToast()
  
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    category: '',
    description: '',
    email: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name || !formData.url || !formData.category) {
      toast({
        title: '请填写必填信息',
        description: '工具名称、网址和分类为必填项',
        variant: 'destructive'
      })
      return
    }

    // 验证URL格式
    try {
      new URL(formData.url)
    } catch {
      toast({
        title: '网址格式错误',
        description: '请输入有效的网址，如 https://example.com',
        variant: 'destructive'
      })
      return
    }

    setSubmitting(true)
    
    try {
      // 调用API保存提交
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          url: formData.url,
          category: formData.category,
          description: formData.description,
          email: formData.email
        })
      })
      
      const result = await response.json()
      
      if (result.success) {
        toast({
          title: '提交成功',
          description: '感谢您的推荐，我们会尽快审核'
        })
      } else {
        throw new Error(result.message || '提交失败')
      }
      
      setFormData({
        name: '',
        url: '',
        category: '',
        description: '',
        email: ''
      })
      setOpen(false)
    } catch (error) {
      toast({
        title: '提交失败',
        description: '请稍后重试',
        variant: 'destructive'
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      {/* 悬浮按钮 */}
      <Button
        onClick={() => setOpen(true)}
        className={`fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-all z-50 ${className}`}
        size="icon"
      >
        <Plus className="h-6 w-6" />
      </Button>

      {/* 提交对话框 */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="h-5 w-5" />
              推荐好工具
            </DialogTitle>
            <DialogDescription>
              发现好用的在线工具？欢迎推荐给我们
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            {/* 工具名称 */}
            <div className="space-y-2">
              <Label htmlFor="name">工具名称 *</Label>
              <Input
                id="name"
                placeholder="如：TinyPNG"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>

            {/* 工具网址 */}
            <div className="space-y-2">
              <Label htmlFor="url">工具网址 *</Label>
              <div className="flex gap-2">
                <Input
                  id="url"
                  placeholder="https://example.com"
                  value={formData.url}
                  onChange={(e) => setFormData(prev => ({ ...prev, url: e.target.value }))}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    if (formData.url) {
                      window.open(formData.url, '_blank')
                    }
                  }}
                  disabled={!formData.url}
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* 分类选择 */}
            <div className="space-y-2">
              <Label htmlFor="category">所属分类 *</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择分类" />
                </SelectTrigger>
                <SelectContent>
                  {DEFAULT_CATEGORIES.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 简要描述 */}
            <div className="space-y-2">
              <Label htmlFor="description">简要描述</Label>
              <Textarea
                id="description"
                placeholder="这个工具有什么特点？"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
              />
            </div>

            {/* 联系邮箱 */}
            <div className="space-y-2">
              <Label htmlFor="email">联系邮箱（选填）</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              />
            </div>

            {/* 提交按钮 */}
            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setOpen(false)}
              >
                取消
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    提交中...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    提交推荐
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}