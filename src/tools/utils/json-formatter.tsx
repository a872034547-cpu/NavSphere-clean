/**
 * JSON 格式化工具
 */

'use client'

import React, { useCallback, useEffect } from 'react'
import { ArrowRight, ArrowLeft, Check, AlertCircle } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/registry/new-york/ui/card'
import { Label } from '@/registry/new-york/ui/label'
import { RadioGroup, RadioGroupItem } from '@/registry/new-york/ui/radio-group'
import { Slider } from '@/registry/new-york/ui/slider'
import { ToolLayout, ToolIO, type ToolMeta } from '../core'
import { useToolState } from '../hooks'

const meta: ToolMeta = {
  id: 'json-formatter',
  name: 'JSON 格式化',
  description: '在线 JSON 格式化、压缩、校验工具，支持语法高亮显示',
  category: 'format',
  keywords: ['json', '格式化', '美化', '压缩', '校验', 'validator'],
  icon: '📋',
  inputType: 'text',
  outputType: 'text',
  features: [
    'JSON 格式化美化',
    'JSON 压缩成一行',
    'JSON 语法校验',
    '自定义缩进空格数',
    '支持大文件处理'
  ],
  relatedTools: ['base64', 'url-encode']
}

type FormatMode = 'format' | 'minify'

export function JsonFormatter() {
  const { state, actions } = useToolState()
  const [mode, setMode] = React.useState<FormatMode>('format')
  const [indentSize, setIndentSize] = React.useState(2)

  const processJson = useCallback((input: string, formatMode: FormatMode, indent: number) => {
    if (!input.trim()) {
      actions.setOutput('')
      actions.setError(null)
      return
    }

    try {
      const parsed = JSON.parse(input)
      const output = formatMode === 'format' 
        ? JSON.stringify(parsed, null, indent)
        : JSON.stringify(parsed)
      actions.setOutput(output)
      actions.setError(null)
    } catch (err) {
      const error = err as Error
      // 提供更友好的错误信息
      const match = error.message.match(/position (\d+)/)
      let errorMsg = 'JSON 格式错误'
      if (match) {
        const pos = parseInt(match[1])
        const context = input.substring(Math.max(0, pos - 10), Math.min(input.length, pos + 10))
        errorMsg = `JSON 格式错误，位置 ${pos}，附近内容: ...${context}...`
      } else {
        errorMsg = error.message
      }
      actions.setError(errorMsg)
      actions.setOutput('')
    }
  }, [actions])

  // 实时处理
  useEffect(() => {
    const timer = setTimeout(() => {
      processJson(state.input, mode, indentSize)
    }, 300)
    return () => clearTimeout(timer)
  }, [state.input, mode, indentSize, processJson])

  const handleInputChange = useCallback((value: string) => {
    actions.setInput(value)
  }, [actions])

  return (
    <ToolLayout meta={meta}>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">选项设置</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Label>模式：</Label>
            <RadioGroup
              value={mode}
              onValueChange={(v) => setMode(v as FormatMode)}
              className="flex gap-4"
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="format" id="format" />
                <Label htmlFor="format" className="cursor-pointer">格式化</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="minify" id="minify" />
                <Label htmlFor="minify" className="cursor-pointer">压缩</Label>
              </div>
            </RadioGroup>
          </div>

          {mode === 'format' && (
            <div className="flex items-center gap-4">
              <Label className="w-20">缩进空格：</Label>
              <Slider
                value={[indentSize]}
                onValueChange={([v]) => setIndentSize(v)}
                min={1}
                max={8}
                step={1}
                className="w-32"
              />
              <span className="w-8 text-center">{indentSize}</span>
            </div>
          )}
        </CardContent>
      </Card>

      <ToolIO
        inputLabel="输入 JSON"
        inputPlaceholder='{"key": "value"}'
        inputValue={state.input}
        onInputChange={handleInputChange}
        outputLabel={state.error ? '错误信息' : '输出结果'}
        outputValue={state.output}
        error={state.error}
        minHeight="250px"
        maxHeight="500px"
      />

      {/* 状态指示 */}
      {state.input && (
        <div className="flex items-center gap-2 text-sm">
          {state.error ? (
            <>
              <AlertCircle className="h-4 w-4 text-destructive" />
              <span className="text-destructive">JSON 格式无效</span>
            </>
          ) : (
            <>
              <Check className="h-4 w-4 text-green-500" />
              <span className="text-muted-foreground">JSON 格式有效</span>
            </>
          )}
        </div>
      )}
    </ToolLayout>
  )
}

export default JsonFormatter