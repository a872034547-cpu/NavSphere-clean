import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { commitFile, getFileContent } from '@/lib/github'
import { DEFAULT_SITE_CONFIG } from '@/types/site'
import * as fs from 'fs'
import * as path from 'path'

export const runtime = 'nodejs' // 使用 nodejs 运行时以支持文件系统操作

// 读取本地 site.json 文件
function readLocalSiteJson() {
  try {
    const filePath = path.join(process.cwd(), 'src/navsphere/content/site.json')
    const content = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(content)
  } catch (error) {
    console.error('读取本地 site.json 失败:', error)
    return null
  }
}

// 获取站点配置
export async function GET() {
  try {
    // 优先读取本地文件
    const localData = readLocalSiteJson()
    if (localData) {
      return NextResponse.json(localData)
    }

    // 如果本地文件读取失败，尝试从 GitHub 读取
    try {
      const data = await getFileContent('src/navsphere/content/site.json')
      if (data && Object.keys(data).length > 0) {
        return NextResponse.json(data)
      }
    } catch (githubError) {
      console.error('从 GitHub 读取失败:', githubError)
    }

    // 返回默认配置
    return NextResponse.json({
      id: 'default',
      ...DEFAULT_SITE_CONFIG,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    })
  } catch (error) {
    console.error('Failed to read site data:', error)
    return NextResponse.json({
      id: 'default',
      ...DEFAULT_SITE_CONFIG,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    })
  }
}

// 保存站点配置
export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session?.user?.accessToken) {
      return new Response('Unauthorized', { status: 401 })
    }

    const data = await request.json()

    // 同时保存到本地文件
    try {
      const filePath = path.join(process.cwd(), 'src/navsphere/content/site.json')
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')
      console.log('已保存到本地 site.json')
    } catch (localError) {
      console.error('保存到本地文件失败:', localError)
    }

    // 提交到 GitHub
    await commitFile(
      'src/navsphere/content/site.json',
      JSON.stringify(data, null, 2),
      'Update site configuration',
      session.user.accessToken
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to save site data:', error)
    return NextResponse.json(
      { error: 'Failed to save site data' },
      { status: 500 }
    )
  }
}
