/**
 * UUID 生成工具
 */

'use client'

import React, { useState, useCallback } from 'react'
import { Copy, RefreshCw, Trash2, Check } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/registry/new-york/ui/card'
import { Input } from '@/registry/new-york/ui/input'
import { Label } from '@/registry/new-york/ui/label'
import { Slider } from '@/registry/new-york/ui/slider'
import { ToolLayout, type ToolMeta } from '../core'
import { useClipboard } from '../hooks'

const meta: ToolMeta = {
  id: 'uuid-generator',
  name: 'UUID 生成器',
  description: '在线生成 UUID/GUID，支持批量生成和多种格式',
  category: 'generate',
  keywords: ['uuid', 'guid', '唯一标识符', 'id生成', 'identifier'],
  icon: '🔑',
  inputType: 'text',
  outputType: 'text',
  features: [
    '生成标准 UUID v4',
    '批量生成多个 UUID',
    '支持大写/小写格式',
    '支持带/不带连字符',
    '一键复制'
  ],
  relatedTools: ['qrcode']
}

type UuidFormat = 'lower' | 'upper' | 'noDash'

export function UuidGeneratorTool() {
  const [uuids, setUuids] = useState<string[]>([])
  const [count, setCount] = useState(1)
  const [format, setFormat] = useState<UuidFormat>('lower')
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
  const { copy } = useClipboard()

  const generateUuid = useCallback((fmt: UuidFormat): string => {
    // 使用 crypto.randomUUID 或降级方案
    let uuid = ''
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      uuid = crypto.randomUUID()
    } else {
      // 降级方案
      uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0
        const v = c === 'x' ? r : (r & 0x3) | 0x8
        return v.toString(16)
      })
    }

    switch (fmt) {
      case 'upper':
        return uuid.toUpperCase()
      case 'noDash':
        return uuid.replace(/-/g, '')
      default:
        return uuid
    }
  }, [])

  const generate = useCallback(() => {
    const newUuids = Array.from({ length: count }, () => generateUuid(format))
    setUuids(newUuids)
  }, [count, format, generateUuid])

  const copySingle = useCallback(async (uuid: string, index: number) => {
    await copy(uuid)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
  }, [copy])

  const copyAll = useCallback(async () => {
    await copy(uuids.join('\n'))
  }, [copy, uuids])

  const clearAll = useCallback(() => {
    setUuids([])
  }, [])

  // 初始生成一个
  React.useEffect(() => {
    generate()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ToolLayout meta={meta}>
      {/* 设置卡片 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">生成设置</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Label className="w-20">数量：</Label>
            <Slider
              value={[count]}
              onValueChange={([v]) => setCount(v)}
              min={1}
              max={50}
              step={1}
              className="flex-1"
            />
            <span className="w-12 text-center font-mono">{count}</span>
          </div>

          <div className="flex items-center gap-4">
            <Label className="w-20">格式：</Label>
            <div className="flex gap-2">
              <Button
                variant={format === 'lower' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFormat('lower')}
              >
                小写
              </Button>
              <Button
                variant={format === 'upper' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFormat('upper')}
              >
                大写
              </Button>
              <Button
                variant={format === 'noDash' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFormat('noDash')}
              >
                无连字符
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 操作按钮 */}
      <div className="flex gap-2">
        <Button onClick={generate} className="flex-1">
          <RefreshCw className="mr-2 h-4 w-4" />
          生成 UUID
        </Button>
        {uuids.length > 0 && (
          <>
            <Button variant="outline" onClick={copyAll}>
              <Copy className="mr-2 h-4 w-4" />
              复制全部
            </Button>
            <Button variant="outline" onClick={clearAll}>
              <Trash2 className="mr-2 h-4 w-4" />
              清空
            </Button>
          </>
        )}
      </div>

      {/* 结果列表 */}
      {uuids.length > 0 && (
        <Card>
          <CardContent className="space-y-2 pt-4">
            {uuids.map((uuid, index) => (
              <div
                key={`${uuid}-${index}`}
                className="flex items-center justify-between rounded-md border bg-muted/50 p-2"
              >
                <code className="font-mono text-sm">{uuid}</code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copySingle(uuid, index)}
                >
                  {copiedIndex === index ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </ToolLayout>
  )
}

export default UuidGeneratorTool