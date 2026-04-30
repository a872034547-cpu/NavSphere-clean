/**
 * 工具分类器
 */

import type { RawToolData, ClassifyResult } from '../types'

// 分类关键词映射
const CATEGORY_KEYWORDS: Record<string, {
  keywords: string[]
  subCategories?: Record<string, string[]>
}> = {
  image: {
    keywords: ['图片', 'image', '图片压缩', '图片转换', '图片编辑', '截图', 'screenshot', 'compress image', 'resize'],
    subCategories: {
      compress: ['压缩', 'compress'],
      convert: ['转换', 'convert', 'format'],
      edit: ['编辑', 'edit', 'crop', 'resize']
    }
  },
  pdf: {
    keywords: ['pdf', 'PDF', '文档', 'document', '合并', '拆分', 'merge', 'split'],
    subCategories: {
      merge: ['合并', 'merge'],
      split: ['拆分', 'split', '分离'],
      convert: ['转换', 'convert', 'word', 'excel']
    }
  },
  video: {
    keywords: ['视频', 'video', '音频', 'audio', 'mp3', 'mp4', '转换', '下载', 'download'],
    subCategories: {
      download: ['下载', 'download'],
      convert: ['转换', 'convert', 'format'],
      edit: ['编辑', 'edit', 'cut', 'trim']
    }
  },
  text: {
    keywords: ['文本', 'text', '字数', '统计', 'count', '格式化', 'format', '编辑', 'editor'],
    subCategories: {
      format: ['格式化', 'format', 'beautify'],
      count: ['统计', 'count', '字数'],
      diff: ['对比', 'diff', 'compare']
    }
  },
  ai: {
    keywords: ['ai', 'AI', '人工智能', '机器学习', 'gpt', 'chatgpt', 'llm', '生成', 'generate'],
    subCategories: {
      chat: ['chat', '对话', 'gpt'],
      image: ['图像生成', 'image generation', 'stable diffusion', 'midjourney'],
      writing: ['写作', 'writing', '文案']
    }
  },
  dev: {
    keywords: ['开发', 'developer', '代码', 'code', 'api', 'json', 'git', 'github', '编程'],
    subCategories: {
      api: ['api', '接口'],
      json: ['json', '格式化'],
      git: ['git', 'github', 'version']
    }
  },
  design: {
    keywords: ['设计', 'design', 'ui', 'ux', '原型', 'prototype', '图标', 'icon', '配色', 'color'],
    subCategories: {
      ui: ['ui', 'ux', '界面'],
      icon: ['图标', 'icon'],
      color: ['配色', 'color', 'palette']
    }
  },
  media: {
    keywords: ['新媒体', '运营', 'marketing', '推广', '社交媒体', 'social media', '微信', '微博', '抖音'],
    subCategories: {
      social: ['社交', 'social', '微信', '微博'],
      content: ['内容', 'content', '创作']
    }
  },
  life: {
    keywords: ['生活', 'life', '查询', 'query', '天气', 'weather', '汇率', 'exchange', '计算器', 'calculator'],
    subCategories: {
      query: ['查询', 'query', 'search'],
      calculate: ['计算', 'calculate', 'calculator']
    }
  },
  webmaster: {
    keywords: ['站长', 'webmaster', 'seo', '网站', 'website', '域名', 'domain', '服务器', 'server', '托管', 'hosting'],
    subCategories: {
      seo: ['seo', '优化', 'optimize'],
      hosting: ['托管', 'hosting', 'server'],
      domain: ['域名', 'domain', 'dns']
    }
  }
}

// 功能标签映射
const FUNCTIONAL_TAGS: Record<string, string[]> = {
  '免登录': ['免登录', '无需登录', 'no login', 'without login'],
  '免费': ['免费', 'free', '零成本'],
  '在线': ['在线', 'online', '网页版', 'web'],
  '开源': ['开源', 'open source', 'github'],
  '中文': ['中文', 'chinese', '国内'],
  '批量': ['批量', 'batch', 'bulk'],
  '实时': ['实时', 'realtime', 'real-time', '即时']
}

// 分类工具
export function classifyTool(tool: RawToolData): ClassifyResult {
  const text = `${tool.title} ${tool.description || ''}`.toLowerCase()
  
  let bestCategory = 'other'
  let bestScore = 0
  let subCategory: string | undefined
  
  // 遍历分类关键词
  for (const [category, config] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0
    
    // 计算主分类得分
    for (const keyword of config.keywords) {
      if (text.includes(keyword.toLowerCase())) {
        score += keyword.length // 长关键词权重更高
      }
    }
    
    // 检查子分类
    if (config.subCategories && score > 0) {
      for (const [sub, subKeywords] of Object.entries(config.subCategories)) {
        for (const keyword of subKeywords) {
          if (text.includes(keyword.toLowerCase())) {
            subCategory = sub
            break
          }
        }
        if (subCategory) break
      }
    }
    
    if (score > bestScore) {
      bestScore = score
      bestCategory = category
    }
  }
  
  // 提取功能标签
  const tags: string[] = []
  for (const [tag, keywords] of Object.entries(FUNCTIONAL_TAGS)) {
    for (const keyword of keywords) {
      if (text.includes(keyword.toLowerCase())) {
        tags.push(tag)
        break
      }
    }
  }
  
  // 计算置信度
  const confidence = bestScore > 0 ? Math.min(bestScore / 10, 1) : 0.3
  
  return {
    tool,
    category: bestCategory,
    subCategory,
    tags,
    confidence
  }
}

// 批量分类
export function classifyTools(tools: RawToolData[]): ClassifyResult[] {
  return tools.map(classifyTool)
}

// 获取分类建议
export function getCategorySuggestions(tool: RawToolData): string[] {
  const result = classifyTool(tool)
  const suggestions: string[] = [result.category]
  
  if (result.subCategory) {
    suggestions.push(result.subCategory)
  }
  
  return suggestions
}

// 导出分类列表
export const CATEGORIES = Object.keys(CATEGORY_KEYWORDS)

export default {
  classifyTool,
  classifyTools,
  getCategorySuggestions,
  CATEGORIES
}