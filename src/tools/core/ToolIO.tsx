/**
 * 工具输入输出组件
 */

'use client'

import React, { useCallback, useRef } from 'react'
import { Copy, Clipboard, Trash2, Upload, Download, RefreshCw } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Textarea } from '@/registry/new-york/ui/textarea'
import { Label } from '@/registry/new-york/ui/label'
import { useClipboard } from '../hooks/useClipboard'

export interface ToolIOProps {
  // 输入相关
  inputLabel?: string
  inputPlaceholder?: string
  inputValue: string
  onInputChange: (value: string) => void
  inputReadOnly?: boolean
  
  // 输出相关
  outputLabel?: string
  outputPlaceholder?: string
  outputValue: string
  outputReadOnly?: boolean
  
  // 文件相关
  acceptFile?: boolean
  acceptedFileTypes?: string
  onFileSelect?: (file: File) => void
  onDownload?: () => void
  downloadFilename?: string
  
  // 操作按钮
  showClearButton?: boolean
  showPasteButton?: boolean
  showCopyButton?: boolean
  showDownloadButton?: boolean
  
  // 状态
  isProcessing?: boolean
  error?: string | null
  
  // 布局
  layout?: 'vertical' | 'horizontal'
  minHeight?: string
  maxHeight?: string
}

export function ToolIO({
  inputLabel = '输入',
  inputPlaceholder = '请输入内容...',
  inputValue,
  onInputChange,
  inputReadOnly = false,
  
  outputLabel = '输出',
  outputPlaceholder = '结果将显示在这里...',
  outputValue,
  outputReadOnly = true,
  
  acceptFile = false,
  acceptedFileTypes = '*',
  onFileSelect,
  onDownload,
  downloadFilename = 'output.txt',
  
  showClearButton = true,
  showPasteButton = true,
  showCopyButton = true,
  showDownloadButton = false,
  
  isProcessing = false,
  error = null,
  
  layout = 'vertical',
  minHeight = '200px',
  maxHeight = '400px'
}: ToolIOProps) {
  const { copy } = useClipboard()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText()
      onInputChange(text)
    } catch (err) {
      console.error('Failed to paste:', err)
    }
  }, [onInputChange])

  const handleClear = useCallback(() => {
    onInputChange('')
  }, [onInputChange])

  const handleCopy = useCallback(() => {
    if (outputValue) {
      copy(outputValue)
    }
  }, [outputValue, copy])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && onFileSelect) {
      onFileSelect(file)
    }
  }, [onFileSelect])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file && onFileSelect) {
      onFileSelect(file)
    }
  }, [onFileSelect])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
  }, [])

  return (
    <div className={`grid gap-4 ${layout === 'horizontal' ? 'lg:grid-cols-2' : ''}`}>
      {/* 输入区域 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>{inputLabel}</Label>
          <div className="flex gap-1">
            {showPasteButton && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handlePaste}
                disabled={inputReadOnly}
              >
                <Clipboard className="mr-1 h-3 w-3" />
                粘贴
              </Button>
            )}
            {showClearButton && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClear}
                disabled={!inputValue || inputReadOnly}
              >
                <Trash2 className="mr-1 h-3 w-3" />
                清空
              </Button>
            )}
            {acceptFile && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="mr-1 h-3 w-3" />
                  上传
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={acceptedFileTypes}
                  onChange={handleFileChange}
                  className="hidden"
                />
              </>
            )}
          </div>
        </div>
        <div
          className="relative"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          <Textarea
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder={inputPlaceholder}
            readOnly={inputReadOnly}
            className={`resize-none ${acceptFile ? 'border-dashed' : ''}`}
            style={{ minHeight, maxHeight }}
          />
          {acceptFile && !inputValue && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-muted-foreground">
              <p>拖拽文件到此处或点击上传按钮</p>
            </div>
          )}
        </div>
      </div>

      {/* 输出区域 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>{outputLabel}</Label>
          <div className="flex gap-1">
            {showCopyButton && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                disabled={!outputValue}
              >
                <Copy className="mr-1 h-3 w-3" />
                复制
              </Button>
            )}
            {showDownloadButton && onDownload && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onDownload}
                disabled={!outputValue}
              >
                <Download className="mr-1 h-3 w-3" />
                下载
              </Button>
            )}
          </div>
        </div>
        <Textarea
          value={error ? `错误: ${error}` : outputValue}
          placeholder={outputPlaceholder}
          readOnly={outputReadOnly}
          className={`resize-none ${error ? 'border-destructive text-destructive' : ''}`}
          style={{ minHeight, maxHeight }}
        />
        {isProcessing && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <RefreshCw className="h-4 w-4 animate-spin" />
            处理中...
          </div>
        )}
      </div>
    </div>
  )
}

export default ToolIO