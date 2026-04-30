/**
 * 账号管理组件
 * 提供本地加密存储的账号管理功能
 */

'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Lock, Unlock, Plus, Search, Edit2, Trash2, Eye, EyeOff,
  Copy, ExternalLink, Key, Shield, AlertTriangle, Download, Upload
} from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Input } from '@/registry/new-york/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/registry/new-york/ui/card'
import { Badge } from '@/registry/new-york/ui/badge'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/registry/new-york/ui/select'
import { useToast } from '@/registry/new-york/hooks/use-toast'
import type { VaultData, AccountEntry } from '@/vault'
import {
  initVault, getVault, saveVault, addEntry, updateEntry, deleteEntry,
  searchEntries, getCategories, exportVault, importVault, clearVault,
  encrypt, decrypt, generatePassword, checkPasswordStrength
} from '@/vault'

interface VaultManagerProps {
  onClose?: () => void
}

export function VaultManager({ onClose }: VaultManagerProps) {
  const { toast } = useToast()
  const [isLocked, setIsLocked] = useState(true)
  const [password, setPassword] = useState('')
  const [vault, setVault] = useState<VaultData | null>(null)
  const [entries, setEntries] = useState<AccountEntry[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingEntry, setEditingEntry] = useState<AccountEntry | null>(null)
  const [showPassword, setShowPassword] = useState<Record<string, boolean>>({})
  
  // 新条目表单
  const [newEntry, setNewEntry] = useState({
    siteName: '',
    siteUrl: '',
    username: '',
    password: '',
    notes: '',
    category: ''
  })

  // 解锁存储库
  const handleUnlock = useCallback(async () => {
    if (!password) {
      toast({ title: '请输入密码', variant: 'destructive' })
      return
    }

    try {
      // 尝试解密现有存储库
      const storedData = localStorage.getItem('navsphere_vault')
      if (storedData) {
        const encrypted = JSON.parse(storedData)
        const decrypted = await decrypt(encrypted, password)
        const loadedVault = JSON.parse(decrypted) as VaultData
        setVault(loadedVault)
        setEntries(loadedVault.entries)
      } else {
        // 创建新存储库
        const newVault = initVault()
        const encrypted = await encrypt(JSON.stringify(newVault), password)
        localStorage.setItem('navsphere_vault', JSON.stringify(encrypted))
        setVault(newVault)
        setEntries([])
      }
      setIsLocked(false)
      toast({ title: '存储库已解锁' })
    } catch (error) {
      toast({ title: '密码错误或数据损坏', variant: 'destructive' })
    }
  }, [password, toast])

  // 锁定存储库
  const handleLock = useCallback(() => {
    setIsLocked(true)
    setPassword('')
    setVault(null)
    setEntries([])
  }, [])

  // 添加条目
  const handleAddEntry = useCallback(async () => {
    if (!vault) return
    if (!newEntry.siteName || !newEntry.username) {
      toast({ title: '请填写必要信息', variant: 'destructive' })
      return
    }

    const entry = addEntry(vault, newEntry)
    setEntries([...entries, entry])
    setShowAddDialog(false)
    setNewEntry({ siteName: '', siteUrl: '', username: '', password: '', notes: '', category: '' })
    
    // 重新加密存储
    const encrypted = await encrypt(JSON.stringify(vault), password)
    localStorage.setItem('navsphere_vault', JSON.stringify(encrypted))
    
    toast({ title: '账号已添加' })
  }, [vault, newEntry, entries, password, toast])

  // 删除条目
  const handleDeleteEntry = useCallback(async (id: string) => {
    if (!vault) return
    if (!confirm('确定要删除此账号吗？')) return

    deleteEntry(vault, id)
    setEntries(entries.filter(e => e.id !== id))
    
    const encrypted = await encrypt(JSON.stringify(vault), password)
    localStorage.setItem('navsphere_vault', JSON.stringify(encrypted))
    
    toast({ title: '账号已删除' })
  }, [vault, entries, password, toast])

  // 复制密码
  const handleCopyPassword = useCallback((pwd: string) => {
    navigator.clipboard.writeText(pwd)
    toast({ title: '密码已复制' })
  }, [toast])

  // 生成随机密码
  const handleGeneratePassword = useCallback(() => {
    const pwd = generatePassword({ length: 16 })
    setNewEntry({ ...newEntry, password: pwd })
  }, [newEntry])

  // 搜索过滤
  const filteredEntries = searchQuery
    ? entries.filter(e => 
        e.siteName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.siteUrl.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.username.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : entries

  // 锁定状态 UI
  if (isLocked) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <CardTitle>账号保险箱</CardTitle>
          <CardDescription>输入主密码解锁您的账号存储库</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">主密码</Label>
            <Input
              id="password"
              type="password"
              placeholder="输入您的密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
            />
          </div>
          <Button className="w-full" onClick={handleUnlock}>
            <Unlock className="w-4 h-4 mr-2" />
            解锁
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            首次使用将自动创建新的加密存储库
          </p>
        </CardContent>
      </Card>
    )
  }

  // 已解锁状态 UI
  return (
    <div className="space-y-4">
      {/* 头部 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-green-500" />
          <span className="font-medium">账号保险箱</span>
          <Badge variant="secondary">{entries.length} 个账号</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleLock}>
            <Lock className="w-4 h-4 mr-1" />
            锁定
          </Button>
        </div>
      </div>

      {/* 搜索和添加 */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="搜索账号..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="w-4 h-4 mr-1" />
          添加
        </Button>
      </div>

      {/* 账号列表 */}
      <div className="space-y-2">
        {filteredEntries.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              {searchQuery ? '未找到匹配的账号' : '暂无账号，点击添加按钮创建'}
            </CardContent>
          </Card>
        ) : (
          filteredEntries.map((entry) => (
            <Card key={entry.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="py-3">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{entry.siteName}</span>
                      {entry.category && (
                        <Badge variant="outline" className="text-xs">{entry.category}</Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground truncate">
                      {entry.username}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleCopyPassword(entry.password)}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                    {entry.siteUrl && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => window.open(entry.siteUrl, '_blank')}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setEditingEntry(entry)}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteEntry(entry.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* 添加账号对话框 */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加账号</DialogTitle>
            <DialogDescription>保存新的账号信息到加密存储库</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="siteName">网站名称 *</Label>
              <Input
                id="siteName"
                value={newEntry.siteName}
                onChange={(e) => setNewEntry({ ...newEntry, siteName: e.target.value })}
                placeholder="例如：GitHub"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="siteUrl">网站地址</Label>
              <Input
                id="siteUrl"
                type="url"
                value={newEntry.siteUrl}
                onChange={(e) => setNewEntry({ ...newEntry, siteUrl: e.target.value })}
                placeholder="https://github.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="username">用户名 *</Label>
              <Input
                id="username"
                value={newEntry.username}
                onChange={(e) => setNewEntry({ ...newEntry, username: e.target.value })}
                placeholder="您的用户名或邮箱"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <div className="flex gap-2">
                <Input
                  id="password"
                  type={showPassword['new'] ? 'text' : 'password'}
                  value={newEntry.password}
                  onChange={(e) => setNewEntry({ ...newEntry, password: e.target.value })}
                  placeholder="账号密码"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowPassword({ ...showPassword, ['new']: !showPassword['new'] })}
                >
                  {showPassword['new'] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
                <Button variant="outline" onClick={handleGeneratePassword}>
                  <Key className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">分类</Label>
              <Input
                id="category"
                value={newEntry.category}
                onChange={(e) => setNewEntry({ ...newEntry, category: e.target.value })}
                placeholder="例如：工作、个人"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">备注</Label>
              <Textarea
                id="notes"
                value={newEntry.notes}
                onChange={(e) => setNewEntry({ ...newEntry, notes: e.target.value })}
                placeholder="其他备注信息"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>
              取消
            </Button>
            <Button onClick={handleAddEntry}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}