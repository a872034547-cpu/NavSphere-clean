/**
 * SearXNG 搜索服务
 * 支持多个公共实例轮询、自动故障转移、响应时间统计
 */

import axios from 'axios';
import * as cheerio from 'cheerio';
import { createServerClient } from '@/lib/supabase';

// SearXNG 实例配置
export interface SearXNGInstance {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  priority: number;
  lastSuccessAt: string | null;
  successCount: number;
  failCount: number;
  avgResponseTime: number | null;
}

// 搜索结果
export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  engine?: string;
}

// 搜索进度回调
export type ProgressCallback = (message: string, data?: Record<string, unknown>) => void;

// 默认 SearXNG 实例（备用）
const DEFAULT_INSTANCES: SearXNGInstance[] = [
  { id: 'searx1', name: 'Datenkrake', url: 'https://search.datenkrake.ch', enabled: true, priority: 1, lastSuccessAt: null, successCount: 0, failCount: 0, avgResponseTime: null },
  { id: 'searx2', name: 'Catboy', url: 'https://search.catboy.house', enabled: true, priority: 2, lastSuccessAt: null, successCount: 0, failCount: 0, avgResponseTime: null },
  { id: 'searx3', name: 'SearX', url: 'https://searx.be', enabled: true, priority: 3, lastSuccessAt: null, successCount: 0, failCount: 0, avgResponseTime: null },
  { id: 'searx4', name: 'Paulgo', url: 'https://paulgo.io', enabled: true, priority: 4, lastSuccessAt: null, successCount: 0, failCount: 0, avgResponseTime: null },
  { id: 'searx5', name: 'SearchOnMath', url: 'https://search.ononoki.org', enabled: true, priority: 5, lastSuccessAt: null, successCount: 0, failCount: 0, avgResponseTime: null },
];

// User-Agent 列表
const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
];

function getRandomUA(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

/**
 * 从数据库获取启用的 SearXNG 实例
 */
export async function getEnabledInstances(): Promise<SearXNGInstance[]> {
  try {
    const supabase = createServerClient();
    const { data, error } = await supabase
      .from('searxng_instances')
      .select('*')
      .eq('enabled', true)
      .order('priority', { ascending: true });

    if (error || !data || data.length === 0) {
      console.log('使用默认 SearXNG 实例列表');
      return DEFAULT_INSTANCES;
    }

    return data.map(item => ({
      id: item.id,
      name: item.name,
      url: item.url,
      enabled: item.enabled,
      priority: item.priority,
      lastSuccessAt: item.last_success_at,
      successCount: item.success_count,
      failCount: item.fail_count,
      avgResponseTime: item.avg_response_time,
    }));
  } catch (error) {
    console.error('获取 SearXNG 实例失败:', error);
    return DEFAULT_INSTANCES;
  }
}

/**
 * 更新实例统计信息
 */
async function updateInstanceStats(
  instanceId: string,
  success: boolean,
  responseTime: number
): Promise<void> {
  try {
    const supabase = createServerClient();
    
    // 获取当前统计
    const { data: current } = await supabase
      .from('searxng_instances')
      .select('success_count, fail_count, avg_response_time')
      .eq('id', instanceId)
      .single();

    if (!current) return;

    const newSuccessCount = success ? (current.success_count || 0) + 1 : current.success_count;
    const newFailCount = success ? current.fail_count : (current.fail_count || 0) + 1;
    
    // 计算新的平均响应时间
    let newAvgTime = current.avg_response_time;
    if (success && responseTime > 0) {
      const totalRequests = newSuccessCount;
      newAvgTime = Math.round(((current.avg_response_time || 0) * (totalRequests - 1) + responseTime) / totalRequests);
    }

    await supabase
      .from('searxng_instances')
      .update({
        success_count: newSuccessCount,
        fail_count: newFailCount,
        avg_response_time: newAvgTime,
        last_success_at: success ? new Date().toISOString() : undefined,
        updated_at: new Date().toISOString(),
      })
      .eq('id', instanceId);
  } catch (error) {
    console.error('更新实例统计失败:', error);
  }
}

/**
 * 使用单个实例执行搜索
 */
async function searchWithInstance(
  instance: SearXNGInstance,
  keyword: string,
  timeout: number = 15000
): Promise<{ results: SearchResult[]; responseTime: number }> {
  const startTime = Date.now();
  const searchUrl = `${instance.url}/search?q=${encodeURIComponent(keyword)}&format=html`;

  const response = await axios.get(searchUrl, {
    headers: {
      'User-Agent': getRandomUA(),
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    },
    timeout,
    validateStatus: (status) => status === 200,
  });

  const responseTime = Date.now() - startTime;
  const $ = cheerio.load(response.data);
  const results: SearchResult[] = [];

  // 解析搜索结果 - SearXNG HTML 格式
  $('.result').each((_, el) => {
    const titleEl = $(el).find('h3 a, .result-title a');
    const url = titleEl.attr('href') || '';
    const title = titleEl.text().trim();
    const snippet = $(el).find('.result-content, p').text().trim();
    const engine = $(el).find('.engine').text().trim();

    if (url && title && url.startsWith('http')) {
      results.push({ title, url, snippet, engine });
    }
  });

  // 备用解析方式
  if (results.length === 0) {
    $('article.result, .url_wrapper').each((_, el) => {
      const url = $(el).find('a').attr('href') || '';
      const title = $(el).find('h3, a').text().trim();
      const snippet = $(el).find('p, .content').text().trim();

      if (url && title && url.startsWith('http')) {
        results.push({ title, url, snippet });
      }
    });
  }

  return { results, responseTime };
}

/**
 * 执行搜索（带故障转移）
 */
export async function search(
  keyword: string,
  options: {
    maxResults?: number;
    timeout?: number;
    onProgress?: ProgressCallback;
  } = {}
): Promise<SearchResult[]> {
  const { maxResults = 20, timeout = 15000, onProgress } = options;
  const instances = await getEnabledInstances();

  if (instances.length === 0) {
    throw new Error('没有可用的 SearXNG 实例');
  }

  onProgress?.('开始搜索', { keyword, instanceCount: instances.length });

  // 按优先级排序，优先使用成功率高的实例
  const sortedInstances = [...instances].sort((a, b) => {
    const aSuccessRate = a.successCount / (a.successCount + a.failCount + 1);
    const bSuccessRate = b.successCount / (b.successCount + b.failCount + 1);
    return bSuccessRate - aSuccessRate || a.priority - b.priority;
  });

  const allResults: SearchResult[] = [];
  const seenUrls = new Set<string>();

  for (const instance of sortedInstances) {
    try {
      onProgress?.(`尝试实例: ${instance.name}`, { url: instance.url });

      const { results, responseTime } = await searchWithInstance(instance, keyword, timeout);

      // 更新统计
      await updateInstanceStats(instance.id, true, responseTime);

      onProgress?.(`实例 ${instance.name} 返回 ${results.length} 条结果`, {
        responseTime: `${responseTime}ms`,
      });

      // 去重添加结果
      for (const result of results) {
        if (!seenUrls.has(result.url)) {
          seenUrls.add(result.url);
          allResults.push(result);
        }
      }

      // 如果结果足够，提前返回
      if (allResults.length >= maxResults) {
        break;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      onProgress?.(`实例 ${instance.name} 失败: ${errorMessage}`, { error: true });
      
      // 更新失败统计
      await updateInstanceStats(instance.id, false, 0);

      // 继续尝试下一个实例
      continue;
    }
  }

  onProgress?.('搜索完成', { totalResults: allResults.length });

  return allResults.slice(0, maxResults);
}

/**
 * 批量搜索多个关键词
 */
export async function batchSearch(
  keywords: string[],
  options: {
    maxResultsPerKeyword?: number;
    delay?: number;
    onProgress?: ProgressCallback;
  } = {}
): Promise<Map<string, SearchResult[]>> {
  const { maxResultsPerKeyword = 10, delay = 2000, onProgress } = options;
  const results = new Map<string, SearchResult[]>();

  for (let i = 0; i < keywords.length; i++) {
    const keyword = keywords[i];
    onProgress?.(`搜索关键词 (${i + 1}/${keywords.length}): ${keyword}`);

    try {
      const keywordResults = await search(keyword, {
        maxResults: maxResultsPerKeyword,
        onProgress,
      });
      results.set(keyword, keywordResults);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      onProgress?.(`搜索失败: ${keyword}`, { error: errorMessage });
      results.set(keyword, []);
    }

    // 延迟避免频率限制
    if (i < keywords.length - 1) {
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  return results;
}

/**
 * 测试实例可用性
 */
export async function testInstance(instanceUrl: string): Promise<{
  available: boolean;
  responseTime: number;
  error?: string;
}> {
  const startTime = Date.now();

  try {
    const response = await axios.get(`${instanceUrl}/search?q=test&format=html`, {
      headers: { 'User-Agent': getRandomUA() },
      timeout: 10000,
      validateStatus: (status) => status === 200,
    });

    const responseTime = Date.now() - startTime;
    const $ = cheerio.load(response.data);

    // 检查是否有搜索结果
    const hasResults = $('.result, article').length > 0;

    return {
      available: hasResults,
      responseTime,
    };
  } catch (error) {
    const responseTime = Date.now() - startTime;
    return {
      available: false,
      responseTime,
      error: error instanceof Error ? error.message : '未知错误',
    };
  }
}

/**
 * 获取所有实例状态
 */
export async function getInstancesStatus(): Promise<Array<SearXNGInstance & { available: boolean }>> {
  const instances = await getEnabledInstances();
  const results: Array<SearXNGInstance & { available: boolean }> = [];

  for (const instance of instances) {
    const test = await testInstance(instance.url);
    results.push({
      ...instance,
      available: test.available,
    });
  }

  return results;
}
