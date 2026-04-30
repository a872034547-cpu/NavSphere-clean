/**
 * 颜色转换工具
 */

'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { ArrowRightLeft, Copy } from 'lucide-react'
import { Button } from '@/registry/new-york/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/registry/new-york/ui/card'
import { Input } from '@/registry/new-york/ui/input'
import { Label } from '@/registry/new-york/ui/label'
import { ToolLayout, type ToolMeta } from '../core'
import { useClipboard } from '../hooks'

const meta: ToolMeta = {
  id: 'color-convert',
  name: '颜色转换',
  description: 'RGB、HEX、HSL 颜色格式互转，支持取色器',
  category: 'convert',
  keywords: ['颜色转换', 'rgb', 'hex', 'hsl', '取色器', 'color picker'],
  icon: '🎨',
  inputType: 'text',
  outputType: 'preview',
  features: [
    'RGB 转 HEX',
    'HEX 转 RGB',
    'HSL 转换',
    '颜色预览',
    '一键复制'
  ],
  relatedTools: []
}

interface ColorValues {
  hex: string
  rgb: { r: number; g: number; b: number }
  hsl: { h: number; s: number; l: number }
}

// HEX 转 RGB
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      }
    : null
}

// RGB 转 HEX
function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => {
    const hex = x.toString(16)
    return hex.length === 1 ? '0' + hex : hex
  }).join('')
}

// RGB 转 HSL
function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255
  g /= 255
  b /= 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)

    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        break
      case g:
        h = ((b - r) / d + 2) / 6
        break
      case b:
        h = ((r - g) / d + 4) / 6
        break
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  }
}

// HSL 转 RGB
function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  h /= 360
  s /= 100
  l /= 100

  let r, g, b

  if (s === 0) {
    r = g = b = l
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1
      if (t > 1) t -= 1
      if (t < 1 / 6) return p + (q - p) * 6 * t
      if (t < 1 / 2) return q
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
      return p
    }

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q
    r = hue2rgb(p, q, h + 1 / 3)
    g = hue2rgb(p, q, h)
    b = hue2rgb(p, q, h - 1 / 3)
  }

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  }
}

export function ColorConvertTool() {
  const [hex, setHex] = useState('#3b82f6')
  const [rgb, setRgb] = useState({ r: 59, g: 130, b: 246 })
  const [hsl, setHsl] = useState({ h: 217, s: 91, l: 60 })
  const { copy } = useClipboard()

  // 从 HEX 更新所有值
  const updateFromHex = useCallback((hexValue: string) => {
    const rgbValue = hexToRgb(hexValue)
    if (rgbValue) {
      setRgb(rgbValue)
      setHsl(rgbToHsl(rgbValue.r, rgbValue.g, rgbValue.b))
      setHex(hexValue.startsWith('#') ? hexValue : '#' + hexValue)
    }
  }, [])

  // 从 RGB 更新所有值
  const updateFromRgb = useCallback((r: number, g: number, b: number) => {
    setRgb({ r, g, b })
    setHex(rgbToHex(r, g, b))
    setHsl(rgbToHsl(r, g, b))
  }, [])

  // 从 HSL 更新所有值
  const updateFromHsl = useCallback((h: number, s: number, l: number) => {
    setHsl({ h, s, l })
    const rgbValue = hslToRgb(h, s, l)
    setRgb(rgbValue)
    setHex(rgbToHex(rgbValue.r, rgbValue.g, rgbValue.b))
  }, [])

  const handleColorPickerChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    updateFromHex(e.target.value)
  }, [updateFromHex])

  const handleHexChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    if (/^#[0-9A-Fa-f]{0,6}$/.test(value)) {
      setHex(value)
      if (value.length === 7) {
        updateFromHex(value)
      }
    }
  }, [updateFromHex])

  return (
    <ToolLayout meta={meta}>
      {/* 颜色预览 */}
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div
            className="h-32 w-32 rounded-lg shadow-lg border-2 border-white"
            style={{ backgroundColor: hex }}
          />
        </CardContent>
      </Card>

      {/* 颜色选择器 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">颜色选择器</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            type="color"
            value={hex}
            onChange={handleColorPickerChange}
            className="w-full h-16 p-1 cursor-pointer"
          />
        </CardContent>
      </Card>

      {/* HEX */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center justify-between">
            HEX
            <Button variant="ghost" size="sm" onClick={() => copy(hex)}>
              <Copy className="h-4 w-4" />
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            value={hex}
            onChange={handleHexChange}
            className="font-mono text-lg"
          />
        </CardContent>
      </Card>

      {/* RGB */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center justify-between">
            RGB
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copy(`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`)}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-4">
          <div>
            <Label>R</Label>
            <Input
              type="number"
              min={0}
              max={255}
              value={rgb.r}
              onChange={(e) => updateFromRgb(parseInt(e.target.value) || 0, rgb.g, rgb.b)}
              className="font-mono"
            />
          </div>
          <div>
            <Label>G</Label>
            <Input
              type="number"
              min={0}
              max={255}
              value={rgb.g}
              onChange={(e) => updateFromRgb(rgb.r, parseInt(e.target.value) || 0, rgb.b)}
              className="font-mono"
            />
          </div>
          <div>
            <Label>B</Label>
            <Input
              type="number"
              min={0}
              max={255}
              value={rgb.b}
              onChange={(e) => updateFromRgb(rgb.r, rgb.g, parseInt(e.target.value) || 0)}
              className="font-mono"
            />
          </div>
        </CardContent>
      </Card>

      {/* HSL */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center justify-between">
            HSL
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copy(`hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`)}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-4">
          <div>
            <Label>H (色相)</Label>
            <Input
              type="number"
              min={0}
              max={360}
              value={hsl.h}
              onChange={(e) => updateFromHsl(parseInt(e.target.value) || 0, hsl.s, hsl.l)}
              className="font-mono"
            />
          </div>
          <div>
            <Label>S (饱和度)</Label>
            <Input
              type="number"
              min={0}
              max={100}
              value={hsl.s}
              onChange={(e) => updateFromHsl(hsl.h, parseInt(e.target.value) || 0, hsl.l)}
              className="font-mono"
            />
          </div>
          <div>
            <Label>L (亮度)</Label>
            <Input
              type="number"
              min={0}
              max={100}
              value={hsl.l}
              onChange={(e) => updateFromHsl(hsl.h, hsl.s, parseInt(e.target.value) || 0)}
              className="font-mono"
            />
          </div>
        </CardContent>
      </Card>
    </ToolLayout>
  )
}

export default ColorConvertTool