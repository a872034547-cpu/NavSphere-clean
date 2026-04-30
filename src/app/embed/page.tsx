/**
 * 嵌入工具管理页面
 */

import { Metadata } from 'next'
import EmbedManager from './EmbedManagerClient'

export const metadata: Metadata = {
  title: '嵌入工具 - NavSphere',
  description: '管理和使用嵌入的在线工具'
}

export default function EmbedPage() {
  return (
    <div className="container max-w-6xl py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">嵌入工具</h1>
        <p className="text-muted-foreground">
          安全嵌入第三方在线工具，所有嵌入工具都经过白名单验证
        </p>
      </div>
      <EmbedManager />
    </div>
  )
}