/**
 * 图片裁剪工具
 */

'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { Crop, Download, Upload, Move, Check, X } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Card, CardContent } from '@/registry/new-york/ui/card'
import { Label } from '@/registry/new-york/ui/label'
import { Input } from '@/registry/new-york/ui/input'
import { ToolLayout, type ToolMeta } from '../core'

const meta: ToolMeta = {
  id: 'image-crop',
  name: '图片裁剪',
  description: '在线裁剪图片，支持自定义裁剪区域和预设比例',
  category: 'generate',
  keywords: ['图片裁剪', '裁剪', 'crop', '图片', '剪切'],
  icon: '✂️',
  inputType: 'file',
  outputType: 'download',
  features: [
    '支持 JPG/PNG/WebP 格式',
    '自定义裁剪区域',
    '预设比例选择（自由、1:1、4:3、16:9）',
    '实时预览裁剪效果',
    '本地处理，不上传服务器'
  ],
  relatedTools: ['image-compress']
}

// 预设比例
const ASPECT_RATIOS = [
  { id: 'free', name: '自由', ratio: null },
  { id: '1:1', name: '1:1', ratio: 1 },
  { id: '4:3', name: '4:3', ratio: 4 / 3 },
  { id: '3:4', name: '3:4', ratio: 3 / 4 },
  { id: '16:9', name: '16:9', ratio: 16 / 9 },
  { id: '9:16', name: '9:16', ratio: 9 / 16 }
]

export function ImageCropTool() {
  const [image, setImage] = useState<string | null>(null)
  const [imageName, setImageName] = useState('')
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 })
  const [cropArea, setCropArea] = useState({ x: 0, y: 0, width: 200, height: 200 })
  const [aspectRatio, setAspectRatio] = useState<string>('free')
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [isResizing, setIsResizing] = useState(false)
  const [resizeHandle, setResizeHandle] = useState<string | null>(null)
  
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 处理文件上传
  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('请上传图片文件')
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string
      setImage(dataUrl)
      setImageName(file.name)
      
      // 获取图片尺寸
      const img = new Image()
      img.onload = () => {
        setImageSize({ width: img.width, height: img.height })
        // 初始化裁剪区域为图片中心
        const cropWidth = Math.min(200, img.width * 0.5)
        const cropHeight = Math.min(200, img.height * 0.5)
        setCropArea({
          x: (img.width - cropWidth) / 2,
          y: (img.height - cropHeight) / 2,
          width: cropWidth,
          height: cropHeight
        })
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  }, [])

  // 处理拖放
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (event) => {
        setImage(event.target?.result as string)
        setImageName(file.name)
      }
      reader.readAsDataURL(file)
    }
  }, [])

  // 处理比例变化
  const handleRatioChange = useCallback((ratioId: string) => {
    setAspectRatio(ratioId)
    const ratio = ASPECT_RATIOS.find(r => r.id === ratioId)?.ratio
    if (ratio && imageRef.current) {
      // 保持裁剪区域中心不变，调整宽高以符合比例
      const centerX = cropArea.x + cropArea.width / 2
      const centerY = cropArea.y + cropArea.height / 2
      let newWidth = cropArea.width
      let newHeight = cropArea.width / ratio
      
      // 确保不超出图片边界
      if (newHeight > imageSize.height) {
        newHeight = imageSize.height
        newWidth = newHeight * ratio
      }
      if (newWidth > imageSize.width) {
        newWidth = imageSize.width
        newHeight = newWidth / ratio
      }
      
      setCropArea(prev => ({
        ...prev,
        width: newWidth,
        height: newHeight,
        x: Math.max(0, Math.min(centerX - newWidth / 2, imageSize.width - newWidth)),
        y: Math.max(0, Math.min(centerY - newHeight / 2, imageSize.height - newHeight))
      }))
    }
  }, [cropArea, imageSize])

  // 鼠标事件处理
  const handleMouseDown = useCallback((e: React.MouseEvent, handle?: string) => {
    e.preventDefault()
    if (handle) {
      setIsResizing(true)
      setResizeHandle(handle)
    } else {
      setIsDragging(true)
    }
    setDragStart({ x: e.clientX, y: e.clientY })
  }, [])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging && !isResizing) return
    
    const dx = e.clientX - dragStart.x
    const dy = e.clientY - dragStart.y
    
    if (isDragging) {
      setCropArea(prev => ({
        ...prev,
        x: Math.max(0, Math.min(prev.x + dx, imageSize.width - prev.width)),
        y: Math.max(0, Math.min(prev.y + dy, imageSize.height - prev.height))
      }))
    } else if (isResizing && resizeHandle) {
      const ratio = ASPECT_RATIOS.find(r => r.id === aspectRatio)?.ratio
      
      setCropArea(prev => {
        let newWidth = prev.width
        let newHeight = prev.height
        let newX = prev.x
        let newY = prev.y
        
        if (resizeHandle.includes('e')) {
          newWidth = Math.max(50, Math.min(prev.width + dx, imageSize.width - prev.x))
        }
        if (resizeHandle.includes('w')) {
          const delta = Math.min(dx, prev.width - 50)
          newWidth = prev.width - delta
          newX = prev.x + delta
        }
        if (resizeHandle.includes('s')) {
          newHeight = Math.max(50, Math.min(prev.height + dy, imageSize.height - prev.y))
        }
        if (resizeHandle.includes('n')) {
          const delta = Math.min(dy, prev.height - 50)
          newHeight = prev.height - delta
          newY = prev.y + delta
        }
        
        // 应用比例约束
        if (ratio) {
          if (resizeHandle.includes('e') || resizeHandle.includes('w')) {
            newHeight = newWidth / ratio
          } else {
            newWidth = newHeight * ratio
          }
        }
        
        return {
          x: Math.max(0, newX),
          y: Math.max(0, newY),
          width: Math.min(newWidth, imageSize.width - newX),
          height: Math.min(newHeight, imageSize.height - newY)
        }
      })
    }
    
    setDragStart({ x: e.clientX, y: e.clientY })
  }, [isDragging, isResizing, dragStart, imageSize, resizeHandle, aspectRatio])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    setIsResizing(false)
    setResizeHandle(null)
  }, [])

  // 执行裁剪
  const handleCrop = useCallback(() => {
    if (!image || !canvasRef.current) return
    
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    canvas.width = cropArea.width
    canvas.height = cropArea.height
    
    const img = new Image()
    img.onload = () => {
      ctx.drawImage(
        img,
        cropArea.x, cropArea.y, cropArea.width, cropArea.height,
        0, 0, cropArea.width, cropArea.height
      )
    }
    img.src = image
  }, [image, cropArea])

  // 下载裁剪后的图片
  const handleDownload = useCallback(() => {
    if (!canvasRef.current) return
    
    handleCrop()
    
    setTimeout(() => {
      const link = document.createElement('a')
      link.download = `cropped_${imageName}`
      link.href = canvasRef.current!.toDataURL('image/png')
      link.click()
    }, 100)
  }, [handleCrop, imageName])

  // 重置
  const handleReset = useCallback(() => {
    setImage(null)
    setImageName('')
    setCropArea({ x: 0, y: 0, width: 200, height: 200 })
    setAspectRatio('free')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [])

  return (
    <ToolLayout meta={meta} showRelated={false}>
      <div className="space-y-6">
        {/* 上传区域 */}
        {!image && (
          <div
            className="border-2 border-dashed rounded-lg p-12 text-center cursor-pointer hover:border-primary transition-colors"
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-lg font-medium mb-2">点击或拖拽上传图片</p>
            <p className="text-sm text-muted-foreground">支持 JPG、PNG、WebP 格式</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
            />
          </div>
        )}

        {/* 编辑区域 */}
        {image && (
          <div className="space-y-4">
            {/* 工具栏 */}
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <Label className="text-sm">比例：</Label>
                <div className="flex gap-1">
                  {ASPECT_RATIOS.map(ratio => (
                    <Button
                      key={ratio.id}
                      variant={aspectRatio === ratio.id ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleRatioChange(ratio.id)}
                    >
                      {ratio.name}
                    </Button>
                  ))}
                </div>
              </div>
              
              <div className="flex items-center gap-2 ml-auto">
                <Button variant="outline" size="sm" onClick={handleReset}>
                  <X className="w-4 h-4 mr-2" />
                  重新选择
                </Button>
                <Button size="sm" onClick={handleDownload}>
                  <Download className="w-4 h-4 mr-2" />
                  下载裁剪图片
                </Button>
              </div>
            </div>

            {/* 裁剪区域 */}
            <Card>
              <CardContent className="p-4">
                <div
                  ref={containerRef}
                  className="relative overflow-hidden bg-gray-100 rounded-lg"
                  style={{ maxHeight: '500px' }}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                >
                  <img
                    ref={imageRef}
                    src={image}
                    alt="原图"
                    className="max-w-full h-auto"
                    style={{ maxHeight: '500px', objectFit: 'contain' }}
                  />
                  
                  {/* 裁剪框 */}
                  <div
                    className="absolute border-2 border-white bg-black/20 cursor-move"
                    style={{
                      left: `${(cropArea.x / imageSize.width) * 100}%`,
                      top: `${(cropArea.y / imageSize.height) * 100}%`,
                      width: `${(cropArea.width / imageSize.width) * 100}%`,
                      height: `${(cropArea.height / imageSize.height) * 100}%`
                    }}
                    onMouseDown={(e) => handleMouseDown(e)}
                  >
                    {/* 调整手柄 */}
                    <div className="absolute -top-1 -left-1 w-3 h-3 bg-white border border-gray-400 cursor-nw-resize"
                      onMouseDown={(e) => handleMouseDown(e, 'nw')} />
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-white border border-gray-400 cursor-ne-resize"
                      onMouseDown={(e) => handleMouseDown(e, 'ne')} />
                    <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-white border border-gray-400 cursor-sw-resize"
                      onMouseDown={(e) => handleMouseDown(e, 'sw')} />
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-white border border-gray-400 cursor-se-resize"
                      onMouseDown={(e) => handleMouseDown(e, 'se')} />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 参数显示 */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <Label className="text-xs text-muted-foreground">X 坐标</Label>
                <Input
                  type="number"
                  value={Math.round(cropArea.x)}
                  onChange={(e) => setCropArea(prev => ({ ...prev, x: Number(e.target.value) }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Y 坐标</Label>
                <Input
                  type="number"
                  value={Math.round(cropArea.y)}
                  onChange={(e) => setCropArea(prev => ({ ...prev, y: Number(e.target.value) }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">宽度</Label>
                <Input
                  type="number"
                  value={Math.round(cropArea.width)}
                  onChange={(e) => setCropArea(prev => ({ ...prev, width: Number(e.target.value) }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">高度</Label>
                <Input
                  type="number"
                  value={Math.round(cropArea.height)}
                  onChange={(e) => setCropArea(prev => ({ ...prev, height: Number(e.target.value) }))}
                  className="mt-1"
                />
              </div>
            </div>

            {/* 隐藏的 Canvas */}
            <canvas ref={canvasRef} className="hidden" />
          </div>
        )}
      </div>
    </ToolLayout>
  )
}