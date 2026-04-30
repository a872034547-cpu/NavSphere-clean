/**
 * 字数统计工具
 */

'use client'

import React, { useCallback, useEffect } from 'react'
import { FileText, Hash, Type, AlignLeft } from 'lucide-react'
import { Card, CardContent } from '@/registry/new-york/ui/card'
import { ToolLayout, ToolIO, type ToolMeta } from '../core'
import { useToolState } from '../hooks'

const meta: ToolMeta = {
  id: 'word-count',
  name: '字数统计',
  description: '在线统计文本字符数、单词数、行数、段落数',
  category: 'text',
  keywords: ['字数统计', '字符数', '单词数', '行数', '字数', 'count'],
  icon: '📝',
  inputType: 'text',
  outputType: 'preview',
  features: [
    '统计字符数（含/不含空格）',
    '统计单词数',
    '统计行数',
    '统计段落数',
    '实时统计'
  ],
  relatedTools: ['json-formatter']
}

interface Statistics {
  chars: number
  charsNoSpace: number
  words: number
  lines: number
  paragraphs: number
  chineseChars: number
  englishWords: number
}

function calculateStats(text: string): Statistics {
  const chars = text.length
  const charsNoSpace = text.replace(/\s/g, '').length
  
  // 统计中文字符
  const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length
  
  // 统计英文单词
  const englishWords = (text.match(/[a-zA-Z]+/g) || []).length
  
  // 总单词数 = 中文字符 + 英文单词
  const words = chineseChars + englishWords
  
  // 统计行数
  const lines = text ? text.split('\n').length : 0
  
  // 统计段落数（非空行）
  const paragraphs = text ? text.split(/\n\s*\n/).filter(p => p.trim()).length : 0

  return {
    chars,
    charsNoSpace,
    words,
    lines,
    paragraphs,
    chineseChars,
    englishWords
  }
}

export function WordCountTool() {
  const { state, actions } = useToolState()
  const stats = calculateStats(state.input)

  useEffect(() => {
    // 实时更新输出
    actions.setOutput(JSON.stringify(stats, null, 2))
  }, [state.input, stats, actions])

  const handleInputChange = useCallback((value: string) => {
    actions.setInput(value)
  }, [actions])

  return (
    <ToolLayout meta={meta} showRelated={false}>
      <ToolIO
        inputLabel="输入文本"
        inputPlaceholder="请输入或粘贴要统计的文本..."
        inputValue={state.input}
        onInputChange={handleInputChange}
        outputLabel="统计结果"
        outputPlaceholder=""
        outputValue=""
        showCopyButton={false}
        minHeight="200px"
        maxHeight="400px"
      />

      {/* 统计结果卡片 */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-4">
            <Type className="mb-2 h-8 w-8 text-primary" />
            <span className="text-3xl font-bold">{stats.chars}</span>
            <span className="text-sm text-muted-foreground">总字符</span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col items-center justify-center p-4">
            <Hash className="mb-2 h-8 w-8 text-blue-500" />
            <span className="text-3xl font-bold">{stats.charsNoSpace}</span>
            <span className="text-sm text-muted-foreground">字符(不含空格)</span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col items-center justify-center p-4">
            <FileText className="mb-2 h-8 w-8 text-green-500" />
            <span className="text-3xl font-bold">{stats.words}</span>
            <span className="text-sm text-muted-foreground">字/词数</span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col items-center justify-center p-4">
            <AlignLeft className="mb-2 h-8 w-8 text-orange-500" />
            <span className="text-3xl font-bold">{stats.lines}</span>
            <span className="text-sm text-muted-foreground">行数</span>
          </CardContent>
        </Card>
      </div>

      {/* 详细统计 */}
      <Card>
        <CardContent className="grid grid-cols-2 gap-4 py-4 md:grid-cols-4">
          <div className="text-center">
            <span className="text-2xl font-semibold">{stats.chineseChars}</span>
            <p className="text-sm text-muted-foreground">中文字符</p>
          </div>
          <div className="text-center">
            <span className="text-2xl font-semibold">{stats.englishWords}</span>
            <p className="text-sm text-muted-foreground">英文单词</p>
          </div>
          <div className="text-center">
            <span className="text-2xl font-semibold">{stats.paragraphs}</span>
            <p className="text-sm text-muted-foreground">段落数</p>
          </div>
          <div className="text-center">
            <span className="text-2xl font-semibold">
              {state.input ? (state.input.match(/\n/g) || []).length : 0}
            </span>
            <p className="text-sm text-muted-foreground">换行符</p>
          </div>
        </CardContent>
      </Card>
    </ToolLayout>
  )
}

export default WordCountTool