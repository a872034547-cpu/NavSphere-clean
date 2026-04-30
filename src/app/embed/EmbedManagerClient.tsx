/**
 * 嵌入工具管理组件
 */

'use client'

import React, { useState, useEffect } from 'react'
import {
  Plus, Search, Settings, Shield, ExternalLink, Trash2,
  Globe, Lock, Unlock, Edit2, RefreshCw
} from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Input } from '@/registry/new-york/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/registry/new-york/ui/card'
import { Badge } from '@/registry/new-york/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/registry/new-york/ui/tabs'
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
import { Switch } from '@/registry/new-york/ui/switch'
import { useToast } from '@/registry/new-york/hooks/use-toast'
import { EmbeddedToolComponent } from '@/embed'
import { getWhitelist, saveWhitelist, isUrlAllowed, addToWhitelist, removeFromWhitelist } from '@/embed/whitelist'
import type { EmbeddedTool, IframeWhitelist } from '@/embed/types'
import { DEFAULT_SANDBOX } from '@/embed/types'

// 默认嵌入工具列表
const DEFAULT_EMBEDDED_TOOLS: EmbeddedTool[] = [
  {
    id: 'codepen',
    name: 'CodePen',
    description: '在线代码编辑器和演示平台',
    url: 'https://codepen.io/pen/',
    category: '开发工具',
    allowedDomains: ['codepen.io'],
    features: { fullscreen: true, responsive: true, sandbox: DEFAULT_SANDBOX },
    enabled: true,
    addedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'codesandbox',
    name: 'CodeSandbox',
    description: '在线代码沙盒环境',
    url: 'https://codesandbox.io/',
    category: '开发工具',
    allowedDomains: ['codesandbox.io'],
    features: { fullscreen: true, responsive: true, sandbox: DEFAULT_SANDBOX },
    enabled: true,
    addedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'jsfiddle',
    name: 'JSFiddle',
    description: '在线 JavaScript/CSS/HTML 演示工具',
    url: 'https://jsfiddle.net/',
    category: '开发工具',
    allowedDomains: ['jsfiddle.net'],
    features: { fullscreen: true, responsive: true, sandbox: DEFAULT_SANDBOX },
    enabled: true,
    addedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
]

const TOOLS_STORAGE_KEY = 'navsphere_embedded_tools'

export default function EmbedManager() {
  const { toast } = useToast()
  const [tools, setTools] = useState<EmbeddedTool[]>([])
  const [whitelist, setWhitelist] = useState<IframeWhitelist>({ domains: [], patterns: [] })
  const [searchQuery, setSearchQuery] = useState('')
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showWhitelistDialog, setShowWhitelistDialog] = useState(false)
  const [selectedTool, setSelectedTool] = useState<EmbeddedTool | null>(null)
  const [newDomain, setNewDomain] = useState('')
  
  // 新工具表单
  const [newTool, setNewTool] = useState({
    name: '',
    url: '',
    description: '',
    category: '其他',
    allowedDomains: ''
  })

  // 加载数据
  useEffect(() => {
    // 加载工具列表
    const stored = localStorage.getItem(TOOLS_STORAGE_KEY)
    if (stored) {
      setTools(JSON.parse(stored))
    } else {
      setTools(DEFAULT_EMBEDDED_TOOLS)
      localStorage.setItem(TOOLS_STORAGE_KEY, JSON.stringify(DEFAULT_EMBEDDED_TOOLS))
    }
    
    // 加载白名单
    setWhitelist(getWhitelist())
  }, [])

  // 保存工具列表
  const saveTools = (updatedTools: EmbeddedTool[]) => {
    setTools(updatedTools)
    localStorage.setItem(TOOLS_STORAGE_KEY, JSON.stringify(updatedTools))
  }

  // 添加工具
  const handleAddTool = () => {
    if (!newTool.name || !newTool.url) {
      toast({ title: '请填写必要信息', variant: 'destructive' })
      return
    }

    const tool: EmbeddedTool = {
      id: `tool_${Date.now()}`,
      name: newTool.name,
      url: newTool.url,
      description: newTool.description,
      category: newTool.category,
      allowedDomains: newTool.allowedDomains.split(',').map(d => d.trim()).filter(Boolean),
      features: { fullscreen: true, responsive: true, sandbox: DEFAULT_SANDBOX },
      enabled: true,
      addedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    saveTools([...tools, tool])
    setShowAddDialog(false)
    setNewTool({ name: '', url: '', description: '', category: '其他', allowedDomains: '' })
    toast({ title: '工具已添加' })
  }

  // 删除工具
  const handleDeleteTool = (id: string) => {
    if (!confirm('确定要删除此工具吗？')) return
    saveTools(tools.filter(t => t.id !== id))
    toast({ title: '工具已删除' })
  }

  // 切换工具状态
  const toggleToolEnabled = (id: string) => {
    saveTools(tools.map(t => 
      t.id === id ? { ...t, enabled: !t.enabled, updatedAt: new Date().toISOString() } : t
    ))
  }

  // 添加域名到白名单
  const handleAddDomain = () => {
    if (!newDomain) return
    addToWhitelist(newDomain)
    setWhitelist(getWhitelist())
    setNewDomain('')
    toast({ title: '域名已添加到白名单' })
  }

  // 移除域名
  const handleRemoveDomain = (domain: string) => {
    removeFromWhitelist(domain)
    setWhitelist(getWhitelist())
    toast({ title: '域名已从白名单移除' })
  }

  // 搜索过滤
  const filteredTools = searchQuery
    ? tools.filter(t => 
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : tools

  return (
    <Tabs defaultValue="tools" className="space-y-4">
      <TabsList>
        <TabsTrigger value="tools" className="gap-2">
          <Globe className="w-4 h-4" />
          嵌入工具
        </TabsTrigger>
        <TabsTrigger value="whitelist" className="gap-2">
          <Shield className="w-4 h-4" />
          白名单管理
        </TabsTrigger>
      </TabsList>

      {/* 工具列表 */}
      <TabsContent value="tools" className="space-y-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="搜索工具..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="w-4 h-4 mr-1" />
            添加工具
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTools.map(tool => (
            <Card key={tool.id} className={!tool.enabled ? 'opacity-60' : ''}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{tool.name}</CardTitle>
                  <div className="flex items-center gap-1">
                    <Switch
                      checked={tool.enabled}
                      onCheckedChange={() => toggleToolEnabled(tool.id)}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteTool(tool.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
                <CardDescription className="line-clamp-2">{tool.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary">{tool.category}</Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedTool(tool)}
                    disabled={!tool.enabled}
                  >
                    打开
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </TabsContent>

      {/* 白名单管理 */}
      <TabsContent value="whitelist" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              iframe 嵌入白名单
            </CardTitle>
            <CardDescription>
              只有白名单中的域名才允许嵌入显示，确保安全性
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="输入域名，例如：example.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddDomain()}
              />
              <Button onClick={handleAddDomain}>添加</Button>
            </div>
            
            <div className="space-y-2">
              {whitelist.domains.map(domain => (
                <div key={domain} className="flex items-center justify-between p-2 rounded-lg border">
                  <span className="text-sm">{domain}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveDomain(domain)}
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* 添加工具对话框 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加嵌入工具</DialogTitle>
            <DialogDescription>添加一个新的在线工具到嵌入列表</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">工具名称 *</Label>
              <Input
                id="name"
                value={newTool.name}
                onChange={(e) => setNewTool({ ...newTool, name: e.target.value })}
                placeholder="例如：CodePen"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="url">工具地址 *</Label>
              <Input
                id="url"
                type="url"
                value={newTool.url}
                onChange={(e) => setNewTool({ ...newTool, url: e.target.value })}
                placeholder="https://codepen.io"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">描述</Label>
              <Textarea
                id="description"
                value={newTool.description}
                onChange={(e) => setNewTool({ ...newTool, description: e.target.value })}
                placeholder="工具简介"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">分类</Label>
              <Input
                id="category"
                value={newTool.category}
                onChange={(e) => setNewTool({ ...newTool, category: e.target.value })}
                placeholder="例如：开发工具"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="domains">允许域名（逗号分隔）</Label>
              <Input
                id="domains"
                value={newTool.allowedDomains}
                onChange={(e) => setNewTool({ ...newTool, allowedDomains: e.target.value })}
                placeholder="codepen.io, cdn.codepen.io"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              取消
            </Button>
            <Button onClick={handleAddTool}>添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 工具嵌入视图 */}
      {selectedTool && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
          <div className="container max-w-6xl py-8 h-full">
            <EmbeddedToolComponent
              tool={selectedTool}
              height="calc(100vh - 100px)"
              onClose={() => setSelectedTool(null)}
            />
          </div>
        </div>
      )}
    </Tabs>
  )
}