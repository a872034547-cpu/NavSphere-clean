/**
 * 免登录/免费检测服务
 * 通过 HTTP 响应分析和页面内容分析检测工具属性
 */

import axios from 'axios';
import * as cheerio from 'cheerio';

// 检测结果
export interface DetectionResult {
  url: string;
  isLoginFree: boolean | null; // null 表示无法确定
  isFree: boolean | null;
  loginFreeReason?: string;
  freeReason?: string;
  confidence: number; // 0-1 置信度
  responseTime: number;
  statusCode: number;
  error?: string;
}

// 检测配置
export interface DetectionConfig {
  timeout: number;
  maxRedirects: number;
  userAgent: string;
}

// 默认配置
const DEFAULT_CONFIG: DetectionConfig = {
  timeout: 10000,
  maxRedirects: 5,
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
};

// 需要登录的关键词（中文）
const LOGIN_REQUIRED_KEYWORDS_CN = [
  '请登录', '请先登录', '需要登录', '登录后使用', '登录后查看',
  '请注册', '注册后使用', '登录/注册', '登录 | 注册',
  '账号登录', '用户登录', '微信登录', '扫码登录',
  '登录后继续', '登录后下载', '登录后查看完整内容',
];

// 需要登录的关键词（英文）
const LOGIN_REQUIRED_KEYWORDS_EN = [
  'sign in', 'log in', 'login required', 'please login',
  'sign up to continue', 'create an account', 'register now',
  'login to continue', 'sign in to download', 'authentication required',
];

// 免登录指示关键词（表示可以直接使用）
const LOGIN_FREE_INDICATORS = [
  '开始使用', '立即使用', '免费使用', '在线使用',
  '上传文件', '选择文件', '开始转换', '开始压缩',
  'start now', 'try now', 'use for free', 'get started',
  'upload', 'choose file', 'drag and drop',
];

// 付费/订阅关键词（中文）
const PAID_KEYWORDS_CN = [
  '付费', '订阅', '会员', 'VIP', '开通会员', '升级会员',
  '付费解锁', '付费下载', '会员专享', '会员免费',
  '专业版', '高级版', '企业版', '付费版本',
  '按次付费', '购买额度', '充值', '套餐',
];

// 付费/订阅关键词（英文）
const PAID_KEYWORDS_EN = [
  'premium', 'subscription', 'upgrade', 'pro version',
  'paid plan', 'pricing', 'subscribe now', 'unlock',
  'buy credits', 'purchase', 'enterprise', 'business plan',
];

// 免费指示关键词
const FREE_INDICATORS = [
  '免费', '完全免费', '永久免费', '无需付费',
  'free', 'free forever', 'no charge', 'completely free',
  '100% free', 'free to use',
];

// 功能限制关键词
const LIMITATION_KEYWORDS = [
  '免费用户', '免费版限制', '每日限制', '次数限制',
  'free tier', 'limited', 'daily limit', 'quota exceeded',
  'upgrade to remove', 'upgrade for unlimited',
];

/**
 * 检测 URL 是否需要登录
 */
async function detectLoginRequired(
  url: string,
  html: string,
  statusCode: number,
  redirectChain: string[]
): Promise<{ isLoginFree: boolean | null; reason: string }> {
  const $ = cheerio.load(html);
  const text = $.text().toLowerCase();
  const htmlLower = html.toLowerCase();

  // 1. 检查重定向链
  for (const redirectUrl of redirectChain) {
    const redirectLower = redirectUrl.toLowerCase();
    if (
      redirectLower.includes('/login') ||
      redirectLower.includes('/signin') ||
      redirectLower.includes('/auth') ||
      redirectLower.includes('/register') ||
      redirectLower.includes('/signup')
    ) {
      return { isLoginFree: false, reason: `重定向到登录页: ${redirectUrl}` };
    }
  }

  // 2. 检查 HTTP 状态码
  if (statusCode === 401 || statusCode === 403) {
    return { isLoginFree: false, reason: 'HTTP 状态码表示需要认证' };
  }

  // 3. 检查页面标题
  const title = $('title').text().toLowerCase();
  if (
    title.includes('登录') ||
    title.includes('注册') ||
    title.includes('sign in') ||
    title.includes('log in') ||
    title.includes('login')
  ) {
    return { isLoginFree: false, reason: '页面标题包含登录关键词' };
  }

  // 4. 检查登录表单
  const hasLoginForm =
    $('form[action*="login"]').length > 0 ||
    $('form[action*="signin"]').length > 0 ||
    $('input[type="password"]').length > 0 ||
    $('input[name*="password"]').length > 0 ||
    $('input[name*="email"]').length > 0 && $('input[name*="password"]').length > 0;

  // 5. 检查登录提示关键词
  const hasLoginPrompt =
    LOGIN_REQUIRED_KEYWORDS_CN.some(kw => text.includes(kw.toLowerCase())) ||
    LOGIN_REQUIRED_KEYWORDS_EN.some(kw => text.includes(kw));

  // 6. 检查免登录指示
  const hasLoginFreeIndicator =
    LOGIN_FREE_INDICATORS.some(kw => text.includes(kw.toLowerCase())) ||
    // 检查是否有上传按钮或操作按钮
    $('input[type="file"]').length > 0 ||
    $('button:contains("开始")').length > 0 ||
    $('button:contains("转换")').length > 0 ||
    $('button:contains("压缩")').length > 0;

  // 综合判断
  if (hasLoginPrompt && !hasLoginFreeIndicator) {
    return { isLoginFree: false, reason: '页面包含登录提示关键词' };
  }

  if (hasLoginForm && !hasLoginFreeIndicator) {
    // 有登录表单但没有明显的免登录指示，不确定
    return { isLoginFree: null, reason: '存在登录表单，但无法确定是否必须登录' };
  }

  if (hasLoginFreeIndicator) {
    return { isLoginFree: true, reason: '页面包含免登录使用指示' };
  }

  // 无法确定
  return { isLoginFree: null, reason: '无法确定是否需要登录' };
}

/**
 * 检测工具是否免费
 */
async function detectFree(
  url: string,
  html: string
): Promise<{ isFree: boolean | null; reason: string }> {
  const $ = cheerio.load(html);
  const text = $.text().toLowerCase();

  // 1. 检查付费关键词
  const hasPaidKeywords =
    PAID_KEYWORDS_CN.some(kw => text.includes(kw.toLowerCase())) ||
    PAID_KEYWORDS_EN.some(kw => text.includes(kw));

  // 2. 检查免费指示
  const hasFreeIndicators =
    FREE_INDICATORS.some(kw => text.includes(kw.toLowerCase()));

  // 3. 检查功能限制
  const hasLimitations =
    LIMITATION_KEYWORDS.some(kw => text.includes(kw.toLowerCase()));

  // 4. 检查价格/订阅区域
  const hasPricingSection =
    $('.pricing, #pricing, .plans, #plans, .subscription').length > 0 ||
    $('*:contains("价格")').filter((_, el) => $(el).children().length < 5).length > 0;

  // 综合判断
  if (hasFreeIndicators && !hasPaidKeywords) {
    return { isFree: true, reason: '页面明确标注免费' };
  }

  if (hasPaidKeywords && !hasFreeIndicators) {
    return { isFree: false, reason: '页面包含付费/订阅关键词' };
  }

  if (hasPricingSection && !hasFreeIndicators) {
    return { isFree: false, reason: '页面包含价格/订阅区域' };
  }

  if (hasLimitations) {
    return { isFree: null, reason: '存在功能限制，可能是免费增值模式' };
  }

  // 默认假设免费（大多数在线工具基础功能免费）
  return { isFree: true, reason: '未检测到付费信息，假设免费' };
}

/**
 * 计算置信度
 */
function calculateConfidence(
  loginFreeResult: { isLoginFree: boolean | null; reason: string },
  freeResult: { isFree: boolean | null; reason: string },
  statusCode: number
): number {
  let confidence = 0.5; // 基础置信度

  // HTTP 状态码正常增加置信度
  if (statusCode === 200) {
    confidence += 0.1;
  }

  // 明确的登录检测结果增加置信度
  if (loginFreeResult.isLoginFree !== null) {
    confidence += 0.2;
    if (loginFreeResult.reason.includes('重定向') || loginFreeResult.reason.includes('状态码')) {
      confidence += 0.1; // 技术性检测更可靠
    }
  }

  // 明确的免费检测结果增加置信度
  if (freeResult.isFree !== null) {
    confidence += 0.1;
    if (freeResult.reason.includes('明确标注')) {
      confidence += 0.1;
    }
  }

  return Math.min(confidence, 1);
}

/**
 * 检测单个 URL
 */
export async function detectUrl(
  url: string,
  config: Partial<DetectionConfig> = {}
): Promise<DetectionResult> {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  const startTime = Date.now();

  try {
    const redirectChain: string[] = [];
    let currentUrl = url;

    // 发送请求，跟踪重定向
    const response = await axios.get(url, {
      headers: {
        'User-Agent': finalConfig.userAgent,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
      timeout: finalConfig.timeout,
      maxRedirects: finalConfig.maxRedirects,
      validateStatus: () => true, // 接受所有状态码
      beforeRedirect: (options) => {
        redirectChain.push(options.url || '');
      },
    });

    const responseTime = Date.now() - startTime;
    const html = typeof response.data === 'string' ? response.data : '';
    const statusCode = response.status;

    // 执行检测
    const loginFreeResult = await detectLoginRequired(url, html, statusCode, redirectChain);
    const freeResult = await detectFree(url, html);
    const confidence = calculateConfidence(loginFreeResult, freeResult, statusCode);

    return {
      url,
      isLoginFree: loginFreeResult.isLoginFree,
      isFree: freeResult.isFree,
      loginFreeReason: loginFreeResult.reason,
      freeReason: freeResult.reason,
      confidence,
      responseTime,
      statusCode,
    };
  } catch (error) {
    const responseTime = Date.now() - startTime;
    return {
      url,
      isLoginFree: null,
      isFree: null,
      confidence: 0,
      responseTime,
      statusCode: 0,
      error: error instanceof Error ? error.message : '请求失败',
    };
  }
}

/**
 * 批量检测多个 URL
 */
export async function batchDetect(
  urls: string[],
  options: {
    concurrency?: number;
    delay?: number;
    onProgress?: (current: number, total: number, result: DetectionResult) => void;
  } = {}
): Promise<DetectionResult[]> {
  const { concurrency = 3, delay = 500, onProgress } = options;
  const results: DetectionResult[] = [];

  // 分批处理
  for (let i = 0; i < urls.length; i += concurrency) {
    const batch = urls.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(url => detectUrl(url))
    );

    for (let j = 0; j < batchResults.length; j++) {
      results.push(batchResults[j]);
      onProgress?.(i + j + 1, urls.length, batchResults[j]);
    }

    // 批次间延迟
    if (i + concurrency < urls.length && delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  return results;
}

/**
 * 筛选符合条件的工具
 */
export function filterValidTools(
  results: DetectionResult[],
  requireLoginFree: boolean = true,
  requireFree: boolean = true
): DetectionResult[] {
  return results.filter(result => {
    // 排除检测失败的
    if (result.error) return false;

    // 如果要求免登录，则排除明确需要登录的
    if (requireLoginFree && result.isLoginFree === false) return false;

    // 如果要求免费，则排除明确付费的
    if (requireFree && result.isFree === false) return false;

    return true;
  });
}

/**
 * 获取检测统计
 */
export function getDetectionStats(results: DetectionResult[]): {
  total: number;
  loginFree: number;
  loginRequired: number;
  loginUnknown: number;
  free: number;
  paid: number;
  freeUnknown: number;
  errors: number;
  avgConfidence: number;
  avgResponseTime: number;
} {
  const total = results.length;
  const loginFree = results.filter(r => r.isLoginFree === true).length;
  const loginRequired = results.filter(r => r.isLoginFree === false).length;
  const loginUnknown = results.filter(r => r.isLoginFree === null && !r.error).length;
  const free = results.filter(r => r.isFree === true).length;
  const paid = results.filter(r => r.isFree === false).length;
  const freeUnknown = results.filter(r => r.isFree === null && !r.error).length;
  const errors = results.filter(r => r.error).length;

  const validResults = results.filter(r => !r.error);
  const avgConfidence = validResults.length > 0
    ? validResults.reduce((sum, r) => sum + r.confidence, 0) / validResults.length
    : 0;
  const avgResponseTime = validResults.length > 0
    ? validResults.reduce((sum, r) => sum + r.responseTime, 0) / validResults.length
    : 0;

  return {
    total,
    loginFree,
    loginRequired,
    loginUnknown,
    free,
    paid,
    freeUnknown,
    errors,
    avgConfidence,
    avgResponseTime,
  };
}
