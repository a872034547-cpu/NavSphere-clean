'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { isAdminLoggedIn, logoutAdmin } from '@/lib/storage'
import { LayoutDashboard, Wrench, FolderOpen, MessageSquare, LogOut, Settings, Database, Inbox } from 'lucide-react'

// 导航菜单项配置
const navItems = [
  { href: '/admin/dashboard', label: '仪表盘', icon: LayoutDashboard },
  { href: '/admin/tools', label: '工具管理', icon: Wrench },
  { href: '/admin/categories', label: '分类管理', icon: FolderOpen },
  { href: '/admin/submissions', label: '提交审核', icon: Inbox },
  { href: '/admin/feedbacks', label: '反馈处理', icon: MessageSquare },
  { href: '/admin/settings', label: '站点配置', icon: Settings },
  { href: '/admin/collector', label: '采集管理', icon: Database },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [isClient, setIsClient] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  useEffect(() => {
    setIsClient(true)
    // 检查登录状态
    const loggedIn = isAdminLoggedIn()
    setIsLoggedIn(loggedIn)
    
    // 如果未登录且不在登录页，重定向到登录页
    if (!loggedIn && pathname !== '/admin/login') {
      router.push('/admin/login')
    }
  }, [pathname, router])

  // 处理退出登录
  const handleLogout = () => {
    logoutAdmin()
    router.push('/admin/login')
  }

  // 服务端渲染时不显示内容，避免水合错误
  if (!isClient) {
    return null
  }

  // 登录页面不需要布局
  if (pathname === '/admin/login') {
    return <>{children}</>
  }

  // 未登录时显示加载状态
  if (!isLoggedIn) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-gray-500">正在验证登录状态...</div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* 左侧导航栏 */}
      <aside className="w-64 bg-slate-800 text-white flex flex-col">
        {/* 顶部标题 */}
        <div className="p-4 border-b border-slate-700">
          <h1 className="text-xl font-bold">NavSphere 管理后台</h1>
        </div>
        
        {/* 导航菜单 */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        
        {/* 底部退出按钮 */}
        <div className="p-4 border-t border-slate-700">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>退出登录</span>
          </button>
        </div>
      </aside>
      
      {/* 右侧内容区域 */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}