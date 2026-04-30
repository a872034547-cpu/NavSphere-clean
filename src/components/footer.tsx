'use client'

import Link from 'next/link'
import { Heart, Shield, Mail, Settings } from 'lucide-react'
import { useSiteConfig } from './site-config-provider'

export function Footer() {
  const { config } = useSiteConfig()
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t border-[#1e3a5f] bg-[#0a1628]">
      <div className="container mx-auto px-4 py-8">
        {/* 主要内容 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* 关于我们 */}
          <div>
            <h3 className="font-semibold text-white mb-3">关于我们</h3>
            <p className="text-sm text-[#6b7b8f] leading-relaxed">
              {config.footerAbout}
            </p>
          </div>

          {/* 快速链接 */}
          <div>
            <h3 className="font-semibold text-white mb-3">快速链接</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/" className="text-sm text-[#6b7b8f] hover:text-[#0066ff] transition-colors">
                  首页
                </Link>
              </li>
              <li>
                <Link href="/tools" className="text-sm text-[#6b7b8f] hover:text-[#0066ff] transition-colors">
                  自研工具
                </Link>
              </li>
              <li>
                <Link href="/#categories" className="text-sm text-[#6b7b8f] hover:text-[#0066ff] transition-colors">
                  工具分类
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="text-sm text-[#6b7b8f] hover:text-[#0066ff] transition-colors">
                  管理后台
                </Link>
              </li>
            </ul>
          </div>

          {/* 帮助支持 */}
          <div>
            <h3 className="font-semibold text-white mb-3">帮助支持</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/#faq" className="text-sm text-[#6b7b8f] hover:text-[#0066ff] transition-colors">
                  常见问题
                </Link>
              </li>
              <li>
                <Link href="/#disclaimer" className="text-sm text-[#6b7b8f] hover:text-[#0066ff] transition-colors">
                  免责声明
                </Link>
              </li>
              <li>
                <a
                  href="mailto:contact@navsphere.com"
                  className="text-sm text-[#6b7b8f] hover:text-[#0066ff] transition-colors flex items-center gap-1"
                >
                  <Mail className="w-3 h-3" />
                  问题反馈
                </a>
              </li>
            </ul>
          </div>

          {/* 状态说明 */}
          <div>
            <h3 className="font-semibold text-white mb-3">工具状态</h3>
            <ul className="space-y-2">
              <li className="flex items-center gap-2 text-sm text-[#6b7b8f]">
                <span className="w-2 h-2 rounded-full bg-[#22c55e]"></span>
                正常 - 可正常使用
              </li>
              <li className="flex items-center gap-2 text-sm text-[#6b7b8f]">
                <span className="w-2 h-2 rounded-full bg-[#f59e0b]"></span>
                需登录 - 部分功能需登录
              </li>
              <li className="flex items-center gap-2 text-sm text-[#6b7b8f]">
                <span className="w-2 h-2 rounded-full bg-[#ef4444]"></span>
                疑似失效 - 请谨慎使用
              </li>
              <li className="flex items-center gap-2 text-sm text-[#6b7b8f]">
                <span className="w-2 h-2 rounded-full bg-[#6b7b8f]"></span>
                待检测 - 尚未验证
              </li>
            </ul>
          </div>
        </div>

        {/* 分隔线 */}
        <div className="border-t border-[#1e3a5f] pt-6">
          {/* 底部信息 */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-1 text-sm text-[#6b7b8f]">
              <span>© {currentYear} {config.siteTitle}</span>
              <span className="mx-2">·</span>
              <span className="flex items-center gap-1">
                用 <Heart className="w-3 h-3 text-[#0066ff]" /> 构建
              </span>
            </div>

            {/* 底部链接 */}
            <div className="flex items-center gap-4 text-sm">
              <Link
                href="/admin/login"
                className="text-[#6b7b8f] hover:text-[#0066ff] transition-colors flex items-center gap-1"
              >
                <Settings className="w-3 h-3" />
                管理入口
              </Link>
              <Link
                href="/#disclaimer"
                className="text-[#6b7b8f] hover:text-[#0066ff] transition-colors flex items-center gap-1"
              >
                <Shield className="w-3 h-3" />
                免责声明
              </Link>
            </div>
          </div>

          {/* ICP 备案 */}
          {config.footerIcp && (
            <p className="text-xs text-[#6b7b8f] text-center mt-2">
              <a
                href="https://beian.miit.gov.cn/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#0066ff] transition-colors"
              >
                {config.footerIcp}
              </a>
            </p>
          )}

          {/* 免责声明摘要 */}
          <p className="text-xs text-[#6b7b8f] text-center mt-4 leading-relaxed">
            本站仅提供工具信息整理和导航服务，不对第三方工具的可用性、安全性和准确性负责。
            使用第三方工具前请自行判断风险，重要数据请做好备份。
          </p>
        </div>
      </div>
    </footer>
  )
}
