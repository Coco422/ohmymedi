import type { MedicineBox } from '@/types/models'
import { DEFAULT_LOCATIONS } from '@/utils/constants'
import { callCloudFunction, getAppSettings, isCloudEnabled } from './cloud'
import { genId, genInviteCode, loadLocalDb, saveLocalDb } from './mockData'

export const boxService = {
  async listBoxes(): Promise<{ boxes: MedicineBox[]; currentBoxId: string }> {
    if (isCloudEnabled()) {
      return callCloudFunction<{ boxes: MedicineBox[]; currentBoxId: string }>('box-service', {
        action: 'list',
      })
    }
    const db = loadLocalDb()
    return {
      boxes: db.boxes,
      currentBoxId: db.currentBoxId || db.boxes[0]?._id || '',
    }
  },

  async createBox(payload: { name: string; icon: string; locations?: string[] }): Promise<MedicineBox> {
    if (isCloudEnabled()) {
      return callCloudFunction<MedicineBox>('box-service', {
        action: 'create',
        ...payload,
      })
    }
    const db = loadLocalDb()
    const settings = getAppSettings()
    const now = new Date().toISOString()
    const box: MedicineBox = {
      _id: genId('box'),
      name: payload.name.trim(),
      icon: payload.icon || '🩺',
      ownerOpenid: settings.currentOpenid,
      inviteCode: genInviteCode(),
      locations:
        payload.locations && payload.locations.length > 0
          ? payload.locations
          : [...DEFAULT_LOCATIONS],
      members: [
        {
          openid: settings.currentOpenid,
          nickName: settings.userNickName || '我',
          role: 'owner',
          joinedAt: now,
        },
      ],
      createdAt: now,
    }
    db.boxes.push(box)
    db.currentBoxId = box._id
    saveLocalDb(db)
    return box
  },

  async switchBox(boxId: string): Promise<string> {
    if (isCloudEnabled()) {
      await callCloudFunction('box-service', { action: 'switch', boxId })
      return boxId
    }
    const db = loadLocalDb()
    db.currentBoxId = boxId
    saveLocalDb(db)
    return boxId
  },

  async joinByInviteCode(inviteCode: string, nickName?: string): Promise<MedicineBox> {
    const normalized = inviteCode.trim().toUpperCase()
    if (isCloudEnabled()) {
      return callCloudFunction<MedicineBox>('box-service', {
        action: 'join',
        inviteCode: normalized,
        nickName,
      })
    }
    const db = loadLocalDb()
    const settings = getAppSettings()
    const existing = db.boxes.find((b) => b.inviteCode.toUpperCase() === normalized)
    if (existing) {
      const alreadyIn = existing.members.some((m) => m.openid === settings.currentOpenid)
      if (!alreadyIn) {
        existing.members.push({
          openid: settings.currentOpenid,
          nickName: nickName || settings.userNickName || '新成员',
          role: 'member',
          joinedAt: new Date().toISOString(),
        })
      }
      db.currentBoxId = existing._id
      saveLocalDb(db)
      return existing
    }

    // 演示模式下允许输入任意 6 位邀请码模拟加入家人药箱
    if (!/^[A-Z0-9]{6}$/.test(normalized)) {
      throw new Error('请输入正确的 6 位字母数字邀请码')
    }
    const now = new Date().toISOString()
    const joinedBox: MedicineBox = {
      _id: genId('box'),
      name: `家人共享药箱 (${normalized})`,
      icon: '🏠',
      ownerOpenid: 'family_owner_demo',
      inviteCode: normalized,
      locations: [...DEFAULT_LOCATIONS],
      members: [
        {
          openid: 'family_owner_demo',
          nickName: '家人管理员',
          role: 'owner',
          joinedAt: now,
        },
        {
          openid: settings.currentOpenid,
          nickName: nickName || settings.userNickName || '我',
          role: 'member',
          joinedAt: now,
        },
      ],
      createdAt: now,
    }
    db.boxes.push(joinedBox)
    db.currentBoxId = joinedBox._id
    saveLocalDb(db)
    return joinedBox
  },

  async updateLocations(boxId: string, locations: string[]): Promise<MedicineBox> {
    const cleaned = Array.from(new Set(locations.map((l) => l.trim()).filter(Boolean)))
    if (isCloudEnabled()) {
      return callCloudFunction<MedicineBox>('box-service', {
        action: 'updateLocations',
        boxId,
        locations: cleaned,
      })
    }
    const db = loadLocalDb()
    const target = db.boxes.find((b) => b._id === boxId)
    if (!target) throw new Error('未找到对应药箱')
    target.locations = cleaned
    saveLocalDb(db)
    return { ...target }
  },

  async addMemberMock(boxId: string, nickName: string): Promise<MedicineBox> {
    const trimmed = nickName.trim()
    if (!trimmed) throw new Error('请输入成员昵称')
    if (isCloudEnabled()) {
      return callCloudFunction<MedicineBox>('box-service', {
        action: 'addMemberLabel',
        boxId,
        nickName: trimmed,
      })
    }
    const db = loadLocalDb()
    const target = db.boxes.find((b) => b._id === boxId)
    if (!target) throw new Error('未找到对应药箱')
    target.members.push({
      openid: genId('member'),
      nickName: trimmed,
      role: 'member',
      joinedAt: new Date().toISOString(),
    })
    saveLocalDb(db)
    return { ...target }
  },
}
