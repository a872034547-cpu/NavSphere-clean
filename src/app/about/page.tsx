'use client'

import Link from 'next/link'
import { 
  Check, X, Clock, Shield, Zap, Eye, Heart, 
  FileText, AlertTriangle, ExternalLink, ArrowLeft,
  CheckCircle2, XCircle, HelpCircle
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-gray-200">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                返回首页
              </Button>
            </Link>
            <h1 className="text-lg font-semibold text-gray-800">关于 Tool Go</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* 网站介绍 */}
        <section className="mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-blue-500" />
                关于 Tool Go
              </CardTitle>
            </CardHeader>
            <CardContent className="prose prose-sm max-w-none">
              <p className="text-gray-600 leading-relaxed">
                Tool Go 是一个专注于收录<strong>免登录、免费、好用</strong>在线工具的导航网站。
                我们相信好的工具应该触手可及，无需繁琐的注册流程，打开即用。
              </p>
              <p className="text-gray-600 leading-relaxed mt-4">
                本站所有工具均来自互联网公开资源，我们仅提供信息整理和导航服务。
                感谢所有工具网站开发者做出的贡献，让我们的工作和生活更加便捷。
              </p>
            </CardContent>
          </Card>
        </section>

        {/* 收录标准 */}
        <section className="mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                收录标准
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                {/* 收录条件 */}
                <div>
                  <h3 className="font-medium text-green-600 mb-3 flex items-center gap-2">
                    <Check className="w-4 h-4" />
                    我们收录的工具
                  </h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span><strong>免登录可用</strong> - 核心功能无需注册即可使用</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span><strong>免费或基础功能免费</strong> - 不强制付费才能使用</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span><strong>在线使用</strong> - 无需下载安装软件</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span><strong>安全可靠</strong> - 无恶意广告、无病毒、无诱导下载</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span><strong>稳定运行</strong> - 网站可正常访问，功能可用</span>
                    </li>
                  </ul>
                </div>

                {/* 不收录条件 */}
                <div>
                  <h3 className="font-medium text-red-600 mb-3 flex items-center gap-2">
                    <X className="w-4 h-4" />
                    我们不收录的工具
                  </h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li className="flex items-start gap-2">
                      <X className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <span>强制注册才能使用核心功能</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <X className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <span>存在恶意广告或诱导行为</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <X className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <span>需要下载软件才能使用</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <X className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <span>网站无法访问或功能失效</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <X className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <span>涉及违法违规内容</span>
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 评测维度 */}
        <section className="mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-500" />
                评测维度
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-5 h-5 text-blue-500" />
                    <span className="font-medium text-blue-700">响应速度</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    页面加载速度、工具响应时间，确保用户获得流畅体验
                  </p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="w-5 h-5 text-green-500" />
                    <span className="font-medium text-green-700">稳定性</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    网站持续可用性、功能稳定性，定期检测工具状态
                  </p>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Eye className="w-5 h-5 text-purple-500" />
                    <span className="font-medium text-purple-700">易用性</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    界面设计、操作流程、学习成本，让用户快速上手
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 推荐理由说明 */}
        <section className="mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-blue-500" />
                推荐理由说明
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-4">
                每个工具卡片上会显示推荐理由标签，帮助您快速了解工具特点：
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                  ✓ 免登录
                </span>
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                  ✓ 完全免费
                </span>
                <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">
                  ✓ 中文界面
                </span>
                <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm">
                  ✓ 移动端可用
                </span>
                <span className="px-3 py-1 bg-rose-100 text-rose-700 rounded-full text-sm">
                  ✓ 支持批量
                </span>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 免责声明 */}
        <section className="mb-8">
          <Card className="border-amber-200 bg-amber-50/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-700">
                <AlertTriangle className="w-5 h-5" />
                免责声明
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-gray-600 space-y-3">
              <p>
                1. 本站仅提供工具信息整理和导航服务，不对第三方工具的可用性、安全性和准确性负责。
              </p>
              <p>
                2. 使用第三方工具前请自行判断风险，重要数据请做好备份。
              </p>
              <p>
                3. 如发现工具存在问题，欢迎通过首页"问题反馈"功能告知我们。
              </p>
              <p>
                4. 如有侵权或不当内容，请联系我们及时处理。
              </p>
            </CardContent>
          </Card>
        </section>

        {/* 版权声明 */}
        <section className="mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-gray-500" />
                版权声明
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-gray-600 space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                <p className="font-medium text-gray-700 mb-2">本项目基于 NavSphere 开发</p>
                <p className="text-gray-600 mb-3">
                  Tool Go 基于 NavSphere 项目进行二次开发，感谢原作者的贡献。
                </p>
                <div className="flex items-center gap-2 text-sm">
                  <ExternalLink className="w-4 h-4" />
                  <a 
                    href="https://github.com/tianyaxiang/NavSphere" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    GitHub: tianyaxiang/NavSphere
                  </a>
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                <p className="font-medium text-gray-700 mb-2">MIT License</p>
                <pre className="text-xs text-gray-500 overflow-x-auto whitespace-pre-wrap">
{`MIT License

Copyright (c) 2026 tianyaxiang

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`}
                </pre>
              </div>

              <p className="text-center text-gray-500 text-xs mt-4">
                © {new Date().getFullYear()} Tool Go. All rights reserved.
              </p>
            </CardContent>
          </Card>
        </section>

        {/* 提交工具 */}
        <section>
          <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
            <CardContent className="py-6 text-center">
              <h3 className="font-medium text-gray-800 mb-2">有好工具想推荐？</h3>
              <p className="text-sm text-gray-600 mb-4">
                欢迎提交您发现的优质工具，经过审核后将会收录到网站
              </p>
              <Link href="/">
                <Button className="gap-2">
                  返回首页提交工具
                </Button>
              </Link>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  )
}
