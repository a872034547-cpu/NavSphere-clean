/**
 * 采集源配置
 */

import type { CollectSource } from '../types'

// 预定义的采集源
export const DEFAULT_SOURCES: CollectSource[] = [
  {
    id: 'free-for-dev',
    name: 'Free for Developers',
    type: 'navigation',
    url: 'https://free-for.dev/',
    enabled: true,
    schedule: '0 0 * * 0', // 每周日
    config: {
      selectors: {
        container: '.markdown-body table tbody tr',
        title: 'a',
        url: 'a[href]',
        description: 'td:nth-child(2)'
      }
    }
  },
  {
    id: 'awesome-selfhosted',
    name: 'Awesome Self-Hosted',
    type: 'github',
    url: 'https://api.github.com/repos/awesome-selfhosted/awesome-selfhosted/readme',
    enabled: true,
    schedule: '0 0 * * 0',
    config: {
      github: {
        topic: 'selfhosted'
      }
    }
  },
  {
    id: 'public-apis',
    name: 'Public APIs',
    type: 'github',
    url: 'https://api.github.com/repos/public-apis/public-apis/readme',
    enabled: true,
    schedule: '0 0 * * 0',
    config: {
      github: {
        topic: 'api'
      }
    }
  },
  {
    id: 'web-tools',
    name: 'Web Tools Collection',
    type: 'navigation',
    url: 'https://webtools.services/',
    enabled: false, // 默认禁用，需要手动启用
    config: {
      selectors: {
        container: '.tool-card',
        title: '.tool-title',
        url: 'a[href]',
        description: '.tool-desc'
      }
    }
  }
]

// 获取所有启用的采集源
export function getEnabledSources(): CollectSource[] {
  return DEFAULT_SOURCES.filter(s => s.enabled)
}

// 根据 ID 获取采集源
export function getSourceById(id: string): CollectSource | undefined {
  return DEFAULT_SOURCES.find(s => s.id === id)
}

// 获取采集源统计
export function getSourceStats() {
  return {
    total: DEFAULT_SOURCES.length,
    enabled: DEFAULT_SOURCES.filter(s => s.enabled).length,
    byType: {
      navigation: DEFAULT_SOURCES.filter(s => s.type === 'navigation').length,
      github: DEFAULT_SOURCES.filter(s => s.type === 'github').length,
      social: DEFAULT_SOURCES.filter(s => s.type === 'social').length,
      manual: DEFAULT_SOURCES.filter(s => s.type === 'manual').length
    }
  }
}

export type { CollectSource }