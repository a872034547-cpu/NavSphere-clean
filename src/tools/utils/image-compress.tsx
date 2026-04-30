/**
 * 图片压缩工具
 */

'use client'

import React, { useCallback, useState, useRef } from 'react'
import { Image, Download, Upload, Settings, RefreshCw } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Card, CardContent } from '@/registry/new-york/ui/card'
import { Slider } from '@/registry/new-york/ui/slider'
import { Input } from '@/registry/new-york/ui/input'
import { Label } from '@/registry/new-york/ui/label'
import { ToolLayout, ToolIO, type ToolMeta } from '../core'
import { useToolState } from '../hooks'

const meta: ToolMeta = {
  id: 'image-compress',
  name: '图片压缩',
  description: '在线压缩图片，支持调整质量和尺寸',
  category: 'generate',
  keywords: ['图片压缩', '压缩', '图片', 'image', 'compress'],
  icon: '🖼️',
  inputType: 'file',
  outputType: 'download',
  features: [
    '支持 JPG/PNG/WebP 格式',
    '可调整压缩质量',
    '可调整输出尺寸',
    '显示压缩前后大小对比',
    '本地处理，不上传服务器'
  ],
  relatedTools: ['image-crop']
}

interface ImageInfo {
  file: File
  name: string
  type: string
  size: number
  width: number
  height: number
  dataUrl: string
}

interface CompressedInfo {
  blob: Blob | null
  size: number
  width: number
  height: number
  dataUrl: string | null
}

export function ImageCompressTool() {
  const { state, actions } = useToolState()
  const [originalImage, setOriginalImage] = useState<ImageInfo | null>(null)
  const [compressedImage, setCompressedImage] = useState<CompressedInfo>({
    blob: null,
    size: 0,
    width: 0,
    height: 0,
    dataUrl: null
  })
  const [quality, setQuality] = useState(80)
  const [outputWidth, setOutputWidth] = useState<number | ''>('')
  const [outputHeight, setOutputHeight] = useState<number | ''>('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // 格式化文件大小
  const formatSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  // 计算压缩比例
  const getCompressionRatio = (): string => {
    if (!originalImage || compressedImage.size === 0) return '0%'
    const ratio = ((1 - compressedImage.size / originalImage.size) * 100).toFixed(1)
    return `${ratio}%`
  }

  // 处理图片文件
  const processImage = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      actions.setError('请选择有效的图片文件')
      return
    }

    setIsProcessing(true)
    actions.setError(null)

    try {
      const reader = new FileReader()
      reader.onload = async (e) => {
        const dataUrl = e.target?.result as string
        const img = new window.Image()
        
        img.onload = async () => {
          const imageInfo: ImageInfo = {
            file,
            name: file.name,
            type: file.type,
            size: file.size,
            width: img.width,
            height: img.height,
            dataUrl
          }
          
          setOriginalImage(imageInfo)
          setOutputWidth(img.width)
          setOutputHeight(img.height)
          
          // 自动压缩
          await compressImage(imageInfo, quality, img.width, img.height)
          setIsProcessing(false)
        }
        
        img.onerror = () => {
          actions.setError('图片加载失败')
          setIsProcessing(false)
        }
        
        img.src = dataUrl
      }
      
      reader.onerror = () => {
        actions.setError('文件读取失败')
        setIsProcessing(false)
      }
      
      reader.readAsDataURL(file)
    } catch (err) {
      actions.setError('处理图片时发生错误')
      setIsProcessing(false)
    }
  }, [quality, actions])

  // 压缩图片
  const compressImage = useCallback(async (
    imageInfo: ImageInfo,
    qualityValue: number,
    targetWidth: number,
    targetHeight: number
  ) => {
    if (!imageInfo) return

    setIsProcessing(true)
    actions.setError(null)

    try {
      const canvas = canvasRef.current || document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      
      if (!ctx) {
        throw new Error('无法创建 Canvas 上下文')
      }

      // 创建图片对象
      const img = new window.Image()
      img.src = imageInfo.dataUrl
      
      await new Promise<void>((resolve, reject) => {
        if (img.complete) {
          resolve()
        } else {
          img.onload = () => resolve()
          img.onerror = () => reject(new Error('图片加载失败'))
        }
      })

      // 设置输出尺寸
      const width = targetWidth || img.width
      const height = targetHeight || img.height
      
      canvas.width = width
      canvas.height = height

      // 绘制图片
      ctx.drawImage(img, 0, 0, width, height)

      // 转换为 Blob
      const outputType = imageInfo.type === 'image/png' ? 'image/png' : 'image/jpeg'
      const quality = outputType === 'image/png' ? undefined : qualityValue / 100

      canvas.toBlob(
        (blob) => {
          if (blob) {
            const dataUrl = URL.createObjectURL(blob)
            setCompressedImage({
              blob,
              size: blob.size,
              width,
              height,
              dataUrl
            })
          } else {
            actions.setError('压缩失败')
          }
          setIsProcessing(false)
        },
        outputType,
        quality
      )
    } catch (err) {
      actions.setError('压缩过程中发生错误')
      setIsProcessing(false)
    }
  }, [actions])

  // 重新压缩
  const handleRecompress = useCallback(() => {
    if (originalImage) {
      const width = typeof outputWidth === 'number' ? outputWidth : originalImage.width
      const height = typeof outputHeight === 'number' ? outputHeight : originalImage.height
      compressImage(originalImage, quality, width, height)
    }
  }, [originalImage, quality, outputWidth, outputHeight, compressImage])

  // 下载压缩后的图片
  const handleDownload = useCallback(() => {
    if (!compressedImage.blob || !originalImage) return

    const url = URL.createObjectURL(compressedImage.blob)
    const a = document.createElement('a')
    a.href = url
    const ext = originalImage.type === 'image/png' ? '.png' : '.jpg'
    a.download = originalImage.name.replace(/\.[^.]+$/, '') + '_compressed' + ext
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [compressedImage.blob, originalImage])

  // 文件选择处理
  const handleFileSelect = useCallback((file: File) => {
    processImage(file)
  }, [processImage])

  // 拖拽处理
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      processImage(file)
    }
  }, [processImage])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  // 重置
  const handleReset = useCallback(() => {
    setOriginalImage(null)
    setCompressedImage({
      blob: null,
      size: 0,
      width: 0,
      height: 0,
      dataUrl: null
    })
    setQuality(80)
    setOutputWidth('')
    setOutputHeight('')
    actions.setError(null)
    actions.setInput('')
    actions.setOutput('')
  }, [actions])

  // 尺寸变化处理
  const handleWidthChange = useCallback((value: string) => {
    const num = parseInt(value)
    setOutputWidth(isNaN(num) ? '' : num)
  }, [])

  const handleHeightChange = useCallback((value: string) => {
    const num = parseInt(value)
    setOutputHeight(isNaN(num) ? '' : num)
  }, [])

  // 保持宽高比
  const handleWidthBlur = useCallback(() => {
    if (originalImage && typeof outputWidth === 'number' && outputWidth > 0) {
      const ratio = originalImage.height / originalImage.width
      setOutputHeight(Math.round(outputWidth * ratio))
    }
  }, [originalImage, outputWidth])

  const handleHeightBlur = useCallback(() => {
    if (originalImage && typeof outputHeight === 'number' && outputHeight > 0) {
      const ratio = originalImage.width / originalImage.height
      setOutputWidth(Math.round(outputHeight * ratio))
    }
  }, [originalImage, outputHeight])

  return (
    <ToolLayout meta={meta}>
      <div className="space-y-6">
        {/* 上传区域 */}
        {!originalImage ? (
          <div
            className={`
              border-2 border-dashed rounded-lg p-12 text-center cursor-pointer
              transition-colors duration-200
              ${isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'}
            `}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) processImage(file)
              }}
            />
            <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-lg font-medium mb-2">拖拽图片到此处或点击上传</p>
            <p className="text-sm text-muted-foreground">支持 JPG、PNG、WebP 格式</p>
          </div>
        ) : (
          <>
            {/* 压缩设置 */}
            <Card>
              <CardContent className="pt-6 space-y-6">
                {/* 质量滑块 */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="flex items-center gap-2">
                      <Settings className="h-4 w-4" />
                      压缩质量
                    </Label>
                    <span className="text-sm font-medium">{quality}%</span>
                  </div>
                  <Slider
                    value={[quality]}
                    onValueChange={(value) => setQuality(value[0])}
                    min={1}
                    max={100}
                    step={1}
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground">
                    质量越高，图片越清晰，文件越大
                  </p>
                </div>

                {/* 尺寸设置 */}
                <div className="space-y-3">
                  <Label>输出尺寸</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="width" className="text-xs text-muted-foreground">宽度 (px)</Label>
                      <Input
                        id="width"
                        type="number"
                        value={outputWidth}
                        onChange={(e) => handleWidthChange(e.target.value)}
                        onBlur={handleWidthBlur}
                        placeholder="宽度"
                        min={1}
                        max={10000}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="height" className="text-xs text-muted-foreground">高度 (px)</Label>
                      <Input
                        id="height"
                        type="number"
                        value={outputHeight}
                        onChange={(e) => handleHeightChange(e.target.value)}
                        onBlur={handleHeightBlur}
                        placeholder="高度"
                        min={1}
                        max={10000}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    原始尺寸: {originalImage.width} x {originalImage.height} px
                  </p>
                </div>

                {/* 操作按钮 */}
                <div className="flex gap-2">
                  <Button
                    onClick={handleRecompress}
                    disabled={isProcessing}
                    className="flex-1"
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        压缩中...
                      </>
                    ) : (
                      <>
                        <Image className="mr-2 h-4 w-4" />
                        重新压缩
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleReset}
                  >
                    重置
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* 图片对比 */}
            <div className="grid md:grid-cols-2 gap-4">
              {/* 原始图片 */}
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="font-semibold">原始图片</Label>
                      <span className="text-sm text-muted-foreground">
                        {formatSize(originalImage.size)}
                      </span>
                    </div>
                    <div className="aspect-video bg-muted rounded-lg overflow-hidden flex items-center justify-center">
                      <img
                        src={originalImage.dataUrl}
                        alt="原始图片"
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>文件名: {originalImage.name}</p>
                      <p>尺寸: {originalImage.width} x {originalImage.height} px</p>
                      <p>格式: {originalImage.type.split('/')[1].toUpperCase()}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* 压缩后图片 */}
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="font-semibold">压缩后图片</Label>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">
                          {formatSize(compressedImage.size)}
                        </span>
                        {compressedImage.size > 0 && (
                          <span className={`text-xs px-2 py-0.5 rounded ${
                            compressedImage.size < originalImage.size
                              ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                              : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                          }`}>
                            {getCompressionRatio()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="aspect-video bg-muted rounded-lg overflow-hidden flex items-center justify-center">
                      {compressedImage.dataUrl ? (
                        <img
                          src={compressedImage.dataUrl}
                          alt="压缩后图片"
                          className="max-w-full max-h-full object-contain"
                        />
                      ) : (
                        <div className="text-muted-foreground text-sm">
                          等待压缩...
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>尺寸: {compressedImage.width} x {compressedImage.height} px</p>
                      <p>质量: {quality}%</p>
                    </div>
                    <Button
                      onClick={handleDownload}
                      disabled={!compressedImage.blob || isProcessing}
                      className="w-full"
                    >
                      <Download className="mr-2 h-4 w-4" />
                      下载压缩图片
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* 大小对比统计 */}
            {compressedImage.size > 0 && (
              <Card className="bg-muted/50">
                <CardContent className="pt-6">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold">{formatSize(originalImage.size)}</p>
                      <p className="text-sm text-muted-foreground">原始大小</p>
                    </div>
                    <div>
                      <p className={`text-2xl font-bold ${
                        compressedImage.size < originalImage.size
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {formatSize(compressedImage.size)}
                      </p>
                      <p className="text-sm text-muted-foreground">压缩后大小</p>
                    </div>
                    <div>
                      <p className={`text-2xl font-bold ${
                        compressedImage.size < originalImage.size
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {getCompressionRatio()}
                      </p>
                      <p className="text-sm text-muted-foreground">压缩比例</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}

        {/* 错误提示 */}
        {state.error && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
          </div>
        )}
      </div>

      {/* 隐藏的 Canvas */}
      <canvas ref={canvasRef} className="hidden" />
    </ToolLayout>
  )
}

export default ImageCompressTool