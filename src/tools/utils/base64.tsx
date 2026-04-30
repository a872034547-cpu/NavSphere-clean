/**
 * Base64 编解码工具
 */

'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { ArrowRight, ArrowLeft, RefreshCw } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/registry/new-york/ui/card'
import { Label } from '@/registry/new-york/ui/label'
import { RadioGroup, RadioGroupItem } from '@/registry/new-york/ui/radio-group'
import { ToolLayout, ToolIO, type ToolMeta } from '../core'
import { useToolState } from '../hooks'

const meta: ToolMeta = {
  id: 'base64',
  name: 'Base64 编解码',
  description: '在线 Base64 编码、解码工具，支持文本和文件转换',
  category: 'encode',
  keywords: ['base64', '编码', '解码', 'encode', 'decode', '加密'],
  icon: '🔐',
  inputType: 'both',
  outputType: 'text',
  features: [
    '文本 Base64 编码',
    'Base64 文本解码',
    '支持文件上传编码',
    '支持中文编码',
    '实时转换'
  ],
  relatedTools: ['json-formatter', 'url-encode']
}

type ConvertMode = 'encode' | 'decode'

export function Base64Tool() {
  const { state, actions } = useToolState()
  const [mode, setMode] = useState<ConvertMode>('encode')

  const processBase64 = useCallback((input: string, convertMode: ConvertMode) => {
    if (!input.trim()) {
      actions.setOutput('')
      actions.setError(null)
      return
    }

    try {
      if (convertMode === 'encode') {
        // 编码：文本 -> Base64
        const encoder = new TextEncoder()
        const data = encoder.encode(input)
        const base64 = btoa(String.fromCharCode(...data))
        actions.setOutput(base64)
      } else {
        // 解码：Base64 -> 文本
        const binary = atob(input)
        const bytes = new Uint8Array(binary.length)
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i)
        }
        const decoder = new TextDecoder()
        actions.setOutput(decoder.decode(bytes))
      }
      actions.setError(null)
    } catch (err) {
      actions.setError(mode === 'encode' ? '编码失败' : '解码失败：无效的 Base64 字符串')
      actions.setOutput('')
    }
  }, [actions, mode])

  // 实时处理
  useEffect(() => {
    const timer = setTimeout(() => {
      processBase64(state.input, mode)
    }, 300)
    return () => clearTimeout(timer)
  }, [state.input, mode, processBase64])

  const handleInputChange = useCallback((value: string) => {
    actions.setInput(value)
  }, [actions])

  const handleFileSelect = useCallback(async (file: File) => {
    try {
      const reader = new FileReader()
      reader.onload = () => {
        const arrayBuffer = reader.result as ArrayBuffer
        const bytes = new Uint8Array(arrayBuffer)
        const base64 = btoa(String.fromCharCode(...bytes))
        actions.setInput(`[文件: ${file.name}]`)
        actions.setOutput(base64)
      }
      reader.readAsArrayBuffer(file)
    } catch (err) {
      actions.setError('文件读取失败')
    }
  }, [actions])

  const handleSwap = useCallback(() => {
    if (state.output) {
      actions.setInput(state.output)
      setMode(mode === 'encode' ? 'decode' : 'encode')
    }
  }, [state.output, mode, actions])

  return (
    <ToolLayout meta={meta}>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">转换模式</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <RadioGroup
              value={mode}
              onValueChange={(v) => setMode(v as ConvertMode)}
              className="flex gap-4"
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="encode" id="encode" />
                <Label htmlFor="encode" className="cursor-pointer">编码 (文本 → Base64)</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="decode" id="decode" />
                <Label htmlFor="decode" className="cursor-pointer">解码 (Base64 → 文本)</Label>
              </div>
            </RadioGroup>
          </div>
        </CardContent>
      </Card>

      <div className="relative">
        <ToolIO
          inputLabel={mode === 'encode' ? '原始文本' : 'Base64 字符串'}
          inputPlaceholder={mode === 'encode' ? '请输入要编码的文本...' : '请输入 Base64 字符串...'}
          inputValue={state.input}
          onInputChange={handleInputChange}
          outputLabel={mode === 'encode' ? 'Base64 结果' : '解码结果'}
          outputPlaceholder="结果将显示在这里..."
          outputValue={state.output}
          error={state.error}
          acceptFile={mode === 'encode'}
          acceptedFileTypes="*"
          onFileSelect={handleFileSelect}
          minHeight="200px"
          maxHeight="400px"
        />
        
        {/* 交换按钮 */}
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

export default Base64Tool