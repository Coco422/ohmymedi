import type { Medicine, MedicineDraft } from '@/types/models'
import { callCloudFunction, getAppSettings, isCloudEnabled } from './cloud'
import { genId, loadLocalDb, saveLocalDb } from './mockData'

export const medicineService = {
  async listByBox(boxId: string): Promise<Medicine[]> {
    if (isCloudEnabled()) {
      return callCloudFunction<Medicine[]>('medicine-service', {
        action: 'list',
        boxId,
      })
    }
    const db = loadLocalDb()
    return db.medicines.filter((m) => m.boxId === boxId && m.status === 'active')
  },

  async getById(id: string): Promise<Medicine | null> {
    if (isCloudEnabled()) {
      return callCloudFunction<Medicine | null>('medicine-service', {
        action: 'get',
        id,
      })
    }
    const db = loadLocalDb()
    return db.medicines.find((m) => m._id === id) ?? null
  },

  async create(boxId: string, draft: MedicineDraft): Promise<Medicine> {
    if (isCloudEnabled()) {
      return callCloudFunction<Medicine>('medicine-service', {
        action: 'create',
        boxId,
        data: draft,
      })
    }
    const db = loadLocalDb()
    const settings = getAppSettings()
    const item: Medicine = {
      ...draft,
      _id: genId('med'),
      boxId,
      status: draft.status || 'active',
      createdBy: settings.currentOpenid,
      updatedAt: new Date().toISOString(),
    }
    db.medicines.unshift(item)
    saveLocalDb(db)
    return item
  },

  async update(id: string, patch: Partial<MedicineDraft>): Promise<Medicine> {
    if (isCloudEnabled()) {
      return callCloudFunction<Medicine>('medicine-service', {
        action: 'update',
        id,
        data: patch,
      })
    }
    const db = loadLocalDb()
    const idx = db.medicines.findIndex((m) => m._id === id)
    if (idx === -1) throw new Error('药品不存在')
    const updated: Medicine = {
      ...db.medicines[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    }
    db.medicines[idx] = updated
    saveLocalDb(db)
    return updated
  },

  async adjustQuantity(id: string, delta: number): Promise<Medicine> {
    if (isCloudEnabled()) {
      return callCloudFunction<Medicine>('medicine-service', {
        action: 'adjustQuantity',
        id,
        delta,
      })
    }
    const db = loadLocalDb()
    const target = db.medicines.find((m) => m._id === id)
    if (!target) throw new Error('药品不存在')
    target.quantity = Math.max(0, Number((target.quantity + delta).toFixed(2)))
    target.updatedAt = new Date().toISOString()
    saveLocalDb(db)
    return { ...target }
  },

  async restock(id: string, addedQty: number, newExpiryDate?: string): Promise<Medicine> {
    if (isCloudEnabled()) {
      return callCloudFunction<Medicine>('medicine-service', {
        action: 'restock',
        id,
        addedQty,
        newExpiryDate,
      })
    }
    const db = loadLocalDb()
    const target = db.medicines.find((m) => m._id === id)
    if (!target) throw new Error('药品不存在')
    target.quantity = Math.max(0, target.quantity + addedQty)
    if (newExpiryDate) {
      target.expiryDate = newExpiryDate
      target.openedDate = undefined
      target.openedValidDays = undefined
    }
    target.status = 'active'
    target.updatedAt = new Date().toISOString()
    saveLocalDb(db)
    return { ...target }
  },

  async discard(id: string): Promise<void> {
    if (isCloudEnabled()) {
      await callCloudFunction('medicine-service', {
        action: 'discard',
        id,
      })
      return
    }
    const db = loadLocalDb()
    const target = db.medicines.find((m) => m._id === id)
    if (target) {
      target.status = 'discarded'
      target.updatedAt = new Date().toISOString()
      saveLocalDb(db)
    }
  },

  async remove(id: string): Promise<void> {
    if (isCloudEnabled()) {
      await callCloudFunction('medicine-service', {
        action: 'remove',
        id,
      })
      return
    }
    const db = loadLocalDb()
    db.medicines = db.medicines.filter((m) => m._id !== id)
    saveLocalDb(db)
  },
}
