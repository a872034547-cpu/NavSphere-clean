/**
 * Markdown 编辑器
 */

'use client'

import React, { useState, useCallback, useMemo, useEffect } from 'react'
import { 
  FileText, Bold, Italic, List, ListOrdered, Link, Code, Quote, 
  Heading1, Heading2, Heading3, Download, RotateCcw, Eye, Edit2
} from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Card, CardContent } from '@/registry/new-york/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/registry/new-york/ui/tabs'
import { ToolLayout, type ToolMeta } from '../core'

const meta: ToolMeta = {
  id: 'markdown-editor',
  name: 'Markdown编辑器',
  description: '在线Markdown编辑器，支持实时预览和工具栏快捷操作',
  category: 'text',
  keywords: ['markdown', '编辑器', 'md', '预览', '实时'],
  icon: '📝',
  inputType: 'text',
  outputType: 'preview',
  features: [
    '实时预览',
    '工具栏快捷操作',
    '支持常用Markdown语法',
    '导出HTML',
    '本地保存草稿'
  ],
  relatedTools: ['word-count', 'text-clean']
}

// 简单的 Markdown 解析器
function parseMarkdown(text: string): string {
  let html = text

  // 转义HTML特殊字符
  html = html.replace(/&/g, '&')
  html = html.replace(/</g, '<')
  html = html.replace(/>/g, '>')

  // 代码块
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>')
  
  // 行内代码
  html = html.replace(/`([^`]+)`/g, '<code class="bg-gray-100 px-1 rounded">$1</code>')

  // 标题
  html = html.replace(/^### (.+)$/gm, '<h3 class="text-lg font-bold mt-4 mb-2">$1</h3>')
  html = html.replace(/^## (.+)$/gm, '<h2 class="text-xl font-bold mt-4 mb-2">$1</h2>')
  html = html.replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold mt-4 mb-2">$1</h1>')

  // 粗体和斜体
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>')
  html = html.replace(/___(.+?)___/g, '<strong><em>$1</em></strong>')
  html = html.replace(/__(.+?)__/g, '<strong>$1</strong>')
  html = html.replace(/_(.+?)_/g, '<em>$1</em>')

  // 链接
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-blue-600 hover:underline" target="_blank">$1</a>')

  // 图片
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="max-w-full h-auto rounded" />')

  // 引用
  html = html.replace(/^> (.+)$/gm, '<blockquote class="border-l-4 border-gray-300 pl-4 my-2 text-gray-600">$1</blockquote>')

  // 无序列表
  html = html.replace(/^- (.+)$/gm, '<li class="ml-4">• $1</li>')
  
  // 有序列表
  html = html.replace(/^\d+\. (.+)$/gm, '<li class="ml-4">$1</li>')

  // 水平线
  html = html.replace(/^---$/gm, '<hr class="my-4 border-gray-300" />')

  // 段落
  html = html.split('\n\n').map(para => {
    if (!para.trim()) return ''
    if (para.startsWith('<h') || para.startsWith('<pre') || para.startsWith('<blockquote') || para.startsWith('<hr') || para.startsWith('<li')) {
      return para
    }
    return `<p class="my-2">${para.replace(/\n/g, '<br />')}</p>`
  }).join('\n')

  return html
}

// 默认示例内容
const DEFAULT_CONTENT = `# Markdown 编辑器示例

这是一个简单的 **Markdown** 编辑器，支持实时预览。

## 功能特点

- 实时预览
- 工具栏快捷操作
- 支持常用语法
- 导出HTML

### 代码示例

\`\`\`javascript
function hello() {
  console.log("Hello, World!");
}
\`\`\`

行内代码：\`const x = 1\`

### 链接和引用

这是一个 [链接示例](https://example.com)

> 这是一段引用文字

---

**粗体** *斜体* ***粗斜体***

1. 有序列表项1
2. 有序列表项2
3. 有序列表项3
`

export function MarkdownEditorTool() {
  const [content, setContent] = useState('')
  const [viewMode, setViewMode] = useState<'split' | 'edit' | 'preview'>('split')

  // 从本地存储加载草稿
  useEffect(() => {
    const saved = localStorage.getItem('markdown_draft')
    if (saved) {
      setContent(saved)
    } else {
      setContent(DEFAULT_CONTENT)
    }
  }, [])

  // 保存草稿
  useEffect(() => {
    const timer = setTimeout(() => {
      localStorage.setItem('markdown_draft', content)
    }, 1000)
    return () => clearTimeout(timer)
  }, [content])

  // 解析后的HTML
  const html = useMemo(() => parseMarkdown(content), [content])

  // 插入Markdown语法
  const insertSyntax = useCallback((syntax: string, placeholder: string = '') => {
    const textarea = document.querySelector('textarea')
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selected = content.substring(start, end) || placeholder
    
    let newText = ''
    let newCursorPos = start

    switch (syntax) {
      case 'bold':
        newText = `**${selected}**`
        newCursorPos = start + 2
        break
      case 'italic':
        newText = `*${selected}*`
        newCursorPos = start + 1
        break
      case 'h1':
        newText = `# ${selected}`
        newCursorPos = start + 2
        break
      case 'h2':
        newText = `## ${selected}`
        newCursorPos = start + 3
        break
      case 'h3':
        newText = `### ${selected}`
        newCursorPos = start + 4
        break
      case 'link':
        newText = `[${selected}](url)`
        newCursorPos = start + selected.length + 3
        break
      case 'image':
        newText = `![${selected}](url)`
        newCursorPos = start + selected.length + 4
        break
      case 'code':
        newText = `\`${selected}\``
        newCursorPos = start + 1
        break
      case 'codeblock':
        newText = `\`\`\`\n${selected}\n\`\`\``
        newCursorPos = start + 4
        break
      case 'quote':
        newText = `> ${selected}`
        newCursorPos = start + 2
        break
      case 'ul':
        newText = `- ${selected}`
        newCursorPos = start + 2
        break
      case 'ol':
        newText = `1. ${selected}`
        newCursorPos = start + 3
        break
      case 'hr':
        newText = '\n---\n'
        newCursorPos = start + 5
        break
      default:
        newText = selected
    }

    const newContent = content.substring(0, start) + newText + content.substring(end)
    setContent(newContent)

    // 设置光标位置
    setTimeout(() => {
      textarea.focus()
      textarea.setSelectionRange(newCursorPos, newCursorPos + selected.length)
    }, 0)
  }, [content])

  // 导出HTML
  const handleExportHtml = useCallback(() => {
    const fullHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Markdown Export</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; line-height: 1.6; }
    pre { background: #f5f5f5; padding: 16px; border-radius: 8px; overflow-x: auto; }
    code { background: #f5f5f5; padding: 2px 6px; border-radius: 4px; }
    blockquote { border-left: 4px solid #ddd; padding-left: 16px; margin: 16px 0; color: #666; }
    img { max-width: 100%; height: auto; }
    a { color: #2563eb; }
  </style>
</head>
<body>
${html}
</body>
</html>`
    
    const blob = new Blob([fullHtml], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'markdown-export.html'
    link.click()
    URL.revokeObjectURL(url)
  }, [html])

  // 重置
  const handleReset = useCallback(() => {
    setContent(DEFAULT_CONTENT)
    localStorage.removeItem('markdown_draft')
  }, [])

  return (
    <ToolLayout meta={meta} showRelated={false}>
      <div className="space-y-4">
        {/* 工具栏 */}
        <div className="flex flex-wrap items-center gap-2 p-2 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-1 border-r pr-2">
            <Button variant="ghost" size="sm" onClick={() => insertSyntax('h1')} title="标题1">
              <Heading1 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertSyntax('h2')} title="标题2">
              <Heading2 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertSyntax('h3')} title="标题3">
              <Heading3 className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="flex items-center gap-1 border-r pr-2">
            <Button variant="ghost" size="sm" onClick={() => insertSyntax('bold')} title="粗体">
              <Bold className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertSyntax('italic')} title="斜体">
              <Italic className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="flex items-center gap-1 border-r pr-2">
            <Button variant="ghost" size="sm" onClick={() => insertSyntax('ul')} title="无序列表">
              <List className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertSyntax('ol')} title="有序列表">
              <ListOrdered className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="flex items-center gap-1 border-r pr-2">
            <Button variant="ghost" size="sm" onClick={() => insertSyntax('link', '链接文字')} title="链接">
              <Link className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertSyntax('code')} title="行内代码">
              <Code className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertSyntax('codeblock', '代码')} title="代码块">
              <FileText className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => insertSyntax('quote')} title="引用">
              <Quote className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="flex items-center gap-1 ml-auto">
            <Button variant="outline" size="sm" onClick={handleReset} title="重置">
              <RotateCcw className="w-4 h-4 mr-1" />
              重置
            </Button>
            <Button size="sm" onClick={handleExportHtml} title="导出HTML">
              <Download className="w-4 h-4 mr-1" />
              导出HTML
            </Button>
          </div>
        </div>

        {/* 视图切换 */}
        <div className="flex gap-2 mb-2">
          <Button
            variant={viewMode === 'split' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('split')}
          >
            分栏
          </Button>
          <Button
            variant={viewMode === 'edit' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('edit')}
          >
            <Edit2 className="w-4 h-4 mr-1" />
            编辑
          </Button>
          <Button
            variant={viewMode === 'preview' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('preview')}
          >
            <Eye className="w-4 h-4 mr-1" />
            预览
          </Button>
        </div>

        {/* 编辑器和预览 */}
        <div className={`grid gap-4 ${viewMode === 'split' ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {/* 编辑区 */}
          {(viewMode === 'split' || viewMode === 'edit') && (
            <Card>
              <CardContent className="p-0">
                <div className="p-2 bg-gray-100 border-b text-sm font-medium text-gray-600">
                  编辑
                </div>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full h-[500px] p-4 resize-none focus:outline-none font-mono text-sm"
                  placeholder="在此输入 Markdown 内容..."
                />
              </CardContent>
            </Card>
          )}

          {/* 预览区 */}
          {(viewMode === 'split' || viewMode === 'preview') && (
            <Card>
              <CardContent className="p-0">
                <div className="p-2 bg-gray-100 border-b text-sm font-medium text-gray-600">
                  预览
                </div>
                <div 
                  className="h-[500px] p-4 overflow-auto prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              </CardContent>
            </Card>
          )}
        </div>

        {/* 字数统计 */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>字符数：{content.length}</span>
          <span>行数：{content.split('\n').length}</span>
          <span>单词数：{(content.match(/[\u4e00-\u9fa5]/g) || []).length + (content.match(/[a-zA-Z]+/g) || []).length}</span>
        </div>
      </div>
    </ToolLayout>
  )
}