/**
 * GitHub 项目解析器
 */

import type { RawToolData, CollectSource } from '../types'

interface GitHubRepo {
  full_name: string
  html_url: string
  description: string | null
  stargazers_count: number
  language: string | null
  topics: string[]
  homepage: string | null
}

interface GitHubSearchResponse {
  total_count: number
  items: GitHubRepo[]
}

// 搜索 GitHub 项目
export async function searchGitHubProjects(
  query: string,
  options: {
    language?: string
    stars?: string
    sort?: 'stars' | 'updated'
    order?: 'asc' | 'desc'
    perPage?: number
  } = {}
): Promise<RawToolData[]> {
  const params = new URLSearchParams({
    q: query,
    sort: options.sort || 'stars',
    order: options.order || 'desc',
    per_page: String(options.perPage || 30)
  })

  if (options.language) {
    params.set('q', `${query} language:${options.language}`)
  }

  if (options.stars) {
    params.set('q', `${params.get('q')} stars:>${options.stars}`)
  }

  try {
    const response = await fetch(
      `https://api.github.com/search/repositories?${params}`,
      {
        headers: {
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'NavSphere-Collector'
        }
      }
    )

    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.status}`)
    }

    const data: GitHubSearchResponse = await response.json()
    
    return data.items.map(repo => ({
      title: repo.full_name,
      url: repo.homepage || repo.html_url,
      description: repo.description || undefined,
      icon: `https://github.com/${repo.full_name.split('/')[0]}.png`,
      source: 'github',
      collectedAt: new Date().toISOString(),
      metadata: {
        stars: repo.stargazers_count,
        language: repo.language,
        topics: repo.topics
      }
    }))
  } catch (error) {
    console.error('Error searching GitHub:', error)
    return []
  }
}

// 解析 GitHub README 中的工具列表
export async function parseGitHubReadme(
  repoFullName: string
): Promise<RawToolData[]> {
  const results: RawToolData[] = []

  try {
    // 获取 README 内容
    const response = await fetch(
      `https://api.github.com/repos/${repoFullName}/readme`,
      {
        headers: {
          'Accept': 'application/vnd.github.v3.raw',
          'User-Agent': 'NavSphere-Collector'
        }
      }
    )

    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.status}`)
    }

    const readme = await response.text()
    
    // 解析 Markdown 中的链接
    const linkPattern = /\[([^\]]+)\]\(([^)]+)\)/g
    let match

    while ((match = linkPattern.exec(readme)) !== null) {
      const title = match[1]
      const url = match[2]

      // 过滤掉内部链接和无效链接
      if (url.startsWith('http://') || url.startsWith('https://')) {
        results.push({
          title: title.replace(/[*_`]/g, '').trim(),
          url,
          source: `github-${repoFullName}`,
          collectedAt: new Date().toISOString()
        })
      }
    }
  } catch (error) {
    console.error(`Error parsing GitHub README for ${repoFullName}:`, error)
  }

  return results
}

// 获取 GitHub trending 项目
export async function getGitHubTrending(
  language?: string,
  since: 'daily' | 'weekly' | 'monthly' = 'daily'
): Promise<RawToolData[]> {
  try {
    // 使用非官方 API（注意：可能不稳定）
    const url = `https://api.gitterapp.com/repositories?language=${language || ''}&since=${since}`
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'NavSphere-Collector'
      }
    })

    if (!response.ok) {
      throw new Error(`Trending API error: ${response.status}`)
    }

    const data = await response.json()
    
    return data.map((repo: any) => ({
      title: repo.name,
      url: repo.url,
      description: repo.description,
      icon: repo.avatar,
      source: 'github-trending',
      collectedAt: new Date().toISOString(),
      metadata: {
        stars: repo.stars,
        language: repo.language
      }
    }))
  } catch (error) {
    console.error('Error fetching GitHub trending:', error)
    return []
  }
}

export default {
  searchGitHubProjects,
  parseGitHubReadme,
  getGitHubTrending
}