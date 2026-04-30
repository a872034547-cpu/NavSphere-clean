/**
 * 自研工具类型定义
 */

// 工具分类
export type ToolCategoryId = 
  | 'text'      // 文本处理
  | 'encode'    // 编码转换
  | 'format'    // 格式化
  | 'generate'  // 生成器
  | 'convert'   // 单位转换

export interface ToolCategory {
  id: ToolCategoryId
  name: string
  icon: string
  description: string
  order: number
}

// 工具输入输出类型
export type InputType = 'text' | 'file' | 'both'
export type OutputType = 'text' | 'file' | 'preview' | 'download'

// 工具元数据
export interface ToolMeta {
  id: string
  name: string
  description: string
  category: ToolCategoryId
  keywords: string[]
  icon: string
  inputType: InputType
  outputType: OutputType
  features?: string[]
  relatedTools?: string[]
}

// 工具组件 Props
export interface ToolComponentProps {
  meta: ToolMeta
  defaultInput?: string
  onOutputChange?: (output: string, filename?: string) => void
}

// 工具状态
export interface ToolState {
  input: string
  output: string
  error: string | null
  isProcessing: boolean
  history?: string[]
}

// 工具处理器函数类型
export type ToolProcessor<I = string, O = string> = (input: I) => Promise<O> | O

// 工具注册信息
export interface ToolRegistration {
  meta: ToolMeta
  component: React.ComponentType<ToolComponentProps>
  processor?: ToolProcessor
}

// 分类列表
export const TOOL_CATEGORIES: ToolCategory[] = [
  {
    id: 'text',
    name: '文本处理',
    icon: 'FileText',
    description: '文本编辑、统计、转换工具',
    order: 1
  },
  {
    id: 'encode',
    name: '编码转换',
    icon: 'Code',
    description: 'Base64、URL、Unicode 编解码',
    order: 2
  },
  {
    id: 'format',
    name: '格式化',
    icon: 'AlignLeft',
    description: 'JSON、代码格式化工具',
    order: 3
  },
  {
    id: 'generate',
    name: '生成器',
    icon: 'Wand2',
    description: 'UUID、二维码、随机数据生成',
    order: 4
  },
  {
    id: 'convert',
    name: '单位转换',
    icon: 'ArrowRightLeft',
    description: '时间戳、颜色、单位转换',
    order: 5
  }
]

// 工具状态 Action 类型
export type ToolAction =
  | { type: 'SET_INPUT'; payload: string }
  | { type: 'SET_OUTPUT'; payload: string }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_PROCESSING'; payload: boolean }
  | { type: 'RESET' }
  | { type: 'ADD_TO_HISTORY'; payload: string }