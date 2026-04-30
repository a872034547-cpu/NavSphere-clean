'use client'

import { useEffect } from 'react'
import { useSiteInfo } from './site-provider'

export function DynamicMetadata() {
  const { siteInfo } = useSiteInfo()

  useEffect(() => {
    if (siteInfo) {
      // 更新文档标题
      document.title = siteInfo.siteTitle
      
      // 更新 meta 描述
      const metaDescription = document.querySelector('meta[name="description"]')
      if (metaDescription) {
        metaDescription.setAttribute('content', siteInfo.siteDescription)
      } else {
        const meta = document.createElement('meta')
        meta.name = 'description'
        meta.content = siteInfo.siteDescription
        document.head.appendChild(meta)
      }
    }
  }, [siteInfo])

  return null
}
