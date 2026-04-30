/**
 * 文本清洗工具
 */

'use client'

import React, { useCallback, useState } from 'react'
import { Eraser, Copy, RotateCcw, Check, ArrowRight } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Card, CardContent } from '@/registry/new-york/ui/card'
import { ToolLayout, ToolIO, type ToolMeta } from '../core'
import { useToolState } from '../hooks'

const meta: ToolMeta = {
  id: 'text-clean',
  name: '文本清洗',
  description: '在线文本清洗工具，去除多余空格、空行、特殊字符等',
  category: 'text',
  keywords: ['文本清洗', '清洗', '去空格', '去空行', '文本处理'],
  icon: '🧹',
  inputType: 'text',
  outputType: 'text',
  features: [
    '去除首尾空格',
    '去除所有空格',
    '去除空行',
    '去除重复空行',
    '转换为半角/全角',
    '去除HTML标签',
    '英文大小写转换'
  ],
  relatedTools: ['word-count']
}

interface CleanOperation {
  id: string
  name: string
  description: string
  operation: (text: string) => string
}

// 清洗操作定义
const cleanOperations: CleanOperation[] = [
  {
    id: 'trim',
    name: '去除首尾空格',
    description: '删除文本开头和结尾的空白字符',
    operation: (text) => text.trim()
  },
  {
    id: 'removeAllSpaces',
    name: '去除所有空格',
    description: '删除文本中所有空格和空白字符',
    operation: (text) => text.replace(/\s/g, '')
  },
  {
    id: 'removeEmptyLines',
    name: '去除空行',
    description: '删除所有空白行',
    operation: (text) => text.split('\n').filter(line => line.trim() !== '').join('\n')
  },
  {
    id: 'removeDuplicateEmptyLines',
    name: '去除重复空行',
    description: '将连续多个空行合并为一个',
    operation: (text) => text.replace(/\n{3,}/g, '\n\n')
  },
  {
    id: 'removeDuplicateChars',
    name: '去除重复字符',
    description: '去除连续重复的字符（保留一个）',
    operation: (text) => text.replace(/(.)\1+/g, '$1')
  },
  {
    id: 'toHalfWidth',
    name: '转换为半角',
    description: '将全角字符转换为半角字符',
    operation: (text) => {
      return text.replace(/[\uff01-\uff5e]/g, (char) => {
        return String.fromCharCode(char.charCodeAt(0) - 0xfee0)
      }).replace(/\u3000/g, ' ')
    }
  },
  {
    id: 'toFullWidth',
    name: '转换为全角',
    description: '将半角字符转换为全角字符',
    operation: (text) => {
      return text.replace(/[\!-\~]/g, (char) => {
        return String.fromCharCode(char.charCodeAt(0) + 0xfee0)
      }).replace(/ /g, '\u3000')
    }
  },
  {
    id: 'removeHtmlTags',
    name: '去除HTML标签',
    description: '删除所有HTML/XML标签',
    operation: (text) => text.replace(/<[^>]*>/g, '')
  },
  {
    id: 'removeSpecialChars',
    name: '去除特殊字符',
    description: '只保留中文、英文、数字和常用标点',
    operation: (text) => text.replace(/[^\u4e00-\u9fa5a-zA-Z0-9\s，。！？、；：""''（）《》【】\-\.\,\!\?\;\:\"\'\(\)\[\]]/g, '')
  },
  {
    id: 'toUpperCase',
    name: '转为大写',
    description: '将所有英文字母转换为大写',
    operation: (text) => text.toUpperCase()
  },
  {
    id: 'toLowerCase',
    name: '转为小写',
    description: '将所有英文字母转换为小写',
    operation: (text) => text.toLowerCase()
  },
  {
    id: 'toCapitalize',
    name: '首字母大写',
    description: '将每个单词的首字母转换为大写',
    operation: (text) => {
      return text.replace(/\b[a-z]/g, (char) => char.toUpperCase())
    }
  }
]

export function TextCleanTool() {
  const { state, actions } = useToolState()
  const [copied, setCopied] = useState(false)
  const [lastOperation, setLastOperation] = useState<string | null>(null)

  // 执行清洗操作
  const handleClean = useCallback((operation: CleanOperation) => {
    const result = operation.operation(state.input)
    actions.setOutput(result)
    setLastOperation(operation.name)
  }, [state.input, actions])

  // 复制结果
  const handleCopy = useCallback(async () => {
    if (state.output) {
      try {
        await navigator.clipboard.writeText(state.output)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      } catch (err) {
        console.error('复制失败:', err)
      }
    }
  }, [state.output])

  // 重置
  const handleReset = useCallback(() => {
    actions.setInput('')
    actions.setOutput('')
    setLastOperation(null)
  }, [actions])

  // 使用结果作为新输入
  const handleUseAsInput = useCallback(() => {
    actions.setInput(state.output)
    actions.setOutput('')
    setLastOperation(null)
  }, [state.output, actions])

  const handleInputChange = useCallback((value: string) => {
    actions.setInput(value)
    if (state.output) {
      actions.setOutput('')
    }
  }, [actions, state.output])

  return (
    <ToolLayout meta={meta} showRelated={true}>
      <ToolIO
        inputLabel="输入文本"
        inputPlaceholder="请输入或粘贴要清洗的文本..."
        inputValue={state.input}
        onInputChange={handleInputChange}
        outputLabel="清洗结果"
        outputPlaceholder="点击下方按钮执行清洗操作..."
        outputValue={state.output}
        showCopyButton={false}
        minHeight="150px"
        maxHeight="300px"
      />

      {/* 操作按钮区 */}
      <Card className="mt-4">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Eraser className="h-4 w-4" />
              清洗操作
            </h3>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                disabled={!state.input && !state.output}
              >
                <RotateCcw className="h-4 w-4 mr-1" />
                重置
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {cleanOperations.map((op) => (
              <Button
                key={op.id}
                variant="outline"
                size="sm"
                onClick={() => handleClean(op)}
                disabled={!state.input}
                className="h-auto py-2 px-3 flex flex-col items-start"
                title={op.description}
              >
                <span className="font-medium">{op.name}</span>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 结果操作区 */}
      {state.output && (
        <Card className="mt-4">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                {lastOperation && (
                  <span className="text-green-600 dark:text-green-400">
                    ✓ 已执行: {lastOperation}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleUseAsInput}
                >
                  <ArrowRight className="h-4 w-4 mr-1" />
                  继续清洗
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleCopy}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 mr-1" />
                      已复制
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 mr-1" />
                      复制结果
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 使用说明 */}
      <Card className="mt-4">
        <CardContent className="p-4">
          <h3 className="text-sm font-medium mb-2">使用说明</h3>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• 点击清洗按钮立即执行对应操作，结果显示在下方输出区</li>
            <li>• 点击"继续清洗"可将当前结果作为新输入继续处理</li>
            <li>• 多个清洗操作可以连续执行，实现组合清洗效果</li>
            <li>• <strong>去除首尾空格</strong>：删除文本开头和结尾的空白字符</li>
            <li>• <strong>去除所有空格</strong>：删除文本中所有空格、制表符、换行等空白字符</li>
            <li>• <strong>去除空行</strong>：删除所有完全空白的行</li>
            <li>• <strong>去除重复空行</strong>：将连续多个空行合并为一个空行</li>
            <li>• <strong>去除重复字符</strong>：将连续重复的字符保留一个</li>
            <li>• <strong>转换为半角</strong>：将全角数字、字母、标点转换为半角形式</li>
            <li>• <strong>转换为全角</strong>：将半角数字、字母、标点转换为全角形式</li>
            <li>• <strong>去除HTML标签</strong>：删除所有HTML/XML标签，只保留文本内容</li>
            <li>• <strong>去除特殊字符</strong>：只保留中文、英文、数字和常用标点符号</li>
            <li>• <strong>英文大小写转换</strong>：转换、转小写、首字母大写</li>
          </ul>
        </CardContent>
      </Card>
    </ToolLayout>
  )
}

export default TextCleanTool