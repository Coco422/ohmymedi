import type { AppSettings } from '@/types/models'

const SETTINGS_KEY = 'ohmymedi_settings_v1'

export const DEFAULT_SETTINGS: AppSettings = {
  warningDays: 30,
  // 填入你的微信云开发环境 ID（如 cloud1-xxxx）即可切换为云端同步模式；留空则使用本地演示模式
  cloudEnvId: '',
  // 微信订阅消息模板 ID（在微信小程序后台“订阅消息”中申请后填入）
  subscribeTemplateId: '',
  userNickName: '我',
  currentOpenid: 'local_owner_001',
}

let cloudReady = false

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = uni.getStorageSync(key)
    if (raw) {
      return typeof raw === 'string' ? (JSON.parse(raw) as T) : (raw as T)
    }
  } catch {
    // ignore storage errors in non-uni environments
  }
  return fallback
}

function writeStorage<T>(key: string, val: T): void {
  try {
    uni.setStorageSync(key, JSON.stringify(val))
  } catch {
    // ignore
  }
}

export function getAppSettings(): AppSettings {
  const saved = readStorage<Partial<AppSettings>>(SETTINGS_KEY, {})
  return { ...DEFAULT_SETTINGS, ...saved }
}

export function saveAppSettings(patch: Partial<AppSettings>): AppSettings {
  const next = { ...getAppSettings(), ...patch }
  writeStorage(SETTINGS_KEY, next)
  if (patch.cloudEnvId !== undefined) {
    cloudReady = false
    initCloud()
  }
  return next
}

interface WxCloudClient {
  init: (options: { env: string; traceUser?: boolean }) => void
  callFunction: (options: {
    name: string
    data?: Record<string, unknown>
  }) => Promise<{ result: unknown }>
  uploadFile: (options: { cloudPath: string; filePath: string }) => Promise<{ fileID: string }>
}

function getWxCloud(): WxCloudClient | null {
  const g = globalThis as unknown as { wx?: { cloud?: WxCloudClient } }
  return g.wx?.cloud ?? null
}

export function initCloud(): boolean {
  const settings = getAppSettings()
  const wxCloud = getWxCloud()
  if (!settings.cloudEnvId || !wxCloud) {
    cloudReady = false
    return false
  }
  try {
    wxCloud.init({
      env: settings.cloudEnvId,
      traceUser: true,
    })
    cloudReady = true
    return true
  } catch {
    cloudReady = false
    return false
  }
}

export function isCloudEnabled(): boolean {
  const settings = getAppSettings()
  return Boolean(settings.cloudEnvId && cloudReady && getWxCloud())
}

export interface CloudResponse<T> {
  ok: boolean
  data?: T
  message?: string
}

export async function callCloudFunction<T>(
  name: string,
  data: Record<string, unknown>,
): Promise<T> {
  const wxCloud = getWxCloud()
  if (!wxCloud || !isCloudEnabled()) {
    throw new Error('CLOUD_NOT_ENABLED')
  }
  const res = await wxCloud.callFunction({
    name,
    data,
  })
  const payload = res.result as CloudResponse<T> | undefined
  if (!payload || !payload.ok) {
    throw new Error(payload?.message || `云函数 ${name} 调用失败`)
  }
  return payload.data as T
}

export async function uploadImageToCloud(localFilePath: string): Promise<string> {
  const wxCloud = getWxCloud()
  if (!wxCloud || !isCloudEnabled()) {
    return localFilePath
  }
  const ext = localFilePath.split('.').pop() || 'jpg'
  const cloudPath = `medicines/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const res = await wxCloud.uploadFile({
    cloudPath,
    filePath: localFilePath,
  })
  return res.fileID
}

export async function requestSubscribeReminder(): Promise<boolean> {
  const settings = getAppSettings()
  if (!settings.subscribeTemplateId) {
    return false
  }
  return new Promise((resolve) => {
    const u = uni as unknown as {
      requestSubscribeMessage?: (opts: {
        tmplIds: string[]
        success: (res: Record<string, string>) => void
        fail: () => void
      }) => void
    }
    if (!u.requestSubscribeMessage) {
      resolve(false)
      return
    }
    u.requestSubscribeMessage({
      tmplIds: [settings.subscribeTemplateId],
      success: (res) => {
        resolve(res[settings.subscribeTemplateId] === 'accept')
      },
      fail: () => resolve(false),
    })
  })
}
