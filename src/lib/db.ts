/**
 * Supabase 数据服务层
 * 提供分类、工具、反馈、站点配置、采集系统的 CRUD 操作
 */

import { supabase, createServerClient } from './supabase'
import type { Category } from '@/types/category'
import type { Tool, CheckStatus } from '@/types/tool'
import type { Feedback, FeedbackStatus } from '@/types/feedback'
import type { SiteConfig, SiteConfigRaw, DEFAULT_SITE_CONFIG } from '@/types/site'
import type {
  CollectSource,
  CollectSourceRaw,
  PendingTool,
  PendingToolRaw,
  CollectHistory,
  CollectHistoryRaw,
  CollectSourceType,
  PendingToolStatus,
  CollectStatus,
  DetectionStatus
} from '@/types/collector'

// ========== 分类服务 ==========

export const categoryService = {
  // 获取所有分类
  async getAll(): Promise<Category[]> {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('order', { ascending: true })
    
    if (error) {
      console.error('获取分类失败:', error)
      return []
    }
    
    return data.map(item => ({
      id: item.id,
      name: item.name,
      icon: item.icon,
      description: item.description || '',
      order: item.order,
      enabled: item.enabled,
      createdAt: item.created_at,
      updatedAt: item.updated_at
    }))
  },

  // 根据 ID 获取分类
  async getById(id: string): Promise<Category | null> {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) {
      console.error('获取分类失败:', error)
      return null
    }
    
    return {
      id: data.id,
      name: data.name,
      icon: data.icon,
      description: data.description || '',
      order: data.order,
      enabled: data.enabled,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    }
  },

  // 添加分类（管理员）
  async add(category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<Category | null> {
    const serverClient = createServerClient()
    const id = category.id || `cat_${Date.now()}`
    
    const { data, error } = await serverClient
      .from('categories')
      .insert({
        id,
        name: category.name,
        icon: category.icon,
        description: category.description,
        order: category.order,
        enabled: category.enabled
      })
      .select()
      .single()
    
    if (error) {
      console.error('添加分类失败:', error)
      return null
    }
    
    return {
      id: data.id,
      name: data.name,
      icon: data.icon,
      description: data.description || '',
      order: data.order,
      enabled: data.enabled,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    }
  },

  // 更新分类（管理员）
  async update(id: string, updates: Partial<Category>): Promise<Category | null> {
    const serverClient = createServerClient()
    
    const updateData: Record<string, unknown> = {}
    if (updates.name !== undefined) updateData.name = updates.name
    if (updates.icon !== undefined) updateData.icon = updates.icon
    if (updates.description !== undefined) updateData.description = updates.description
    if (updates.order !== undefined) updateData.order = updates.order
    if (updates.enabled !== undefined) updateData.enabled = updates.enabled
    
    const { data, error } = await serverClient
      .from('categories')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()
    
    if (error) {
      console.error('更新分类失败:', error)
      return null
    }
    
    return {
      id: data.id,
      name: data.name,
      icon: data.icon,
      description: data.description || '',
      order: data.order,
      enabled: data.enabled,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    }
  },

  // 删除分类（管理员）
  async delete(id: string): Promise<boolean> {
    const serverClient = createServerClient()
    
    const { error } = await serverClient
      .from('categories')
      .delete()
      .eq('id', id)
    
    if (error) {
      console.error('删除分类失败:', error)
      return false
    }
    
    return true
  }
}

// ========== 工具服务 ==========

export const toolService = {
  // 获取所有工具
  async getAll(): Promise<Tool[]> {
    const { data, error } = await supabase
      .from('tools')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('获取工具失败:', error)
      return []
    }
    
    return data.map(item => mapToolFromDb(item))
  },

  // 获取启用的工具
  async getEnabled(): Promise<Tool[]> {
    const { data, error } = await supabase
      .from('tools')
      .select('*')
      .eq('enabled', true)
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('获取工具失败:', error)
      return []
    }
    
    return data.map(item => mapToolFromDb(item))
  },

  // 根据 ID 获取工具
  async getById(id: string): Promise<Tool | null> {
    const { data, error } = await supabase
      .from('tools')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) {
      console.error('获取工具失败:', error)
      return null
    }
    
    return mapToolFromDb(data)
  },

  // 根据分类获取工具
  async getByCategory(categoryId: string): Promise<Tool[]> {
    const { data, error } = await supabase
      .from('tools')
      .select('*')
      .eq('category_id', categoryId)
      .eq('enabled', true)
      .order('is_editor_pick', { ascending: false })
      .order('view_count', { ascending: false })
    
    if (error) {
      console.error('获取工具失败:', error)
      return []
    }
    
    return data.map(item => mapToolFromDb(item))
  },

  // 获取编辑推荐工具
  async getEditorPicks(limit: number = 10): Promise<Tool[]> {
    const { data, error } = await supabase
      .from('tools')
      .select('*')
      .eq('enabled', true)
      .eq('is_editor_pick', true)
      .limit(limit)
    
    if (error) {
      console.error('获取编辑推荐失败:', error)
      return []
    }
    
    return data.map(item => mapToolFromDb(item))
  },

  // 获取最新工具
  async getLatest(limit: number = 10): Promise<Tool[]> {
    const { data, error } = await supabase
      .from('tools')
      .select('*')
      .eq('enabled', true)
      .order('created_at', { ascending: false })
      .limit(limit)
    
    if (error) {
      console.error('获取最新工具失败:', error)
      return []
    }
    
    return data.map(item => mapToolFromDb(item))
  },

  // 搜索工具
  async search(query: string, filters?: {
    categoryId?: string
    isNoLogin?: boolean
    isFree?: boolean
    isChinese?: boolean
    mobileFriendly?: boolean
  }): Promise<Tool[]> {
    let queryBuilder = supabase
      .from('tools')
      .select('*')
      .eq('enabled', true)
    
    if (filters?.categoryId) {
      queryBuilder = queryBuilder.eq('category_id', filters.categoryId)
    }
    if (filters?.isNoLogin) {
      queryBuilder = queryBuilder.eq('is_no_login', true)
    }
    if (filters?.isFree) {
      queryBuilder = queryBuilder.eq('is_free', true)
    }
    if (filters?.isChinese) {
      queryBuilder = queryBuilder.eq('is_chinese', true)
    }
    if (filters?.mobileFriendly) {
      queryBuilder = queryBuilder.eq('mobile_friendly', true)
    }
    
    const { data, error } = await queryBuilder
    
    if (error) {
      console.error('搜索工具失败:', error)
      return []
    }
    
    // 客户端过滤搜索词
    const lowerQuery = query.toLowerCase()
    const filtered = data.filter(item => 
      item.name.toLowerCase().includes(lowerQuery) ||
      item.summary.toLowerCase().includes(lowerQuery) ||
      item.tags?.some((tag: string) => tag.toLowerCase().includes(lowerQuery))
    )
    
    return filtered.map(item => mapToolFromDb(item))
  },

  // 增加浏览量
  async incrementViewCount(id: string): Promise<void> {
    const { error } = await supabase.rpc('increment_view_count', { tool_id: id })
    
    if (error) {
      // 如果 RPC 不存在，使用直接更新
      const tool = await this.getById(id)
      if (tool) {
        await supabase
          .from('tools')
          .update({ view_count: tool.viewCount + 1 })
          .eq('id', id)
      }
    }
  },

  // 添加工具（管理员）
  async add(tool: Omit<Tool, 'id' | 'createdAt' | 'updatedAt' | 'viewCount'>): Promise<Tool | null> {
    const serverClient = createServerClient()
    const id = `tool_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    const { data, error } = await serverClient
      .from('tools')
      .insert({
        id,
        name: tool.name,
        url: tool.url,
        backup_url: tool.backupUrl,
        category_id: tool.categoryId,
        sub_category_name: tool.subCategoryName,
        tags: tool.tags,
        summary: tool.summary,
        target_audience: tool.targetAudience,
        usage_scenario: tool.usageScenario,
        is_no_login: tool.isNoLogin,
        is_free: tool.isFree,
        is_chinese: tool.isChinese,
        no_download: tool.noDownload,
        mobile_friendly: tool.mobileFriendly,
        has_export_limit: tool.hasExportLimit,
        supports_batch: tool.supportsBatch,
        detail_intro: tool.detailIntro,
        usage_steps: tool.usageSteps,
        precautions: tool.precautions,
        alternative_tools: tool.alternativeTools,
        check_status: tool.checkStatus,
        last_check_time: tool.lastCheckTime,
        is_editor_pick: tool.isEditorPick,
        enabled: tool.enabled
      })
      .select()
      .single()
    
    if (error) {
      console.error('添加工具失败:', error)
      return null
    }
    
    return mapToolFromDb(data)
  },

  // 更新工具（管理员）
  async update(id: string, updates: Partial<Tool>): Promise<Tool | null> {
    const serverClient = createServerClient()
    
    const updateData: Record<string, unknown> = {}
    if (updates.name !== undefined) updateData.name = updates.name
    if (updates.url !== undefined) updateData.url = updates.url
    if (updates.backupUrl !== undefined) updateData.backup_url = updates.backupUrl
    if (updates.categoryId !== undefined) updateData.category_id = updates.categoryId
    if (updates.subCategoryName !== undefined) updateData.sub_category_name = updates.subCategoryName
    if (updates.tags !== undefined) updateData.tags = updates.tags
    if (updates.summary !== undefined) updateData.summary = updates.summary
    if (updates.targetAudience !== undefined) updateData.target_audience = updates.targetAudience
    if (updates.usageScenario !== undefined) updateData.usage_scenario = updates.usageScenario
    if (updates.isNoLogin !== undefined) updateData.is_no_login = updates.isNoLogin
    if (updates.isFree !== undefined) updateData.is_free = updates.isFree
    if (updates.isChinese !== undefined) updateData.is_chinese = updates.isChinese
    if (updates.noDownload !== undefined) updateData.no_download = updates.noDownload
    if (updates.mobileFriendly !== undefined) updateData.mobile_friendly = updates.mobileFriendly
    if (updates.hasExportLimit !== undefined) updateData.has_export_limit = updates.hasExportLimit
    if (updates.supportsBatch !== undefined) updateData.supports_batch = updates.supportsBatch
    if (updates.detailIntro !== undefined) updateData.detail_intro = updates.detailIntro
    if (updates.usageSteps !== undefined) updateData.usage_steps = updates.usageSteps
    if (updates.precautions !== undefined) updateData.precautions = updates.precautions
    if (updates.alternativeTools !== undefined) updateData.alternative_tools = updates.alternativeTools
    if (updates.checkStatus !== undefined) updateData.check_status = updates.checkStatus
    if (updates.lastCheckTime !== undefined) updateData.last_check_time = updates.lastCheckTime
    if (updates.isEditorPick !== undefined) updateData.is_editor_pick = updates.isEditorPick
    if (updates.enabled !== undefined) updateData.enabled = updates.enabled
    
    const { data, error } = await serverClient
      .from('tools')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()
    
    if (error) {
      console.error('更新工具失败:', error)
      return null
    }
    
    return mapToolFromDb(data)
  },

  // 删除工具（管理员）
  async delete(id: string): Promise<boolean> {
    const serverClient = createServerClient()
    
    const { error } = await serverClient
      .from('tools')
      .delete()
      .eq('id', id)
    
    if (error) {
      console.error('删除工具失败:', error)
      return false
    }
    
    return true
  },

  // 批量更新状态（管理员）
  async batchUpdateStatus(ids: string[], status: CheckStatus): Promise<boolean> {
    const serverClient = createServerClient()
    
    const { error } = await serverClient
      .from('tools')
      .update({ 
        check_status: status,
        last_check_time: new Date().toISOString()
      })
      .in('id', ids)
    
    if (error) {
      console.error('批量更新状态失败:', error)
      return false
    }
    
    return true
  }
}

// ========== 反馈服务 ==========

export const feedbackService = {
  // 获取所有反馈（管理员）
  async getAll(): Promise<Feedback[]> {
    const serverClient = createServerClient()
    
    const { data, error } = await serverClient
      .from('feedbacks')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('获取反馈失败:', error)
      return []
    }
    
    return data.map(item => ({
      id: item.id,
      toolId: item.tool_id,
      toolName: item.tool_name,
      reason: item.reason,
      status: item.status as FeedbackStatus,
      processedAt: item.processed_at,
      processedAction: item.processed_action,
      createdAt: item.created_at
    }))
  },

  // 获取待处理反馈（管理员）
  async getPending(): Promise<Feedback[]> {
    const serverClient = createServerClient()
    
    const { data, error } = await serverClient
      .from('feedbacks')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('获取待处理反馈失败:', error)
      return []
    }
    
    return data.map(item => ({
      id: item.id,
      toolId: item.tool_id,
      toolName: item.tool_name,
      reason: item.reason,
      status: item.status as FeedbackStatus,
      processedAt: item.processed_at,
      processedAction: item.processed_action,
      createdAt: item.created_at
    }))
  },

  // 添加反馈
  async add(feedback: Omit<Feedback, 'id' | 'status' | 'processedAt' | 'processedAction' | 'createdAt'>): Promise<Feedback | null> {
    const id = `fb_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    const { data, error } = await supabase
      .from('feedbacks')
      .insert({
        id,
        tool_id: feedback.toolId,
        tool_name: feedback.toolName,
        reason: feedback.reason,
        status: 'pending'
      })
      .select()
      .single()
    
    if (error) {
      console.error('添加反馈失败:', error)
      return null
    }
    
    return {
      id: data.id,
      toolId: data.tool_id,
      toolName: data.tool_name,
      reason: data.reason,
      status: data.status as FeedbackStatus,
      processedAt: data.processed_at,
      processedAction: data.processed_action,
      createdAt: data.created_at
    }
  },

  // 处理反馈（管理员）
  async process(id: string, action: string): Promise<boolean> {
    const serverClient = createServerClient()
    
    const { error } = await serverClient
      .from('feedbacks')
      .update({
        status: 'processed',
        processed_at: new Date().toISOString(),
        processed_action: action
      })
      .eq('id', id)
    
    if (error) {
      console.error('处理反馈失败:', error)
      return false
    }
    
    return true
  }
}

// ========== 统计服务 ==========

export const statsService = {
  // 获取统计数据
  async getStats(): Promise<{
    totalTools: number
    enabledTools: number
    editorPicks: number
    pendingFeedbacks: number
    normalStatus: number
    needLoginStatus: number
    failedStatus: number
  }> {
    const [toolsResult, feedbacksResult] = await Promise.all([
      supabase.from('tools').select('id, enabled, is_editor_pick, check_status'),
      supabase.from('feedbacks').select('id').eq('status', 'pending')
    ])
    
    const tools = toolsResult.data || []
    
    return {
      totalTools: tools.length,
      enabledTools: tools.filter(t => t.enabled).length,
      editorPicks: tools.filter(t => t.is_editor_pick).length,
      pendingFeedbacks: feedbacksResult.data?.length || 0,
      normalStatus: tools.filter(t => t.check_status === 'normal').length,
      needLoginStatus: tools.filter(t => t.check_status === 'need_login').length,
      failedStatus: tools.filter(t => t.check_status === 'suspected_failed').length
    }
  }
}

// ========== 站点配置服务 ==========

export const siteConfigService = {
  // 获取站点配置
  async get(): Promise<SiteConfig | null> {
    const { data, error } = await supabase
      .from('site_config')
      .select('*')
      .eq('id', 'default')
      .single()
    
    if (error) {
      console.error('获取站点配置失败:', error)
      return null
    }
    
    return mapSiteConfigFromDb(data as SiteConfigRaw)
  },

  // 更新站点配置
  async update(updates: Partial<Omit<SiteConfig, 'id' | 'createdAt' | 'updatedAt'>>): Promise<SiteConfig | null> {
    const serverClient = createServerClient()
    
    const updateData: Record<string, unknown> = {}
    if (updates.siteTitle !== undefined) updateData.site_title = updates.siteTitle
    if (updates.siteDescription !== undefined) updateData.site_description = updates.siteDescription
    if (updates.siteKeywords !== undefined) updateData.site_keywords = updates.siteKeywords
    if (updates.logoUrl !== undefined) updateData.logo_url = updates.logoUrl
    if (updates.faviconUrl !== undefined) updateData.favicon_url = updates.faviconUrl
    if (updates.defaultTheme !== undefined) updateData.default_theme = updates.defaultTheme
    if (updates.linkTarget !== undefined) updateData.link_target = updates.linkTarget
    if (updates.heroTitle !== undefined) updateData.hero_title = updates.heroTitle
    if (updates.heroSubtitle !== undefined) updateData.hero_subtitle = updates.heroSubtitle
    if (updates.searchPlaceholder !== undefined) updateData.search_placeholder = updates.searchPlaceholder
    if (updates.footerAbout !== undefined) updateData.footer_about = updates.footerAbout
    if (updates.footerIcp !== undefined) updateData.footer_icp = updates.footerIcp
    if (updates.footerCopyright !== undefined) updateData.footer_copyright = updates.footerCopyright
    if (updates.showEditorPicks !== undefined) updateData.show_editor_picks = updates.showEditorPicks
    if (updates.showLatestTools !== undefined) updateData.show_latest_tools = updates.showLatestTools
    if (updates.showCategories !== undefined) updateData.show_categories = updates.showCategories
    if (updates.showSearch !== undefined) updateData.show_search = updates.showSearch
    
    const { data, error } = await serverClient
      .from('site_config')
      .update(updateData)
      .eq('id', 'default')
      .select()
      .single()
    
    if (error) {
      console.error('更新站点配置失败:', error)
      return null
    }
    
    return mapSiteConfigFromDb(data as SiteConfigRaw)
  }
}

// ========== 采集源服务 ==========

export const collectSourceService = {
  // 获取所有采集源
  async getAll(): Promise<CollectSource[]> {
    const { data, error } = await supabase
      .from('collect_sources')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('获取采集源失败:', error)
      return []
    }
    
    return data.map(item => mapCollectSourceFromDb(item as CollectSourceRaw))
  },

  // 获取启用的采集源
  async getEnabled(): Promise<CollectSource[]> {
    const { data, error } = await supabase
      .from('collect_sources')
      .select('*')
      .eq('enabled', true)
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('获取启用的采集源失败:', error)
      return []
    }
    
    return data.map(item => mapCollectSourceFromDb(item as CollectSourceRaw))
  },

  // 根据 ID 获取采集源
  async getById(id: string): Promise<CollectSource | null> {
    const { data, error } = await supabase
      .from('collect_sources')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) {
      console.error('获取采集源失败:', error)
      return null
    }
    
    return mapCollectSourceFromDb(data as CollectSourceRaw)
  },

  // 添加采集源
  async add(source: Omit<CollectSource, 'createdAt' | 'updatedAt' | 'lastCollectAt' | 'collectCount'> & { id?: string }): Promise<CollectSource | null> {
    const serverClient = createServerClient()
    const id = source.id || `src_${Date.now()}`
    
    const { data, error } = await serverClient
      .from('collect_sources')
      .insert({
        id,
        name: source.name,
        type: source.type,
        url: source.url,
        config: source.config,
        enabled: source.enabled
      })
      .select()
      .single()
    
    if (error) {
      console.error('添加采集源失败:', error)
      return null
    }
    
    return mapCollectSourceFromDb(data as CollectSourceRaw)
  },

  // 更新采集源
  async update(id: string, updates: Partial<CollectSource>): Promise<CollectSource | null> {
    const serverClient = createServerClient()
    
    const updateData: Record<string, unknown> = {}
    if (updates.name !== undefined) updateData.name = updates.name
    if (updates.type !== undefined) updateData.type = updates.type
    if (updates.url !== undefined) updateData.url = updates.url
    if (updates.config !== undefined) updateData.config = updates.config
    if (updates.enabled !== undefined) updateData.enabled = updates.enabled
    if (updates.lastCollectAt !== undefined) updateData.last_collect_at = updates.lastCollectAt
    if (updates.collectCount !== undefined) updateData.collect_count = updates.collectCount
    
    const { data, error } = await serverClient
      .from('collect_sources')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()
    
    if (error) {
      console.error('更新采集源失败:', error)
      return null
    }
    
    return mapCollectSourceFromDb(data as CollectSourceRaw)
  },

  // 删除采集源
  async delete(id: string): Promise<boolean> {
    const serverClient = createServerClient()
    
    const { error } = await serverClient
      .from('collect_sources')
      .delete()
      .eq('id', id)
    
    if (error) {
      console.error('删除采集源失败:', error)
      return false
    }
    
    return true
  }
}

// ========== 待审核工具服务 ==========

export const pendingToolService = {
  // 获取待审核工具
  async getPending(): Promise<PendingTool[]> {
    const { data, error } = await supabase
      .from('pending_tools')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('获取待审核工具失败:', error)
      return []
    }
    
    return data.map(item => mapPendingToolFromDb(item as PendingToolRaw))
  },

  // 获取所有待审核工具（包括已处理）
  async getAll(): Promise<PendingTool[]> {
    const { data, error } = await supabase
      .from('pending_tools')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('获取待审核工具失败:', error)
      return []
    }
    
    return data.map(item => mapPendingToolFromDb(item as PendingToolRaw))
  },

  // 添加待审核工具
  async add(tool: Omit<PendingTool, 'id' | 'createdAt' | 'status' | 'reviewedAt' | 'reviewerNote'>): Promise<PendingTool | null> {
    const serverClient = createServerClient()
    const id = `pt_${Date.now()}`
    
    const { data, error } = await serverClient
      .from('pending_tools')
      .insert({
        id,
        name: tool.name,
        url: tool.url,
        category_id: tool.categoryId,
        tags: tool.tags,
        summary: tool.summary,
        source_id: tool.sourceId,
        source_type: tool.sourceType,
        raw_data: tool.rawData,
        status: 'pending'
      })
      .select()
      .single()
    
    if (error) {
      console.error('添加待审核工具失败:', error)
      return null
    }
    
    return mapPendingToolFromDb(data as PendingToolRaw)
  },

  // 审核工具（批准或拒绝）
  async review(id: string, action: 'approve' | 'reject', note?: string): Promise<boolean> {
    const serverClient = createServerClient()
    
    const { error } = await serverClient
      .from('pending_tools')
      .update({
        status: action === 'approve' ? 'approved' : 'rejected',
        reviewed_at: new Date().toISOString(),
        reviewer_note: note || null
      })
      .eq('id', id)
    
    if (error) {
      console.error('审核工具失败:', error)
      return false
    }
    
    return true
  },

  // 删除待审核工具
  async delete(id: string): Promise<boolean> {
    const serverClient = createServerClient()
    
    const { error } = await serverClient
      .from('pending_tools')
      .delete()
      .eq('id', id)
    
    if (error) {
      console.error('删除待审核工具失败:', error)
      return false
    }
    
    return true
  }
}

// ========== 采集历史服务 ==========

export const collectHistoryService = {
  // 获取采集历史
  async getRecent(limit: number = 20): Promise<CollectHistory[]> {
    const { data, error } = await supabase
      .from('collect_history')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(limit)
    
    if (error) {
      console.error('获取采集历史失败:', error)
      return []
    }
    
    return data.map(item => mapCollectHistoryFromDb(item as CollectHistoryRaw))
  },

  // 创建采集历史
  async create(history: Omit<CollectHistory, 'id' | 'startedAt' | 'completedAt'>): Promise<CollectHistory | null> {
    const serverClient = createServerClient()
    const id = `ch_${Date.now()}`
    
    const { data, error } = await serverClient
      .from('collect_history')
      .insert({
        id,
        source_id: history.sourceId,
        status: history.status,
        tools_found: history.toolsFound,
        tools_added: history.toolsAdded,
        error_message: history.errorMessage
      })
      .select()
      .single()
    
    if (error) {
      console.error('创建采集历史失败:', error)
      return null
    }
    
    return mapCollectHistoryFromDb(data as CollectHistoryRaw)
  },

  // 更新采集历史
  async update(id: string, updates: Partial<CollectHistory>): Promise<boolean> {
    const serverClient = createServerClient()
    
    const updateData: Record<string, unknown> = {}
    if (updates.status !== undefined) updateData.status = updates.status
    if (updates.toolsFound !== undefined) updateData.tools_found = updates.toolsFound
    if (updates.toolsAdded !== undefined) updateData.tools_added = updates.toolsAdded
    if (updates.errorMessage !== undefined) updateData.error_message = updates.errorMessage
    if (updates.completedAt !== undefined) updateData.completed_at = updates.completedAt
    
    const { error } = await serverClient
      .from('collect_history')
      .update(updateData)
      .eq('id', id)
    
    if (error) {
      console.error('更新采集历史失败:', error)
      return false
    }
    
    return true
  }
}

// ========== 辅助函数 ==========

function mapToolFromDb(item: Record<string, unknown>): Tool {
  return {
    id: item.id as string,
    name: item.name as string,
    url: item.url as string,
    backupUrl: item.backup_url as string | undefined,
    categoryId: item.category_id as string,
    subCategoryName: item.sub_category_name as string | undefined,
    tags: (item.tags as string[]) || [],
    summary: item.summary as string,
    targetAudience: (item.target_audience as string[]) || [],
    usageScenario: (item.usage_scenario as string[]) || [],
    isNoLogin: item.is_no_login as boolean,
    isFree: item.is_free as boolean,
    isChinese: item.is_chinese as boolean,
    noDownload: item.no_download as boolean,
    mobileFriendly: item.mobile_friendly as boolean,
    hasExportLimit: item.has_export_limit as boolean,
    supportsBatch: item.supports_batch as boolean,
    detailIntro: (item.detail_intro as string) || '',
    usageSteps: (item.usage_steps as string[]) || [],
    precautions: (item.precautions as string[]) || [],
    alternativeTools: (item.alternative_tools as string[]) || [],
    checkStatus: item.check_status as CheckStatus,
    lastCheckTime: (item.last_check_time as string) || '',
    isRedirected: (item.is_redirected as boolean) || false,
    redirectUrl: item.redirect_url as string | undefined,
    httpStatus: item.http_status as number | undefined,
    responseTime: item.response_time as number | undefined,
    viewCount: (item.view_count as number) || 0,
    isEditorPick: item.is_editor_pick as boolean,
    createdAt: item.created_at as string,
    updatedAt: item.updated_at as string,
    enabled: item.enabled as boolean
  }
}

function mapSiteConfigFromDb(item: SiteConfigRaw): SiteConfig {
  return {
    id: item.id,
    siteTitle: item.site_title,
    siteDescription: item.site_description,
    siteKeywords: item.site_keywords,
    logoUrl: item.logo_url,
    faviconUrl: item.favicon_url,
    defaultTheme: item.default_theme as 'light' | 'dark' | 'system',
    linkTarget: item.link_target as '_blank' | '_self',
    heroTitle: item.hero_title,
    heroSubtitle: item.hero_subtitle,
    searchPlaceholder: item.search_placeholder,
    footerAbout: item.footer_about,
    footerIcp: item.footer_icp || '',
    footerCopyright: item.footer_copyright,
    showEditorPicks: item.show_editor_picks,
    showLatestTools: item.show_latest_tools,
    showCategories: item.show_categories,
    showSearch: item.show_search,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  }
}

function mapCollectSourceFromDb(item: CollectSourceRaw): CollectSource {
  return {
    id: item.id,
    name: item.name,
    type: item.type as CollectSourceType,
    url: item.url,
    config: item.config,
    enabled: item.enabled,
    lastCollectAt: item.last_collect_at,
    collectCount: item.collect_count,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  }
}

function mapPendingToolFromDb(item: PendingToolRaw): PendingTool {
  return {
    id: item.id,
    name: item.name,
    url: item.url,
    categoryId: item.category_id,
    tags: item.tags || [],
    summary: item.summary || '',
    sourceId: item.source_id,
    sourceType: item.source_type,
    rawData: item.raw_data,
    status: item.status as PendingToolStatus,
    reviewedAt: item.reviewed_at,
    reviewerNote: item.reviewer_note,
    createdAt: item.created_at,
    // 新增检测字段
    detectionStatus: item.detection_status as DetectionStatus | null,
    detectionReason: item.detection_reason,
    isLoginFree: item.is_login_free,
    isFree: item.is_free,
    sourceKeyword: item.source_keyword,
    collectedAt: item.collected_at
  }
}

function mapCollectHistoryFromDb(item: CollectHistoryRaw): CollectHistory {
  return {
    id: item.id,
    sourceId: item.source_id,
    status: item.status as CollectStatus,
    toolsFound: item.tools_found,
    toolsAdded: item.tools_added,
    errorMessage: item.error_message,
    startedAt: item.started_at,
    completedAt: item.completed_at
  }
}