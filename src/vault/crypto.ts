/**
 * 加密存储模块
 * 使用 AES-256-GCM 加密算法保护敏感数据
 * 所有加密操作在浏览器端完成，密钥由用户密码派生
 */

// 加密配置
const ALGORITHM = 'AES-GCM'
const KEY_LENGTH = 256
const SALT_LENGTH = 16
const IV_LENGTH = 12
const ITERATIONS = 100000

// 加密数据结构
export interface EncryptedData {
  ciphertext: string  // Base64 编码的密文
  iv: string          // Base64 编码的初始化向量
  salt: string        // Base64 编码的盐值
  authTag: string     // Base64 编码的认证标签
}

// 账号条目
export interface AccountEntry {
  id: string
  siteName: string
  siteUrl: string
  username: string
  password: string    // 加密存储
  notes?: string
  category?: string
  createdAt: string
  updatedAt: string
  lastUsedAt?: string
}

// 存储结构
export interface VaultData {
  version: number
  entries: AccountEntry[]
  metadata: {
    createdAt: string
    updatedAt: string
    entryCount: number
  }
}

// 从密码派生加密密钥
async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  // 导入密码作为原始密钥
  const passwordKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  )
  
  // 派生加密密钥
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: ITERATIONS,
      hash: 'SHA-256'
    },
    passwordKey,
    { name: ALGORITHM, length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  )
}

// 加密数据
export async function encrypt(plaintext: string, password: string): Promise<EncryptedData> {
  // 生成随机盐和 IV
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH))
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH))
  
  // 派生密钥
  const key = await deriveKey(password, salt)
  
  // 加密
  const encodedPlaintext = new TextEncoder().encode(plaintext)
  const ciphertext = await crypto.subtle.encrypt(
    { name: ALGORITHM, iv: iv.buffer as ArrayBuffer },
    key,
    encodedPlaintext.buffer as ArrayBuffer
  )
  
  // 返回加密数据
  return {
    ciphertext: bufferToBase64(ciphertext),
    iv: bufferToBase64(iv),
    salt: bufferToBase64(salt),
    authTag: ''  // GCM 模式下认证标签已包含在密文中
  }
}

// 解密数据
export async function decrypt(encryptedData: EncryptedData, password: string): Promise<string> {
  // 解码盐和 IV
  const salt = base64ToBuffer(encryptedData.salt)
  const iv = base64ToBuffer(encryptedData.iv)
  
  // 派生密钥
  const key = await deriveKey(password, salt)
  
  // 解密
  const ciphertext = base64ToBuffer(encryptedData.ciphertext)
  const decrypted = await crypto.subtle.decrypt(
    { name: ALGORITHM, iv: iv.buffer as ArrayBuffer },
    key,
    ciphertext.buffer as ArrayBuffer
  )
  
  return new TextDecoder().decode(decrypted)
}

// 生成唯一 ID
export function generateId(): string {
  return crypto.randomUUID()
}

// Buffer 转 Base64
function bufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  return btoa(String.fromCharCode(...bytes))
}

// Base64 转 Buffer
function base64ToBuffer(base64: string): Uint8Array {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

// 验证密码强度
export function checkPasswordStrength(password: string): {
  score: number
  feedback: string[]
} {
  const feedback: string[] = []
  let score = 0
  
  if (password.length >= 8) {
    score += 1
  } else {
    feedback.push('密码长度至少 8 位')
  }
  
  if (password.length >= 12) {
    score += 1
  }
  
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) {
    score += 1
  } else {
    feedback.push('建议包含大小写字母')
  }
  
  if (/\d/.test(password)) {
    score += 1
  } else {
    feedback.push('建议包含数字')
  }
  
  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    score += 1
  } else {
    feedback.push('建议包含特殊字符')
  }
  
  return { score, feedback }
}

// 生成随机密码
export function generatePassword(options: {
  length?: number
  includeUppercase?: boolean
  includeLowercase?: boolean
  includeNumbers?: boolean
  includeSymbols?: boolean
} = {}): string {
  const {
    length = 16,
    includeUppercase = true,
    includeLowercase = true,
    includeNumbers = true,
    includeSymbols = true
  } = options
  
  let chars = ''
  if (includeLowercase) chars += 'abcdefghijklmnopqrstuvwxyz'
  if (includeUppercase) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  if (includeNumbers) chars += '0123456789'
  if (includeSymbols) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?'
  
  if (chars.length === 0) {
    chars = 'abcdefghijklmnopqrstuvwxyz'
  }
  
  const array = new Uint32Array(length)
  crypto.getRandomValues(array)
  
  let password = ''
  for (let i = 0; i < length; i++) {
    password += chars[array[i] % chars.length]
  }
  
  return password
}