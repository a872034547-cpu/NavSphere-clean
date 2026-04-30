/**
 * 工具导出入口
 */

export { JsonFormatter } from './json-formatter'
export { Base64Tool } from './base64'
export { UrlEncodeTool } from './url-encode'
export { TimestampTool } from './timestamp'
export { WordCountTool } from './word-count'
export { UuidGeneratorTool } from './uuid-generator'
export { QrCodeTool } from './qrcode'
export { ColorConvertTool } from './color-convert'
export { TextCleanTool } from './text-clean'
export { ImageCompressTool } from './image-compress'
export { ImageCropTool } from './image-crop'
export { MarkdownEditorTool } from './markdown-editor'

// 工具元数据导出
import { JsonFormatter } from './json-formatter'
import { Base64Tool } from './base64'
import { UrlEncodeTool } from './url-encode'
import { TimestampTool } from './timestamp'
import { WordCountTool } from './word-count'
import { UuidGeneratorTool } from './uuid-generator'
import { QrCodeTool } from './qrcode'
import { ColorConvertTool } from './color-convert'
import { TextCleanTool } from './text-clean'
import { ImageCompressTool } from './image-compress'
import { ImageCropTool } from './image-crop'
import { MarkdownEditorTool } from './markdown-editor'
import type { ToolRegistration } from '../core/types'

// 所有工具注册信息
export const allTools: ToolRegistration[] = [
  {
    meta: {
      id: 'json-formatter',
      name: 'JSON 格式化',
      description: '在线 JSON 格式化、压缩、校验工具',
      category: 'format',
      keywords: ['json', '格式化', '美化', '压缩'],
      icon: '📋',
      inputType: 'text',
      outputType: 'text'
    },
    component: JsonFormatter
  },
  {
    meta: {
      id: 'base64',
      name: 'Base64 编解码',
      description: '在线 Base64 编码、解码工具',
      category: 'encode',
      keywords: ['base64', '编码', '解码'],
      icon: '🔐',
      inputType: 'both',
      outputType: 'text'
    },
    component: Base64Tool
  },
  {
    meta: {
      id: 'url-encode',
      name: 'URL 编解码',
      description: '在线 URL 编码、解码工具',
      category: 'encode',
      keywords: ['url', 'encode', 'decode'],
      icon: '🔗',
      inputType: 'text',
      outputType: 'text'
    },
    component: UrlEncodeTool
  },
  {
    meta: {
      id: 'timestamp',
      name: '时间戳转换',
      description: '时间戳与日期时间格式互转',
      category: 'convert',
      keywords: ['时间戳', 'timestamp', '日期'],
      icon: '⏰',
      inputType: 'text',
      outputType: 'text'
    },
    component: TimestampTool
  },
  {
    meta: {
      id: 'word-count',
      name: '字数统计',
      description: '统计文本字符数、单词数、行数',
      category: 'text',
      keywords: ['字数统计', '字符数', '单词数'],
      icon: '📝',
      inputType: 'text',
      outputType: 'preview'
    },
    component: WordCountTool
  },
  {
    meta: {
      id: 'uuid-generator',
      name: 'UUID 生成器',
      description: '在线生成 UUID/GUID',
      category: 'generate',
      keywords: ['uuid', 'guid', '唯一标识符'],
      icon: '🔑',
      inputType: 'text',
      outputType: 'text'
    },
    component: UuidGeneratorTool
  },
  {
    meta: {
      id: 'qrcode',
      name: '二维码生成器',
      description: '在线生成二维码',
      category: 'generate',
      keywords: ['二维码', 'qrcode'],
      icon: '📱',
      inputType: 'text',
      outputType: 'preview'
    },
    component: QrCodeTool
  },
  {
    meta: {
      id: 'color-convert',
      name: '颜色转换',
      description: 'RGB、HEX、HSL 颜色格式互转',
      category: 'convert',
      keywords: ['颜色转换', 'rgb', 'hex', 'hsl'],
      icon: '🎨',
      inputType: 'text',
      outputType: 'preview'
    },
    component: ColorConvertTool
  },
  {
    meta: {
      id: 'text-clean',
      name: '文本清洗',
      description: '在线文本清洗工具，去除多余空格、空行、特殊字符等',
      category: 'text',
      keywords: ['文本清洗', '清洗', '去空格', '去空行', '文本处理'],
      icon: '🧹',
      inputType: 'text',
      outputType: 'text'
    },
    component: TextCleanTool
  },
  {
    meta: {
      id: 'image-compress',
      name: '图片压缩',
      description: '在线压缩图片，支持调整质量和尺寸',
      category: 'generate',
      keywords: ['图片压缩', '压缩', '图片', 'image', 'compress'],
      icon: '🖼️',
      inputType: 'file',
      outputType: 'download',
      features: [
        '支持 JPG/PNG/WebP 格式',
        '可调整压缩质量',
        '可调整输出尺寸',
        '显示压缩前后大小对比',
        '本地处理，不上传服务器'
      ],
      relatedTools: ['image-crop']
    },
    component: ImageCompressTool
  },
  {
    meta: {
      id: 'image-crop',
      name: '图片裁剪',
      description: '在线裁剪图片，支持自定义裁剪区域和预设比例',
      category: 'generate',
      keywords: ['图片裁剪', '裁剪', 'crop', '图片', '剪切'],
      icon: '✂️',
      inputType: 'file',
      outputType: 'download',
      features: [
        '支持 JPG/PNG/WebP 格式',
        '自定义裁剪区域',
        '预设比例选择（自由、1:1、4:3、16:9）',
        '实时预览裁剪效果',
        '本地处理，不上传服务器'
      ],
      relatedTools: ['image-compress']
    },
    component: ImageCropTool
  },
  {
    meta: {
      id: 'markdown-editor',
      name: 'Markdown编辑器',
      description: '在线Markdown编辑器，支持实时预览和工具栏快捷操作',
      category: 'text',
      keywords: ['markdown', '编辑器', 'md', '预览', '实时'],
      icon: '📝',
      inputType: 'text',
      outputType: 'preview',
      features: [
        '实时预览',
        '工具栏快捷操作',
'支持常用Markdown语法',
        '导出HTML',
        '本地保存草稿'
      ],
      relatedTools: ['word-count', 'text-clean']
    },
    component: MarkdownEditorTool
  }
]
