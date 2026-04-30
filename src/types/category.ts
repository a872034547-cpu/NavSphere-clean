/**
 * 分类类型定义
 */

// 一级分类
export interface Category {
  id: string
  name: string           // 分类名称
  icon: string           // 图标（Lucide 图标名称）
  description: string    // 描述
  order: number          // 排序（数字越小越靠前）
  enabled: boolean       // 是否启用
  createdAt: string
  updatedAt: string
}

// 二级分类
export interface SubCategory {
  id: string
  name: string
  parentId: string       // 父级分类ID
  order: number
  enabled: boolean
  createdAt: string
  updatedAt: string
}

// 默认一级分类（5个场景分类）
export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'office',
    name: '办公效率',
    icon: 'Briefcase',
    description: '文档处理、格式转换、批量操作、PDF工具、表格处理',
    order: 1,
    enabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'creative',
    name: '内容创作',
    icon: 'Palette',
    description: '图片编辑、视频处理、设计素材、音频处理、AI创作',
    order: 2,
    enabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'learning',
    name: '学习研究',
    icon: 'GraduationCap',
    description: 'AI工具、翻译、笔记整理、学术辅助、知识管理',
    order: 3,
    enabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'dev',
    name: '开发调试',
    icon: 'Code',
    description: '编码解码、接口测试、数据分析、正则表达式、开发工具',
    order: 4,
    enabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'life',
    name: '生活服务',
    icon: 'Heart',
    description: '查询计算、证件照、二维码、单位换算、日常工具',
    order: 5,
    enabled: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'linux-do',
    name: 'Linux.do 收录',
    icon: 'Terminal',
    description: '来自 Linux.do 社区的优质资源收录',
    order: 99,
    enabled: false, // 默认禁用，不在主站显示
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
]