/**
 * 工具嵌入组件
 */

'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Maximize2, Minimize2, RefreshCw, ExternalLink, AlertTriangle, X } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/registry/new-york/ui/card'
import { Badge } from '@/registry/new-york/ui/badge'
import { Alert, AlertDescription } from '@/registry/new-york/ui/alert'
import { isUrlAllowed } from './whitelist'
import type { EmbeddedTool, EmbeddedToolState, IframeWhitelist } from './types'
import { DEFAULT_SANDBOX } from './types'

interface EmbeddedToolProps {
  tool: EmbeddedTool
  className?: string
  height?: number | string
  showControls?: boolean
  onClose?: () => void
}

export function EmbeddedToolComponent({
  tool,
  className = '',
  height = 600,
  showControls = true,
  onClose
}: EmbeddedToolProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [state, setState] = useState<EmbeddedToolState>({
    isLoading: true,
    error: null,
    isFullscreen: false
  })
  const [isAllowed, setIsAllowed] = useState(false)

  // 检查 URL 是否允许嵌入
  useEffect(() => {
    const allowed = isUrlAllowed(tool.url) || tool.allowedDomains.some(d => {
      try {
        const url = new URL(tool.url)
        return url.hostname === d || url.hostname.endsWith('.' + d)
      } catch {
        return false
      }
    })
    setIsAllowed(allowed)
  }, [tool.url, tool.allowedDomains])

  // iframe 加载完成
  const handleLoad = useCallback(() => {
    setState(prev => ({
      ...prev,
      isLoading: false,
      lastLoaded: new Date().toISOString()
    }))
  }, [])

  // iframe 加载错误
  const handleError = useCallback(() => {
    setState(prev => ({
      ...prev,
      isLoading: false,
      error: '工具加载失败，可能是由于网络问题或嵌入限制'
    }))
  }, [])

  // 刷新 iframe
  const handleRefresh = useCallback(() => {
    if (iframeRef.current) {
      setState(prev => ({ ...prev, isLoading: true, error: null }))
      iframeRef.current.src = tool.url
    }
  }, [tool.url])

  // 切换全屏
  const toggleFullscreen = useCallback(() => {
    setState(prev => ({ ...prev, isFullscreen: !prev.isFullscreen }))
  }, [])

  // 在新窗口打开
  const openInNewTab = useCallback(() => {
    window.open(tool.url, '_blank', 'noopener,noreferrer')
  }, [tool.url])

  // 不允许嵌入
  if (!isAllowed) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {tool.name}
            <Badge variant="secondary">{tool.category}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              此工具不允许嵌入。出于安全考虑，只有白名单中的工具才能嵌入显示。
            </AlertDescription>
          </Alert>
          <Button className="mt-4" onClick={openInNewTab}>
            <ExternalLink className="w-4 h-4 mr-2" />
            在新窗口打开
          </Button>
        </CardContent>
      </Card>
    )
  }

  // 全屏模式
  if (state.isFullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-background">
        <div className="flex items-center justify-between p-2 border-b">
          <span className="font-medium">{tool.name}</span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={handleRefresh}>
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={toggleFullscreen}>
              <Minimize2 className="w-4 h-4" />
            </Button>
            {onClose && (
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
        <iframe
          ref={iframeRef}
          src={tool.url}
          className="w-full h-[calc(100vh-48px)]"
          sandbox={tool.features.sandbox.join(' ')}
          onLoad={handleLoad}
          onError={handleError}
          allow="accelerometer; camera; encrypted-media; geolocation; gyroscope; microphone"
          loading="lazy"
        />
      </div>
    )
  }

  // 正常模式
  return (
    <Card className={className}>
      {showControls && (
        <CardHeader className="py-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              {tool.name}
              <Badge variant="secondary">{tool.category}</Badge>
            </CardTitle>
            <div className="flex items-center gap-1">
              {state.isLoading && (
                <span className="text-xs text-muted-foreground mr-2">加载中...</span>
              )}
              <Button variant="ghost" size="icon" onClick={handleRefresh}>
                <RefreshCw className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={toggleFullscreen}>
                <Maximize2 className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={openInNewTab}>
                <ExternalLink className="w-4 h-4" />
              </Button>
              {onClose && (
                <Button variant="ghost" size="icon" onClick={onClose}>
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
      )}
      <CardContent className="p-0 relative">
        {state.error && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
            <div className="text-center p-4">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-destructive" />
              <p className="text-sm text-muted-foreground">{state.error}</p>
              <Button className="mt-2" size="sm" onClick={handleRefresh}>
                重试
              </Button>
            </div>
          </div>
        )}
        <iframe
          ref={iframeRef}
          src={tool.url}
          className="w-full border-0"
          style={{ height: typeof height === 'number' ? `${height}px` : height }}
          sandbox={tool.features.sandbox.join(' ')}
          onLoad={handleLoad}
          onError={handleError}
          allow="accelerometer; camera; encrypted-media; geolocation; gyroscope; microphone"
          loading="lazy"
        />
      </CardContent>
    </Card>
  )
}