/**
 * 账号保险箱页面
 */

import { Metadata } from 'next'
import { VaultManager } from '@/components/vault'

export const metadata: Metadata = {
  title: '账号保险箱 - NavSphere',
  description: '安全存储您的账号密码，使用 AES-256-GCM 加密保护'
}

export default function VaultPage() {
  return (
    <div className="container max-w-4xl py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">账号保险箱</h1>
        <p className="text-muted-foreground">
          本地加密存储您的账号密码，数据永不离开您的设备
        </p>
      </div>
      <VaultManager />
    </div>
  )
}