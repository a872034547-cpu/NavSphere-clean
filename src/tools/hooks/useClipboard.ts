/**
 * 剪贴板操作 Hook
 */

'use client'

import { useState, useCallback } from 'react'
import { useToast } from '@/registry/new-york/hooks/use-toast'

export interface UseClipboardReturn {
  copied: boolean
  copy: (text: string) => Promise<boolean>
  paste: () => Promise<string>
}

export function useClipboard(resetDelay = 2000): UseClipboardReturn {
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const copy = useCallback(async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      
      toast({
        title: '已复制',
        description: '内容已复制到剪贴板',
      })

      setTimeout(() => setCopied(false), resetDelay)
      return true
    } catch (err) {
      // 降级方案：使用 execCommand
      try {
        const textArea = document.createElement('textarea')
        textArea.value = text
        textArea.style.position = 'fixed'
        textArea.style.left = '-9999px'
        document.body.appendChild(textArea)
        textArea.select()
        document.execCommand('copy')
        document.body.removeChild(textArea)
        
        setCopied(true)
        toast({
          title: '已复制',
          description: '内容已复制到剪贴板',
        })
        setTimeout(() => setCopied(false), resetDelay)
        return true
      } catch {
        toast({
          title: '复制失败',
          description: '请手动复制内容',
          variant: 'destructive'
        })
        return false
      }
    }
  }, [resetDelay, toast])

  const paste = useCallback(async (): Promise<string> => {
    try {
      const text = await navigator.clipboard.readText()
      return text
    } catch (err) {
      toast({
        title: '粘贴失败',
        description: '无法访问剪贴板，请手动粘贴',
        variant: 'destructive'
      })
      return ''
    }
  }, [toast])

  return { copied, copy, paste }
}

export default useClipboard