'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Send, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'

// 反馈类型选项
const FEEDBACK_TYPES = [
  { value: 'bug', label: 'Bug 反馈' },
  { value: 'feature', label: '功能建议' },
  { value: 'content', label: '内容纠错' },
  { value: 'other', label: '其他问题' }
]

export default function FeedbackPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [formData, setFormData] = useState({
    type: '',
    title: '',
    email: '',
    content: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.type || !formData.title || !formData.content) {
      toast({
        title: '请填写完整信息',
        description: '反馈类型、标题和内容为必填项',
        variant: 'destructive'
      })
      return
    }

    setSubmitting(true)
    
    try {
      // 这里可以调用API保存反馈
      // 目前简单模拟提交成功
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      setSubmitted(true)
      toast({
        title: '提交成功',
        description: '感谢您的反馈，我们会尽快处理'
      })
      
      // 3秒后返回首页
      setTimeout(() => {
        router.push('/')
      }, 3000)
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

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">提交成功</h2>
            <p className="text-muted-foreground mb-4">
              感谢您的反馈，我们会尽快处理
            </p>
            <p className="text-sm text-muted-foreground">
              即将返回首页...
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* 返回按钮 */}
        <Link href="/" className="inline-flex items-center text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-4 w-4 mr-2" />
          返回首页
        </Link>

        <Card>
          <CardHeader>
            <CardTitle>问题反馈</CardTitle>
            <CardDescription>
              如果您在使用过程中遇到问题或有建议，请填写以下表单
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* 反馈类型 */}
              <div className="space-y-2">
                <Label htmlFor="type">反馈类型 *</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, type: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="请选择反馈类型" />
                  </SelectTrigger>
                  <SelectContent>
                    {FEEDBACK_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 标题 */}
              <div className="space-y-2">
                <Label htmlFor="title">标题 *</Label>
                <Input
                  id="title"
                  placeholder="请简要描述您的问题或建议"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  maxLength={100}
                />
              </div>

              {/* 邮箱 */}
              <div className="space-y-2">
                <Label htmlFor="email">联系邮箱（选填）</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="如需回复，请留下您的邮箱"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>

              {/* 详细内容 */}
              <div className="space-y-2">
                <Label htmlFor="content">详细内容 *</Label>
                <Textarea
                  id="content"
                  placeholder="请详细描述您遇到的问题或建议，包括：
- 问题发生的页面或操作步骤
- 期望的结果和实际结果
- 截图或错误信息（如有）"
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  rows={6}
                  maxLength={1000}
                />
                <p className="text-xs text-muted-foreground text-right">
                  {formData.content.length}/1000
                </p>
              </div>

              {/* 提交按钮 */}
              <div className="flex gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={submitting}
                >
                  取消
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      提交中...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      提交反馈
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}