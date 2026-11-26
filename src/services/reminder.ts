import type { MedicationLog, MedicationLogStatus, Reminder, ReminderDraft } from '@/types/models'
import { formatTimeNow } from '@/utils/date'
import { callCloudFunction, isCloudEnabled } from './cloud'
import { genId, loadLocalDb, saveLocalDb } from './mockData'

export const reminderService = {
  async listByBox(boxId: string): Promise<{ reminders: Reminder[]; logs: MedicationLog[] }> {
    if (isCloudEnabled()) {
      return callCloudFunction<{ reminders: Reminder[]; logs: MedicationLog[] }>(
        'reminder-service',
        {
          action: 'list',
          boxId,
        },
      )
    }
    const db = loadLocalDb()
    return {
      reminders: db.reminders.filter((r) => r.boxId === boxId),
      logs: db.logs
        .filter((l) => l.boxId === boxId)
        .sort((a, b) =>
          `${b.scheduledDate} ${b.scheduledTime}`.localeCompare(
            `${a.scheduledDate} ${a.scheduledTime}`,
          ),
        ),
    }
  },

  async create(boxId: string, draft: ReminderDraft): Promise<Reminder> {
    if (isCloudEnabled()) {
      return callCloudFunction<Reminder>('reminder-service', {
        action: 'create',
        boxId,
        data: draft,
      })
    }
    const db = loadLocalDb()
    const reminder: Reminder = {
      ...draft,
      _id: genId('rem'),
      boxId,
      createdAt: new Date().toISOString(),
    }
    db.reminders.unshift(reminder)
    saveLocalDb(db)
    return reminder
  },

  async update(id: string, patch: Partial<ReminderDraft>): Promise<Reminder> {
    if (isCloudEnabled()) {
      return callCloudFunction<Reminder>('reminder-service', {
        action: 'update',
        id,
        data: patch,
      })
    }
    const db = loadLocalDb()
    const idx = db.reminders.findIndex((r) => r._id === id)
    if (idx === -1) throw new Error('提醒计划不存在')
    const updated: Reminder = {
      ...db.reminders[idx],
      ...patch,
    }
    db.reminders[idx] = updated
    saveLocalDb(db)
    return updated
  },

  async remove(id: string): Promise<void> {
    if (isCloudEnabled()) {
      await callCloudFunction('reminder-service', {
        action: 'remove',
        id,
      })
      return
    }
    const db = loadLocalDb()
    db.reminders = db.reminders.filter((r) => r._id !== id)
    saveLocalDb(db)
  },

  async logDose(payload: {
    boxId: string
    reminderId: string
    medicineId?: string
    medicineName: string
    memberName: string
    scheduledDate: string
    scheduledTime: string
    status: MedicationLogStatus
    deductStock?: boolean
    note?: string
  }): Promise<MedicationLog> {
    if (isCloudEnabled()) {
      return callCloudFunction<MedicationLog>('reminder-service', {
        action: 'logDose',
        ...payload,
      })
    }
    const db = loadLocalDb()
    const existing = db.logs.find(
      (l) =>
        l.reminderId === payload.reminderId &&
        l.scheduledDate === payload.scheduledDate &&
        l.scheduledTime === payload.scheduledTime,
    )
    const takenAt =
      payload.status === 'taken' ? `${payload.scheduledDate} ${formatTimeNow()}` : undefined

    let result: MedicationLog
    const wasAlreadyTaken = existing?.status === 'taken'

    if (existing) {
      existing.status = payload.status
      existing.takenAt = takenAt
      existing.note = payload.note
      result = { ...existing }
    } else {
      result = {
        _id: genId('log'),
        boxId: payload.boxId,
        reminderId: payload.reminderId,
        medicineId: payload.medicineId,
        medicineName: payload.medicineName,
        memberName: payload.memberName,
        scheduledDate: payload.scheduledDate,
        scheduledTime: payload.scheduledTime,
        status: payload.status,
        takenAt,
        note: payload.note,
      }
      db.logs.unshift(result)
    }

    // 首次打卡为已服用时，联动扣减药品余量（最小为 0）
    if (payload.status === 'taken' && !wasAlreadyTaken && payload.deductStock && payload.medicineId) {
      const med = db.medicines.find((m) => m._id === payload.medicineId)
      if (med && med.quantity > 0) {
        med.quantity = Math.max(0, med.quantity - 1)
        med.updatedAt = new Date().toISOString()
      }
    }

    saveLocalDb(db)
    return result
  },
}
