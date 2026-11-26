import type { DailyScheduleItem, MedicationLog, Reminder } from '@/types/models'
import { getDayOfWeek } from './date'

export function isReminderActiveOnDate(reminder: Reminder, dateStr: string): boolean {
  if (!reminder.enabled) return false
  if (reminder.startDate && dateStr < reminder.startDate) return false
  if (reminder.endDate && dateStr > reminder.endDate) return false
  if (reminder.frequency === 'weekly') {
    const dow = getDayOfWeek(dateStr)
    return reminder.daysOfWeek.includes(dow)
  }
  return true
}

export function buildDailySchedule(
  reminders: Reminder[],
  logs: MedicationLog[],
  dateStr: string,
): DailyScheduleItem[] {
  const items: DailyScheduleItem[] = []

  const logIndex = new Map<string, MedicationLog>()
  for (const log of logs) {
    if (log.scheduledDate === dateStr) {
      logIndex.set(`${log.reminderId}__${log.scheduledTime}`, log)
    }
  }

  for (const reminder of reminders) {
    if (!isReminderActiveOnDate(reminder, dateStr)) continue
    const uniqueTimes = Array.from(new Set(reminder.times)).sort()
    for (const time of uniqueTimes) {
      const key = `${reminder._id}__${time}`
      const matchedLog = logIndex.get(key)
      items.push({
        key,
        reminderId: reminder._id,
        medicineId: reminder.medicineId,
        medicineName: reminder.medicineName,
        memberName: reminder.memberName,
        scheduledDate: dateStr,
        scheduledTime: time,
        dosage: reminder.dosage,
        status: matchedLog ? matchedLog.status : 'pending',
        takenAt: matchedLog?.takenAt,
        logId: matchedLog?._id,
      })
    }
  }

  return items.sort((a, b) => {
    if (a.scheduledTime !== b.scheduledTime) {
      return a.scheduledTime.localeCompare(b.scheduledTime)
    }
    return a.medicineName.localeCompare(b.medicineName)
  })
}

export function countScheduleStats(items: DailyScheduleItem[]) {
  const total = items.length
  const taken = items.filter((i) => i.status === 'taken').length
  const skipped = items.filter((i) => i.status === 'skipped').length
  const pending = total - taken - skipped
  return { total, taken, skipped, pending }
}
