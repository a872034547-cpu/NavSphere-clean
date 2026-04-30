/**
 * 时间戳转换工具
 */

'use client'

import React, { useCallback, useState, useEffect } from 'react'
import { Clock, Calendar, ArrowRightLeft } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/registry/new-york/ui/card'
import { Input } from '@/registry/new-york/ui/input'
import { Label } from '@/registry/new-york/ui/label'
import { ToolLayout, type ToolMeta } from '../core'

const meta: ToolMeta = {
  id: 'timestamp',
  name: '时间戳转换',
  description: '时间戳与日期时间格式互转，支持毫秒/秒级时间戳',
  category: 'convert',
  keywords: ['时间戳', 'timestamp', '日期转换', 'unix时间', 'epoch'],
  icon: '⏰',
  inputType: 'text',
  outputType: 'text',
  features: [
    '时间戳转日期',
    '日期转时间戳',
    '支持毫秒/秒级',
    '多格式输出',
    '实时当前时间戳'
  ],
  relatedTools: []
}

// 格式化日期
function formatDate(date: Date, format: string): string {
  const pad = (n: number) => n.toString().padStart(2, '0')
  
  const replacements: Record<string, string> = {
    'YYYY': date.getFullYear().toString(),
    'MM': pad(date.getMonth() + 1),
    'DD': pad(date.getDate()),
    'HH': pad(date.getHours()),
    'mm': pad(date.getMinutes()),
    'ss': pad(date.getSeconds()),
    'SSS': date.getMilliseconds().toString().padStart(3, '0')
  }
  
  let result = format
  for (const [key, value] of Object.entries(replacements)) {
    result = result.replace(key, value)
  }
  return result
}

export function TimestampTool() {
  const [timestamp, setTimestamp] = useState('')
  const [dateString, setDateString] = useState('')
  const [currentTimestamp, setCurrentTimestamp] = useState(Date.now())
  const [error, setError] = useState<string | null>(null)

  // 更新当前时间戳
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTimestamp(Date.now())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // 时间戳转日期
  const timestampToDate = useCallback((ts: string) => {
    if (!ts.trim()) {
      setDateString('')
      setError(null)
      return
    }

    const num = parseInt(ts)
    if (isNaN(num)) {
      setError('请输入有效的数字')
      setDateString('')
      return
    }

    // 判断是秒级还是毫秒级
    const ms = ts.length <= 10 ? num * 1000 : num
    const date = new Date(ms)
    
    if (isNaN(date.getTime())) {
      setError('无效的时间戳')
      setDateString('')
      return
    }

    setError(null)
    setDateString(formatDate(date, 'YYYY-MM-DD HH:mm:ss'))
  }, [])

  // 日期转时间戳
  const dateToTimestamp = useCallback((dateStr: string) => {
    if (!dateStr.trim()) {
      setTimestamp('')
      setError(null)
      return
    }

    const date = new Date(dateStr)
    if (isNaN(date.getTime())) {
      setError('无效的日期格式')
      setTimestamp('')
      return
    }

    setError(null)
    setTimestamp(date.getTime().toString())
  }, [])

  // 使用当前时间戳
  const useCurrentTimestamp = useCallback(() => {
    const ts = currentTimestamp.toString()
    setTimestamp(ts)
    timestampToDate(ts)
  }, [currentTimestamp, timestampToDate])

  // 复制到剪贴板
  const copyToClipboard = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }, [])

  return (
    <ToolLayout meta={meta}>
      {/* 当前时间戳 */}
      <Card className="bg-muted/50">
        <CardContent className="flex items-center justify-between py-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <span className="text-sm text-muted-foreground">当前时间戳</span>
          </div>
          <div className="flex items-center gap-2">
            <code className="text-lg font-mono">{currentTimestamp}</code>
            <Button variant="ghost" size="sm" onClick={() => copyToClipboard(currentTimestamp.toString())}>
              复制
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 时间戳转日期 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ArrowRightLeft className="h-5 w-5" />
            时间戳 → 日期
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label>时间戳（秒/毫秒）</Label>
            <div className="flex gap-2">
              <Input
                value={timestamp}
                onChange={(e) => {
                  setTimestamp(e.target.value)
                  timestampToDate(e.target.value)
                }}
                placeholder="如: 1704067200000"
                className="font-mono"
              />
              <Button variant="outline" onClick={useCurrentTimestamp}>
                现在
              </Button>
            </div>
          </div>
          <div className="grid gap-2">
            <Label>转换结果</Label>
            <div className="rounded-md border bg-muted/50 p-3 font-mono">
              {dateString || '请输入时间戳'}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 日期转时间戳 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="h-5 w-5" />
            日期 → 时间戳
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label>日期时间</Label>
            <Input
              type="datetime-local"
              onChange={(e) => {
                dateToTimestamp(e.target.value)
              }}
              className="font-mono"
            />
          </div>
          <div className="grid gap-2">
            <Label>时间戳结果</Label>
            <div className="rounded-md border bg-muted/50 p-3 font-mono">
              {timestamp || '请选择日期'}
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="text-sm text-destructive">{error}</div>
      )}
    </ToolLayout>
  )
}

export default TimestampTool