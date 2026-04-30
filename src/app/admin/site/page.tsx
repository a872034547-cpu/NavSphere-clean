'use client'

export const runtime = 'edge'

import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { Card, CardContent, CardHeader, CardTitle } from "@/registry/new-york/ui/card"
import { Input } from "@/registry/new-york/ui/input"
import { Button } from "@/registry/new-york/ui/button"
import { useToast } from "@/registry/new-york/hooks/use-toast"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/new-york/ui/tabs"
import { Textarea } from "@/registry/new-york/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/new-york/ui/select"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/registry/new-york/ui/form"
import { SiteConfigService} from "@/services/siteConfigService"
import { Toaster } from "@/registry/new-york/ui/toaster"

// 表单 schema - 使用扁平结构
const formSchema = z.object({
  siteTitle: z.string().min(2, { message: "标题至少需要2个字符" }),
  siteDescription: z.string().min(10, { message: "描述至少需要10个字符" }),
  siteKeywords: z.string(),
  logoUrl: z.string().regex(/^(https?:\/\/|\/)\S*$/i, { message: "请输入有效的URL地址或相对路径" }),
  faviconUrl: z.string().regex(/^(https?:\/\/|\/)\S*$/i, { message: "请输入有效的URL地址或相对路径" }),
  defaultTheme: z.enum(['light', 'dark', 'system']),
  linkTarget: z.enum(['_blank', '_self']),
  heroTitle: z.string(),
  heroSubtitle: z.string(),
  searchPlaceholder: z.string(),
  footerAbout: z.string(),
  footerIcp: z.string(),
  footerCopyright: z.string(),
})

export default function SiteSettings() {
  const { toast } = useToast()
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      siteTitle: "",
      siteDescription: "",
      siteKeywords: "",
      logoUrl: "/logo.webp",
      faviconUrl: "/favicon.webp",
      defaultTheme: "system",
      linkTarget: "_blank",
      heroTitle: "",
      heroSubtitle: "",
      searchPlaceholder: "",
      footerAbout: "",
      footerIcp: "",
      footerCopyright: "",
    },
  })

  useEffect(() => {
    const loadConfig = async () => {
      const siteConfigService = new SiteConfigService();
      const config = await siteConfigService.getSiteConfig();
      if (config) {
        form.reset({
          siteTitle: config.siteTitle || '',
          siteDescription: config.siteDescription || '',
          siteKeywords: config.siteKeywords || '',
          logoUrl: config.logoUrl || '/logo.webp',
          faviconUrl: config.faviconUrl || '/favicon.webp',
          defaultTheme: config.defaultTheme || 'system',
          linkTarget: config.linkTarget || '_blank',
          heroTitle: config.heroTitle || '',
          heroSubtitle: config.heroSubtitle || '',
          searchPlaceholder: config.searchPlaceholder || '',
          footerAbout: config.footerAbout || '',
          footerIcp: config.footerIcp || '',
          footerCopyright: config.footerCopyright || '',
        });
      }
    }
    loadConfig()
  }, [form])

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const siteConfigService = new SiteConfigService();
      // 转换为完整的 SiteConfig 格式
      const fullConfig = {
        id: 'default',
        ...values,
        showEditorPicks: true,
        showLatestTools: true,
        showCategories: true,
        showSearch: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await siteConfigService.updateSiteConfig(fullConfig as any);
      toast({
        title: "成功",
        description: "站点信息已保存",
      });
    } catch (error) {
      toast({
        title: "错误",
        description: "保存失败",
        variant: "destructive",
      });
    }
  }

  return (
    <>
      <div className="space-y-6">
        <Tabs defaultValue="basic" className="space-y-4">
          <TabsList>
            <TabsTrigger value="basic">基本信息</TabsTrigger>
            <TabsTrigger value="appearance">外观设置</TabsTrigger>
            <TabsTrigger value="navigation">导航设置</TabsTrigger>
          </TabsList>
          <TabsContent value="basic">
            <Card>
              <CardHeader>
                <CardTitle>基本信息</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                    <FormField
                      control={form.control}
                      name="siteTitle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>网站标题</FormLabel>
                          <FormControl>
                            <Input placeholder="输入网站标题" {...field} />
                          </FormControl>
                          <FormDescription>
                            这将显示在浏览器标签页和搜索结果中
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="siteDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>网站描述</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="输入网站描述"
                              className="resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            网站的简短描述，用于SEO和分享
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="siteKeywords"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>关键词</FormLabel>
                          <FormControl>
                            <Input placeholder="关键词1, 关键词2, 关键词3" {...field} />
                          </FormControl>
                          <FormDescription>
                            用逗号分隔的关键词，用于SEO
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-start">
                      <Button type="submit">保存设置</Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle>外观设置</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                    <FormField
                      control={form.control}
                      name="logoUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Logo URL</FormLabel>
                          <FormControl>
                            <Input placeholder="/logo.webp 或 https://..." {...field} />
                          </FormControl>
                          <FormDescription>
                            网站Logo的URL地址
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="faviconUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Favicon URL</FormLabel>
                          <FormControl>
                            <Input placeholder="/favicon.webp 或 https://..." {...field} />
                          </FormControl>
                          <FormDescription>
                            网站图标的URL地址
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="defaultTheme"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>默认主题</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="选择默认主题" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="light">浅色</SelectItem>
                              <SelectItem value="dark">深色</SelectItem>
                              <SelectItem value="system">跟随系统</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            网站的默认显示主题
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-start">
                      <Button type="submit">保存设置</Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="navigation">
            <Card>
              <CardHeader>
                <CardTitle>导航设置</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                    <FormField
                      control={form.control}
                      name="linkTarget"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>链接打开方式</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="选择链接打开方式" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="_blank">新窗口打开</SelectItem>
                              <SelectItem value="_self">当前窗口打开</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            点击导航链接时的默认打开方式
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="heroTitle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>首页标题</FormLabel>
                          <FormControl>
                            <Input placeholder="发现优质在线工具" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="heroSubtitle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>首页副标题</FormLabel>
                          <FormControl>
                            <Input placeholder="汇集全网最佳在线工具" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="searchPlaceholder"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>搜索框占位符</FormLabel>
                          <FormControl>
                            <Input placeholder="搜索工具..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-start">
                      <Button type="submit">保存设置</Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      <Toaster />
    </>
  )
}