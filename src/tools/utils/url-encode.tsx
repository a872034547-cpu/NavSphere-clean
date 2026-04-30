/**
 * URL 编解码工具
 */

'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/registry/new-york/ui/card'
import { Label } from '@/registry/new-york/ui/label'
import { RadioGroup, RadioGroupItem } from '@/registry/new-york/ui/radio-group'
import { ToolLayout, ToolIO, type ToolMeta } from '../core'
import { useToolState } from '../hooks'

const meta: ToolMeta = {
  id: 'url-encode',
  name: 'URL 编解码',
  description: '在线 URL 编码、解码工具，支持完整 URL 和组件编码',
  category: 'encode',
  keywords: ['url', 'encode', 'decode', '编码', '解码', 'uri', '百分号编码'],
  icon: '🔗',
  inputType: 'text',
  outputType: 'text',
  features: [
    'URL 完整编码',
    'URL 组件编码',
    'URL 解码',
    '支持中文编码',
    '实时转换'
  ],
  relatedTools: ['base64', 'json-formatter']
}

type EncodeMode = 'encode' | 'encodeComponent' | 'decode' | 'decodeComponent'

const modeLabels: Record<EncodeMode, string> = {
  encode: '编码 (encodeURI)',
  encodeComponent: '组件编码 (encodeURIComponent)',
  decode: '解码 (decodeURI)',
  decodeComponent: '组件解码 (decodeURIComponent)'
}

export function UrlEncodeTool() {
  const { state, actions } = useToolState()
  const [mode, setMode] = useState<EncodeMode>('encodeComponent')

  const processUrl = useCallback((input: string, encodeMode: EncodeMode) => {
    if (!input.trim()) {
      actions.setOutput('')
      actions.setError(null)
      return
    }

    try {
      let result: string
      switch (encodeMode) {
        case 'encode':
          result = encodeURI(input)
          break
        case 'encodeComponent':
          result = encodeURIComponent(input)
          break
        case 'decode':
          result = decodeURI(input)
          break
        case 'decodeComponent':
          result = decodeURIComponent(input)
          break
        default:
          result = input
      }
      actions.setOutput(result)
      actions.setError(null)
    } catch (err) {
      actions.setError('编解码失败：输入格式不正确')
      actions.setOutput('')
    }
  }, [actions])

  useEffect(() => {
    const timer = setTimeout(() => {
      processUrl(state.input, mode)
    }, 300)
    return () => clearTimeout(timer)
  }, [state.input, mode, processUrl])

  const handleInputChange = useCallback((value: string) => {
    actions.setInput(value)
  }, [actions])

  const handleSwap = useCallback(() => {
    if (state.output) {
      actions.setInput(state.output)
      // 自动切换模式
      if (mode === 'encode') setMode('decode')
      else if (mode === 'decode') setMode('encode')
      else if (mode === 'encodeComponent') setMode('decodeComponent')
      else if (mode === 'decodeComponent') setMode('encodeComponent')
    }
  }, [state.output, mode, actions])

  return (
    <ToolLayout meta={meta}>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">编码模式</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={mode}
            onValueChange={(v) => setMode(v as EncodeMode)}
            className="grid grid-cols-2 gap-2"
          >
            {(Object.keys(modeLabels) as EncodeMode[]).map((m) => (
              <div key={m} className="flex items-center gap-2">
                <RadioGroupItem value={m} id={m} />
                <Label htmlFor={m} className="cursor-pointer text-sm">
                  {modeLabels[m]}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </CardContent>
      </Card>

      <div className="relative">
        <ToolIO
          inputLabel="输入内容"
          inputPlaceholder="请输入要编码/解码的 URL 或文本..."
          inputValue={state.input}
          onInputChange={handleInputChange}
          outputLabel="输出结果"
          outputPlaceholder="结果将显示在这里..."
          outputValue={state.output}
          error={state.error}
          minHeight="150px"
          maxHeight="300px"
        />
        
        <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
          <Button
            variant="outline"
            size="icon"
            onClick={handleSwap}
            disabled={!state.output}
            title="交换输入输出"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </ToolLayout>
  )
}

export default UrlEncodeTool