/**
 * AI 采集 SSE API
 * 通过 Server-Sent Events 实时推送采集进度
 * 支持 SearXNG 搜索 + 免登录/免费检测 + 自动入库
 */

import { NextRequest } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { search, batchSearch, SearchResult } from '@/lib/collector/searxng';
import { detectUrl, batchDetect, DetectionResult, getDetectionStats, filterValidTools } from '@/lib/collector/detector';
import axios from 'axios';

// SSE 编码器
const encoder = new TextEncoder();

// 发送 SSE 消息
function sendEvent(controller: ReadableStreamDefaultController, event: string, data: Record<string, unknown>) {
  const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  controller.enqueue(encoder.encode(message));
}

// 发送日志
function sendLog(controller: ReadableStreamDefaultController, message: string, level: 'info' | 'warn' | 'error' = 'info') {
  sendEvent(controller, 'log', { message, level, timestamp: new Date().toISOString() });
}

// 发送进度
function sendProgress(controller: ReadableStreamDefaultController, progress: number, stage: string, details?: Record<string, unknown>) {
  sendEvent(controller, 'progress', { progress, stage, details, timestamp: new Date().toISOString() });
}

// 发送结果
function sendResult(controller: ReadableStreamDefaultController, result: Record<string, unknown>) {
  sendEvent(controller, 'result', result);
}

// 场景分类关键词映射
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  office: ['PDF', '文档', 'Word', 'Excel', 'PPT', '表格', '转换', '合并', '拆分', '压缩', 'pdf', 'document', 'office'],
  creative: ['图片', '视频', '音频', '抠图', '压缩', '裁剪', '格式转换', '设计', 'image', 'video', 'audio', 'edit', 'compress'],
  learning: ['AI', '翻译', '笔记', '学习', '学术', '知识', 'GPT', '智能', 'translate', 'ai', 'learning'],
  dev: ['JSON', '正则', '编码', '解码', '接口', '调试', '开发', '代码', 'json', 'regex', 'api', 'dev', 'code'],
  life: ['二维码', '单位', '换算', '查询', '天气', '汇率', '计算', 'qrcode', 'calculator', 'life'],
};

// 根据名称和描述自动分类
function categorizeTool(name: string, description: string): string {
  const text = `${name} ${description}`.toLowerCase();
  
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => text.includes(kw.toLowerCase()))) {
      return category;
    }
  }
  
  return 'life'; // 默认归入生活服务
}

// 搜索关键词列表
const SEARCH_KEYWORDS = [
  '免登录 在线工具',
  '免费 在线工具',
  '无需注册 工具网站',
  '免登录 图片压缩',
  '免登录 PDF转换',
  '免登录 视频下载',
  '免登录 二维码生成',
  '免费 JSON格式化',
  '免登录 在线翻译',
];

// AI 平台配置
const AI_PLATFORMS: Record<string, { url: string; model: string }> = {
  deepseek: { url: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  openai: { url: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  siliconflow: { url: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-72B-Instruct' },
};

// AI 提示词
const AI_PROMPT = `请推荐10个免登录的在线工具网站，要求：
1）不需要注册就能使用核心功能
2）完全免费
3）在线使用无需下载

请按以下格式输出，每行一个：
网站名称|网址|简短描述

例如：
TinyPNG|https://tinypng.com|在线图片压缩工具
ILovePDF|https://www.ilovepdf.com|PDF在线处理工具`;

// 解析 AI 回复
function parseAIResponse(content: string): Array<{ name: string; url: string; description: string }> {
  const tools: Array<{ name: string; url: string; description: string }> = [];
  const lines = content.split('\n').filter(line => line.trim());

  for (const line of lines) {
    const match = line.match(/([^|]+)\|([^|]+)\|(.+)/);
    if (match) {
      const name = match[1].trim();
      const urlMatch = match[2].match(/https?:\/\/[^\s]+/);
      const url = urlMatch ? urlMatch[0] : match[2].trim();
      const description = match[3].trim();

      if (url.startsWith('http')) {
        tools.push({ name, url, description });
      }
    } else {
      const urlMatch = line.match(/https?:\/\/[^\s<>"')\]]+/);
      if (urlMatch) {
        const url = urlMatch[0];
        const name = line.replace(urlMatch[0], '').replace(/[|｜、:：]/g, ' ').trim().substring(0, 30) || '未知工具';
        tools.push({ name, url, description: name });
      }
    }
  }

  return tools;
}

// 执行 AI 采集
async function runAICollect(
  controller: ReadableStreamDefaultController,
  config: { platform: string; apiKey: string; apiUrl?: string; model?: string }
): Promise<Array<{ name: string; url: string; description: string }>> {
  const { platform, apiKey, apiUrl, model } = config;
  const platformConfig = AI_PLATFORMS[platform] || AI_PLATFORMS.deepseek;
  
  // 自定义平台使用完整URL，否则使用预设配置
  let requestUrl: string;
  let modelName: string;
  
  if (platform === 'custom' && apiUrl) {
    // 自定义平台：apiUrl 应该是完整的 chat/completions 端点
    requestUrl = apiUrl.includes('/chat/completions') ? apiUrl : `${apiUrl.replace(/\/$/, '')}/chat/completions`;
    modelName = model || 'gpt-4o-mini';
  } else {
    // 预设平台
    requestUrl = `${apiUrl || platformConfig.url}/chat/completions`;
    modelName = model || platformConfig.model;
  }

  sendLog(controller, `开始 AI 采集，平台: ${platform}, 模型: ${modelName}, URL: ${requestUrl}`);

  try {
    const response = await axios.post(
      requestUrl,
      {
        model: modelName,
        messages: [
          { role: 'system', content: '你是一个工具推荐专家，专门推荐免登录、免费、好用的在线工具网站。请严格按照指定格式输出，不要添加额外内容。' },
          { role: 'user', content: AI_PROMPT }
        ],
        temperature: 0.7,
        max_tokens: 2000,
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 60000,
      }
    );

    const content = response.data?.choices?.[0]?.message?.content || '';
    const tools = parseAIResponse(content);
    
    sendLog(controller, `AI 返回 ${tools.length} 个工具推荐`);
    return tools;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : '未知错误';
    sendLog(controller, `AI 采集失败: ${errorMessage}`, 'error');
    throw error;
  }
}

// 执行 SearXNG 搜索采集
async function runSearXNGCollect(
  controller: ReadableStreamDefaultController,
  keywords: string[]
): Promise<Array<{ name: string; url: string; description: string; keyword: string }>> {
  sendLog(controller, `开始 SearXNG 搜索，关键词数量: ${keywords.length}`);

  const allResults: Array<{ name: string; url: string; description: string; keyword: string }> = [];
  const seenUrls = new Set<string>();

  for (let i = 0; i < keywords.length; i++) {
    const keyword = keywords[i];
    sendProgress(controller, Math.round((i / keywords.length) * 30), '搜索中', { keyword, current: i + 1, total: keywords.length });
    sendLog(controller, `搜索关键词: ${keyword}`);

    try {
      const results = await search(keyword, {
        maxResults: 15,
        onProgress: (message, data) => {
          sendLog(controller, `[SearXNG] ${message}`);
        },
      });

      for (const result of results) {
        if (!seenUrls.has(result.url)) {
          seenUrls.add(result.url);
          allResults.push({
            name: result.title,
            url: result.url,
            description: result.snippet || result.title,
            keyword,
          });
        }
      }

      sendLog(controller, `关键词 "${keyword}" 找到 ${results.length} 个结果`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      sendLog(controller, `搜索 "${keyword}" 失败: ${errorMessage}`, 'warn');
    }

    // 延迟避免频率限制
    if (i < keywords.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  sendLog(controller, `SearXNG 搜索完成，共找到 ${allResults.length} 个候选 URL`);
  return allResults;
}

// 执行检测
async function runDetection(
  controller: ReadableStreamDefaultController,
  urls: Array<{ name: string; url: string; description: string; keyword?: string }>
): Promise<Array<DetectionResult & { name: string; description: string; keyword?: string }>> {
  sendLog(controller, `开始检测 ${urls.length} 个 URL`);
  sendProgress(controller, 35, '检测中', { total: urls.length });

  const results: Array<DetectionResult & { name: string; description: string; keyword?: string }> = [];

  for (let i = 0; i < urls.length; i++) {
    const item = urls[i];
    const progress = 35 + Math.round((i / urls.length) * 40);
    sendProgress(controller, progress, '检测中', { url: item.url, current: i + 1, total: urls.length });

    try {
      const detection = await detectUrl(item.url);
      results.push({
        ...detection,
        name: item.name,
        description: item.description,
        keyword: item.keyword,
      });

      const status = detection.isLoginFree === false ? '❌ 需登录' :
                     detection.isFree === false ? '⚠️ 付费' :
                     detection.error ? '❌ 错误' : '✅ 通过';
      sendLog(controller, `检测 ${item.url}: ${status}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      sendLog(controller, `检测 ${item.url} 失败: ${errorMessage}`, 'warn');
    }

    // 延迟避免频率限制
    if (i < urls.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }

  return results;
}

// 扩展的检测结果类型
interface ExtendedDetectionResult extends DetectionResult {
  name: string;
  description: string;
  keyword?: string;
}

// 写入数据库
async function saveToDatabase(
  controller: ReadableStreamDefaultController,
  results: ExtendedDetectionResult[],
  requireLoginFree: boolean = true,
  requireFree: boolean = true
): Promise<{ added: number; skipped: number }> {
  sendLog(controller, '开始写入数据库');
  sendProgress(controller, 80, '入库中');

  const supabase = createServerClient();
  
  // 获取分类映射
  const { data: categories } = await supabase.from('categories').select('id');
  const categoryIds = (categories || []).map((c: { id: string }) => c.id);

  // 筛选符合条件的工具
  const validTools = results.filter(tool => {
    if (tool.error) return false;
    if (requireLoginFree && tool.isLoginFree === false) return false;
    if (requireFree && tool.isFree === false) return false;
    return true;
  });
  sendLog(controller, `筛选后剩余 ${validTools.length} 个符合条件的工具`);

  let added = 0;
  let skipped = 0;

  for (const tool of validTools) {
    try {
      // 检查是否已存在
      const { data: existing } = await supabase
        .from('pending_tools')
        .select('id')
        .eq('url', tool.url)
        .limit(1);

      if (existing && existing.length > 0) {
        skipped++;
        continue;
      }

      // 自动分类
      const categoryId = categorizeTool(tool.name, tool.description);

      // 写入 pending_tools 表
      const { error } = await supabase.from('pending_tools').insert({
        id: `pt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        name: tool.name,
        url: tool.url,
        category_id: categoryId,
        summary: tool.description,
        source_type: tool.keyword ? 'searxng' : 'ai',
        status: 'pending',
        detection_status: 'passed',
        detection_reason: `免登录: ${tool.loginFreeReason || '未知'}, 免费: ${tool.freeReason || '未知'}`,
        is_login_free: tool.isLoginFree,
        is_free: tool.isFree,
        source_keyword: tool.keyword,
        collected_at: new Date().toISOString(),
      });

      if (error) {
        sendLog(controller, `写入失败 ${tool.name}: ${error.message}`, 'warn');
        skipped++;
      } else {
        added++;
        sendLog(controller, `已添加: ${tool.name}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      sendLog(controller, `处理 ${tool.name} 失败: ${errorMessage}`, 'warn');
      skipped++;
    }
  }

  sendLog(controller, `入库完成: 新增 ${added}, 跳过 ${skipped}`);
  return { added, skipped };
}

// POST: 执行采集
export async function POST(request: NextRequest) {
  const body = await request.json();
  const {
    method = 'searxng', // 'searxng' | 'ai'
    keywords = SEARCH_KEYWORDS,
    aiConfig, // { platform, apiKey, apiUrl?, model? }
    requireLoginFree = true,
    requireFree = true,
  } = body;

  const stream = new ReadableStream({
    async start(controller) {
      try {
        sendLog(controller, '=== 开始采集任务 ===');
        sendProgress(controller, 0, '初始化');

        let candidates: Array<{ name: string; url: string; description: string; keyword?: string }>;

        // 步骤1: 采集候选 URL
        if (method === 'ai' && aiConfig) {
          candidates = await runAICollect(controller, aiConfig);
        } else {
          candidates = await runSearXNGCollect(controller, keywords);
        }

        if (candidates.length === 0) {
          sendLog(controller, '未找到任何候选 URL', 'warn');
          sendResult(controller, { success: false, message: '未找到任何候选 URL' });
          controller.close();
          return;
        }

        // 步骤2: 检测
        const detectionResults = await runDetection(controller, candidates);

        // 统计
        const stats = getDetectionStats(detectionResults);
        sendLog(controller, `检测统计: 总计 ${stats.total}, 免登录 ${stats.loginFree}, 免费 ${stats.free}, 错误 ${stats.errors}`);

        // 步骤3: 写入数据库
        const { added, skipped } = await saveToDatabase(
          controller,
          detectionResults,
          requireLoginFree,
          requireFree
        );

        // 完成
        sendProgress(controller, 100, '完成');
        sendResult(controller, {
          success: true,
          stats: {
            candidates: candidates.length,
            detected: detectionResults.length,
            passed: filterValidTools(detectionResults, requireLoginFree, requireFree).length,
            added,
            skipped,
            ...stats,
          },
        });
        sendLog(controller, '=== 采集任务完成 ===');

        controller.close();
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        sendLog(controller, `采集任务失败: ${errorMessage}`, 'error');
        sendResult(controller, { success: false, error: errorMessage });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

// GET: 获取采集配置
export async function GET() {
  return new Response(JSON.stringify({
    keywords: SEARCH_KEYWORDS,
    aiPlatforms: Object.entries(AI_PLATFORMS).map(([id, config]) => ({
      id,
      ...config,
    })),
  }), {
    headers: { 'Content-Type': 'application/json' },
  });
}
