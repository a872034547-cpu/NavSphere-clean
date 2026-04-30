/**
 * AI 采集 API
 * 支持两种方式：
 * 1. API 方式：通过 DeepSeek/OpenAI 等 API 获取工具推荐
 * 2. 浏览器方式：通过 Playwright 模拟浏览器访问 AI 网站
 */
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import axios from 'axios';

// AI 平台配置
const AI_PLATFORMS = {
  deepseek: {
    name: 'DeepSeek',
    url: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  openai: {
    name: 'OpenAI',
    url: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
  siliconflow: {
    name: '硅基流动',
    url: 'https://api.siliconflow.cn/v1',
    model: 'Qwen/Qwen2.5-72B-Instruct',
  },
  moonshot: {
    name: 'Moonshot',
    url: 'https://api.moonshot.cn/v1',
    model: 'moonshot-v1-8k',
  },
};

// AI 提示词模板
const AI_PROMPTS = {
  general: `请推荐10个免登录的在线工具网站，要求：
1）不需要注册就能使用核心功能
2）完全免费
3）在线使用无需下载

请按以下格式输出，每行一个：
网站名称|网址|简短描述

例如：
TinyPNG|https://tinypng.com|在线图片压缩工具
ILovePDF|https://www.ilovepdf.com|PDF在线处理工具`,

  category: (category: string) => `请推荐10个免登录的${category}在线工具网站，要求：
1）不需要注册就能使用核心功能
2）完全免费
3）在线使用无需下载

请按以下格式输出，每行一个：
网站名称|网址|简短描述`,

  custom: (query: string) => `请推荐10个免登录的在线工具网站，要求：
1）符合需求：${query}
2）不需要注册就能使用核心功能
3）完全免费

请按以下格式输出，每行一个：
网站名称|网址|简短描述`,
};

// 解析 AI 回复，提取工具信息
function parseAIResponse(content: string): Array<{name: string, url: string, description: string}> {
  const tools: Array<{name: string, url: string, description: string}> = [];
  const lines = content.split('\n').filter((line: string) => line.trim());
  
  for (const line of lines) {
    // 尝试匹配 "名称|网址|描述" 格式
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
      // 尝试从行中提取 URL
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

// API 方式采集
async function collectFromAPI(
  apiKey: string,
  apiUrl: string,
  model: string,
  prompt: string
): Promise<Array<{name: string, url: string, description: string}>> {
  try {
    const response = await axios.post(
      `${apiUrl}/chat/completions`,
      {
        model,
        messages: [
          { role: 'system', content: '你是一个工具推荐专家，专门推荐免登录、免费、好用的在线工具网站。请严格按照指定格式输出，不要添加额外内容。' },
          { role: 'user', content: prompt }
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
    return parseAIResponse(content);
  } catch (error) {
    console.error('AI API 调用失败:', error);
    // 提取更详细的错误信息
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const errorData = error.response?.data;
      const errorMessage = errorData?.error?.message || errorData?.message || error.message;
      
      if (status === 401) {
        throw new Error(`API Key 无效或未授权: ${errorMessage}`);
      } else if (status === 403) {
        throw new Error(`访问被拒绝，请检查 API Key 权限: ${errorMessage}`);
      } else if (status === 404) {
        throw new Error(`API 端点不存在，请检查 URL 是否正确: ${errorMessage}`);
      } else if (status === 429) {
        throw new Error(`请求过于频繁，请稍后重试: ${errorMessage}`);
      } else if (status === 500 || status === 502 || status === 503) {
        throw new Error(`API 服务器错误 (${status}): ${errorMessage}`);
      } else {
        throw new Error(`API 调用失败 (${status || '未知'}): ${errorMessage}`);
      }
    }
    throw error;
  }
}

// POST: 执行 AI 采集
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      method = 'api', // 'api' | 'browser'
      platform = 'deepseek',
      apiKey,
      apiUrl,
      model,
      promptType = 'general',
      category,
      customQuery,
    } = body;
    
    // 获取提示词
    let prompt: string;
    if (promptType === 'category' && category) {
      prompt = AI_PROMPTS.category(category);
    } else if (promptType === 'custom' && customQuery) {
      prompt = AI_PROMPTS.custom(customQuery);
    } else {
      prompt = AI_PROMPTS.general;
    }
    
    let tools: Array<{name: string, url: string, description: string}> = [];
    
    if (method === 'api') {
      // API 方式
      const key = apiKey || process.env.AI_API_KEY;
      
      // 处理自定义平台
      let url: string;
      let modelName: string;
      
      if (platform === 'custom') {
        // 自定义平台必须提供 apiUrl
        if (!apiUrl) {
          return NextResponse.json({
            error: '自定义平台需要提供 API URL',
            hint: '请在请求中传入 apiUrl 参数'
          }, { status: 400 });
        }
        // 处理 URL，去掉末尾的 /chat/completions（因为 collectFromAPI 会添加）
        url = apiUrl.replace(/\/chat\/completions$/i, '').replace(/\/$/, '');
        modelName = model || 'gpt-4o-mini';
      } else {
        // 预设平台
        const platformConfig = AI_PLATFORMS[platform as keyof typeof AI_PLATFORMS];
        url = apiUrl || process.env.AI_API_URL || platformConfig?.url;
        modelName = model || process.env.AI_MODEL || platformConfig?.model;
      }
      
      if (!key) {
        return NextResponse.json({
          error: '请配置 AI API Key',
          hint: '在环境变量中设置 AI_API_KEY，或在请求中传入 apiKey 参数'
        }, { status: 400 });
      }
      
      if (!url) {
        return NextResponse.json({
          error: '请配置 API URL',
          hint: '选择预设平台或在请求中传入 apiUrl 参数'
        }, { status: 400 });
      }
      
      tools = await collectFromAPI(key, url, modelName, prompt);
    } else {
      // 浏览器方式 - 返回提示，需要前端处理
      return NextResponse.json({
        error: '浏览器方式需要在前端执行',
        hint: '请使用 Playwright 在客户端执行',
        prompt,
        platforms: Object.keys(AI_PLATFORMS).map(k => ({
          id: k,
          ...AI_PLATFORMS[k as keyof typeof AI_PLATFORMS]
        }))
      }, { status: 400 });
    }
    
    // 写入数据库
    const supabase = createServerClient();
    const addedTools: Array<{name: string, url: string, description: string}> = [];
    const errors: string[] = [];
    
    // 获取分类映射
    const { data: categories } = await supabase.from('categories').select('id, slug');
    const categoryMap: Record<string, string> = {};
    (categories || []).forEach((c: { slug: string; id: string }) => { categoryMap[c.slug] = c.id; });
    
    for (const tool of tools) {
      try {
        // 检查是否已存在
        const { data: existing } = await supabase
          .from('tools')
          .select('id')
          .eq('url', tool.url)
          .limit(1);
        
        if (existing && existing.length > 0) {
          continue;
        }
        
        // 自动分类
        const text = (tool.name + ' ' + tool.description).toLowerCase();
        let categorySlug = 'other';
        const categoryKeywords: Record<string, string[]> = {
          'image': ['图片', '压缩', '裁剪', '抠图', '图片处理', 'image', 'compress', 'img'],
          'pdf': ['PDF', 'pdf', '文档', 'word', 'excel'],
          'video': ['视频', '音频', 'video', 'audio', 'mp4', 'mp3'],
          'text': ['文本', '翻译', 'text', 'markdown', '写作'],
          'ai': ['AI', '人工智能', 'GPT', '智能', '大模型'],
          'dev': ['JSON', '正则', '编码', '开发', 'json', 'api', 'developer'],
          'design': ['配色', '图标', '字体', '设计', 'design', 'color', 'icon'],
          'media': ['新媒体', '运营', '抖音', '小红书', '公众号'],
          'life': ['二维码', '换算', '查询', 'qrcode', 'calculator', '计算'],
          'webmaster': ['SEO', '站长', '域名', 'seo', 'domain', '服务器'],
        };
        
        for (const [cat, keywords] of Object.entries(categoryKeywords)) {
          if (keywords.some(kw => text.includes(kw.toLowerCase()))) {
            categorySlug = cat;
            break;
          }
        }
        
        const { error } = await supabase.from('tools').insert({
          name: tool.name,
          description: tool.description,
          url: tool.url,
          category_id: categoryMap[categorySlug] || null,
          status: 'approved',
          is_free: true,
          is_login_free: true,
          icon: `https://www.google.com/s2/favicons?domain=${new URL(tool.url).hostname}&sz=64`,
        });
        
        if (!error) {
          addedTools.push(tool);
        } else {
          errors.push(`${tool.name}: ${error.message}`);
        }
      } catch (e) {
        errors.push(`${tool.name}: 处理失败`);
      }
    }
    
    return NextResponse.json({
      success: true,
      toolsFound: tools.length,
      toolsAdded: addedTools.length,
      tools: addedTools,
      errors: errors.length > 0 ? errors : undefined,
    });
    
  } catch (error) {
    console.error('AI 采集失败:', error);
    return NextResponse.json({
      error: 'AI 采集失败',
      message: error instanceof Error ? error.message : '未知错误',
    }, { status: 500 });
  }
}

// GET: 获取 AI 平台列表
export async function GET() {
  return NextResponse.json({
    platforms: Object.entries(AI_PLATFORMS).map(([id, config]) => ({
      id,
      ...config,
    })),
    promptTypes: [
      { id: 'general', name: '通用推荐', description: '推荐各类免登录工具' },
      { id: 'category', name: '分类推荐', description: '按类别推荐工具' },
      { id: 'custom', name: '自定义', description: '根据需求推荐工具' },
    ],
    categories: [
      '图片工具', 'PDF工具', '视频音频', '文本处理', 
      'AI工具', '开发工具', '设计工具', '新媒体', '生活查询', '站长工具'
    ],
  });
}