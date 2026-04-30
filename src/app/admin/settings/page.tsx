'use client'

/**
 * 站点配置管理页面
 * 允许管理员修改前端显示的文字和配置
 */

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { 
  ArrowLeft, 
  Save, 
  RotateCcw,
  Settings,
  Palette,
  FileText,
  Globe,
  Eye
} from 'lucide-react'
import type { SiteConfig } from '@/types/site'
import { DEFAULT_SITE_CONFIG } from '@/types/site'

export default function SettingsPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [config, setConfig] = useState<Omit<SiteConfig, 'id' | 'createdAt' | 'updatedAt'>>(DEFAULT_SITE_CONFIG)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // 加载配置
  useEffect(() => {
    const loadConfig = async () => {
      try {
        const res = await fetch('/api/admin/settings')
        if (res.ok) {
          const data = await res.json()
          if (data.config) {
            setConfig({
              siteTitle: data.config.siteTitle,
              siteDescription: data.config.siteDescription,
              siteKeywords: data.config.siteKeywords,
              logoUrl: data.config.logoUrl,
              faviconUrl: data.config.faviconUrl,
              defaultTheme: data.config.defaultTheme,
              linkTarget: data.config.linkTarget,
              heroTitle: data.config.heroTitle,
              heroSubtitle: data.config.heroSubtitle,
              searchPlaceholder: data.config.searchPlaceholder,
              footerAbout: data.config.footerAbout,
              footerIcp: data.config.footerIcp,
              footerCopyright: data.config.footerCopyright,
              showEditorPicks: data.config.showEditorPicks,
              showLatestTools: data.config.showLatestTools,
              showCategories: data.config.showCategories,
              showSearch: data.config.showSearch,
            })
          }
        }
      } catch (error) {
        console.error('加载配置失败:', error)
      } finally {
        setLoading(false)
      }
    }
    loadConfig()
  }, [])

  // 保存配置
  const handleSave = async () => {
    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      })
      
      if (res.ok) {
        setMessage({ type: 'success', text: '配置保存成功！' })
      } else {
        setMessage({ type: 'error', text: '保存失败，请重试' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: '保存失败，请检查网络连接' })
    } finally {
      setSaving(false)
    }
  }

  // 重置为默认值
  const handleReset = () => {
    if (confirm('确定要重置为默认配置吗？此操作不可撤销。')) {
      setConfig(DEFAULT_SITE_CONFIG)
    }
  }

  // 更新配置字段
  const updateConfig = <K extends keyof typeof config>(key: K, value: (typeof config)[K]) => {
    setConfig(prev => ({ ...prev, [key]: value }))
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
            <Button variant="ghost" size="sm" onClick={() => router.push('/admin/dashboard')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              返回仪表盘
            </Button>
            <h1 className="text-lg font-semibold">站点配置</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw className="w-4 h-4 mr-2" />
              重置默认
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              <Save className="w-4 h-4 mr-2" />
              {saving ? '保存中...' : '保存配置'}
            </Button>
          </div>
        </div>
      </header>

      {/* 主内容 */}
      <main className="container px-4 py-6 max-w-4xl">
        {message && (
          <div className={`mb-4 p-4 rounded-lg ${
            message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}>
            {message.text}
          </div>
        )}

        <Tabs defaultValue="basic" className="space-y-6">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="basic" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              基础配置
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center gap-2">
              <Palette className="w-4 h-4" />
              外观设置
            </TabsTrigger>
            <TabsTrigger value="content" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              首页文案
            </TabsTrigger>
            <TabsTrigger value="footer" className="flex items-center gap-2">
              <Globe className="w-4 h-4" />
              页脚配置
            </TabsTrigger>
          </TabsList>

          {/* 基础配置 */}
          <TabsContent value="basic">
            <Card>
              <CardHeader>
                <CardTitle>基础信息</CardTitle>
                <CardDescription>配置网站的基本信息，将显示在浏览器标签页和搜索引擎结果中</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="siteTitle">网站标题</Label>
                  <Input
                    id="siteTitle"
                    value={config.siteTitle}
                    onChange={(e) => updateConfig('siteTitle', e.target.value)}
                    placeholder="NavSphere"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="siteDescription">网站描述</Label>
                  <Textarea
                    id="siteDescription"
                    value={config.siteDescription}
                    onChange={(e) => updateConfig('siteDescription', e.target.value)}
                    placeholder="免登录工具目录站..."
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="siteKeywords">SEO 关键词</Label>
                  <Input
                    id="siteKeywords"
                    value={config.siteKeywords}
                    onChange={(e) => updateConfig('siteKeywords', e.target.value)}
                    placeholder="关键词用逗号分隔"
                  />
                  <p className="text-sm text-gray-500">多个关键词用英文逗号分隔</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 外观设置 */}
          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle>外观设置</CardTitle>
                <CardDescription>配置网站的视觉外观和导航行为</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="logoUrl">Logo 图片地址</Label>
                  <Input
                    id="logoUrl"
                    value={config.logoUrl}
                    onChange={(e) => updateConfig('logoUrl', e.target.value)}
                    placeholder="/logo.webp"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="faviconUrl">Favicon 地址</Label>
                  <Input
                    id="faviconUrl"
                    value={config.faviconUrl}
                    onChange={(e) => updateConfig('faviconUrl', e.target.value)}
                    placeholder="/favicon.webp"
                  />
                </div>
                <div className="space-y-2">
                  <Label>默认主题</Label>
                  <Select
                    value={config.defaultTheme}
                    onValueChange={(value) => updateConfig('defaultTheme', value as 'light' | 'dark' | 'system')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择默认主题" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">浅色模式</SelectItem>
                      <SelectItem value="dark">深色模式</SelectItem>
                      <SelectItem value="system">跟随系统</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>链接打开方式</Label>
                  <Select
                    value={config.linkTarget}
                    onValueChange={(value) => updateConfig('linkTarget', value as '_blank' | '_self')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择链接打开方式" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="_blank">新窗口打开</SelectItem>
                      <SelectItem value="_self">当前窗口打开</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="w-5 h-5" />
                  功能开关
                </CardTitle>
                <CardDescription>控制首页各模块的显示与隐藏</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>显示搜索框</Label>
                    <p className="text-sm text-gray-500">在首页顶部显示搜索功能</p>
                  </div>
                  <Switch
                    checked={config.showSearch}
                    onCheckedChange={(checked) => updateConfig('showSearch', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>显示分类导航</Label>
                    <p className="text-sm text-gray-500">在首页显示分类快捷入口</p>
                  </div>
                  <Switch
                    checked={config.showCategories}
                    onCheckedChange={(checked) => updateConfig('showCategories', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>显示最新工具</Label>
                    <p className="text-sm text-gray-500">在首页显示最新添加的工具</p>
                  </div>
                  <Switch
                    checked={config.showLatestTools}
                    onCheckedChange={(checked) => updateConfig('showLatestTools', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>显示编辑推荐</Label>
                    <p className="text-sm text-gray-500">在首页显示编辑精选推荐</p>
                  </div>
                  <Switch
                    checked={config.showEditorPicks}
                    onCheckedChange={(checked) => updateConfig('showEditorPicks', checked)}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

   {/* 首页文案 */}
          <TabsContent value="content">
            <Card>
              <CardHeader>
                <CardTitle>首页文案</CardTitle>
                <CardDescription>配置首页显示的标题和副标题文字</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="heroTitle">主标题</Label>
                  <Input
                    id="heroTitle"
                    value={config.heroTitle}
                    onChange={(e) => updateConfig('heroTitle', e.target.value)}
                    placeholder="发现最好用的免登录工具"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="heroSubtitle">副标题</Label>
                  <Textarea
                    id="heroSubtitle"
                    value={config.heroSubtitle}
                    onChange={(e) => updateConfig('heroSubtitle', e.target.value)}
                    placeholder="精选各类无需注册、免费好用的在线工具..."
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="searchPlaceholder">搜索框占位文字</Label>
                  <Input
                    id="searchPlaceholder"
                    value={config.searchPlaceholder}
                    onChange={(e) => updateConfig('searchPlaceholder', e.target.value)}
                    placeholder="搜索工具名称、标签或功能..."
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 页脚配置 */}
          <TabsContent value="footer">
            <Card>
              <CardHeader>
                <CardTitle>页脚配置</CardTitle>
                <CardDescription>配置网站页脚显示的信息</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="footerAbout">关于我们</Label>
                  <Textarea
                    id="footerAbout"
                    value={config.footerAbout}
                    onChange={(e) => updateConfig('footerAbout', e.target.value)}
                    placeholder="网站介绍..."
                    rows={4}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="footerIcp">ICP 备案号</Label>
                  <Input
                    id="footerIcp"
                    value={config.footerIcp}
                    onChange={(e) => updateConfig('footerIcp', e.target.value)}
                    placeholder="京ICP备XXXXXXXX号"
                  />
                  <p className="text-sm text-gray-500">如需显示备案号，请填写完整备案信息</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="footerCopyright">版权信息</Label>
                  <Input
                    id="footerCopyright"
                    value={config.footerCopyright}
                    onChange={(e) => updateConfig('footerCopyright', e.target.value)}
                    placeholder="© 2024 NavSphere. All rights reserved."
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}