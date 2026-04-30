/**
 * 本地存储管理模块
 * 使用 localStorage 存储加密的账号数据
 */

import type { VaultData, AccountEntry, EncryptedData } from './crypto'
import { encrypt, decrypt, generateId } from './crypto'

const STORAGE_KEY = 'navsphere_vault'
const VAULT_VERSION = 1

// 初始化存储库
export function initVault(): VaultData {
  return {
    version: VAULT_VERSION,
    entries: [],
    metadata: {
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      entryCount: 0
    }
  }
}

// 获取存储库数据
export function getVault(): VaultData | null {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    if (!data) return null
    
    const vault = JSON.parse(data) as VaultData
    return vault
  } catch {
    return null
  }
}

// 保存存储库数据
export function saveVault(vault: VaultData): void {
  vault.metadata.updatedAt = new Date().toISOString()
  vault.metadata.entryCount = vault.entries.length
  localStorage.setItem(STORAGE_KEY, JSON.stringify(vault))
}

// 加密并保存存储库
export async function saveVaultEncrypted(vault: VaultData, password: string): Promise<void> {
  const plaintext = JSON.stringify(vault)
  const encrypted = await encrypt(plaintext, password)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(encrypted))
}

// 解密并加载存储库
export async function loadVaultEncrypted(password: string): Promise<VaultData | null> {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    if (!data) return null
    
    const encrypted = JSON.parse(data) as EncryptedData
    const plaintext = await decrypt(encrypted, password)
    return JSON.parse(plaintext) as VaultData
  } catch {
    return null
  }
}

// 添加账号条目
export function addEntry(vault: VaultData, entry: Omit<AccountEntry, 'id' | 'createdAt' | 'updatedAt'>): AccountEntry {
  const now = new Date().toISOString()
  const newEntry: AccountEntry = {
    ...entry,
    id: generateId(),
    createdAt: now,
    updatedAt: now
  }
  
  vault.entries.push(newEntry)
  saveVault(vault)
  
  return newEntry
}

// 更新账号条目
export function updateEntry(vault: VaultData, id: string, updates: Partial<AccountEntry>): AccountEntry | null {
  const index = vault.entries.findIndex(e => e.id === id)
  if (index === -1) return null
  
  const entry = vault.entries[index]
  const updatedEntry: AccountEntry = {
    ...entry,
    ...updates,
    updatedAt: new Date().toISOString()
  }
  
  vault.entries[index] = updatedEntry
  saveVault(vault)
  
  return updatedEntry
}

// 删除账号条目
export function deleteEntry(vault: VaultData, id: string): boolean {
  const index = vault.entries.findIndex(e => e.id === id)
  if (index === -1) return false
  
  vault.entries.splice(index, 1)
  saveVault(vault)
  
  return true
}

// 搜索账号条目
export function searchEntries(vault: VaultData, query: string): AccountEntry[] {
  const lowerQuery = query.toLowerCase()
  return vault.entries.filter(entry => 
    entry.siteName.toLowerCase().includes(lowerQuery) ||
    entry.siteUrl.toLowerCase().includes(lowerQuery) ||
    entry.username.toLowerCase().includes(lowerQuery) ||
    (entry.notes && entry.notes.toLowerCase().includes(lowerQuery))
  )
}

// 按分类获取条目
export function getEntriesByCategory(vault: VaultData, category: string): AccountEntry[] {
  return vault.entries.filter(e => e.category === category)
}

// 获取所有分类
export function getCategories(vault: VaultData): string[] {
  const categories = new Set<string>()
  vault.entries.forEach(e => {
    if (e.category) categories.add(e.category)
  })
  return Array.from(categories)
}

// 导出存储库（JSON 格式）
export function exportVault(vault: VaultData): string {
  return JSON.stringify(vault, null, 2)
}

// 导入存储库
export function importVault(jsonData: string): VaultData | null {
  try {
    const vault = JSON.parse(jsonData) as VaultData
    if (!vault.version || !vault.entries || !vault.metadata) {
      throw new Error('Invalid vault format')
    }
    return vault
  } catch {
    return null
  }
}

// 清空存储库
export function clearVault(): void {
  localStorage.removeItem(STORAGE_KEY)
}