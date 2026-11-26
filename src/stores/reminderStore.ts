import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type {
  DailyScheduleItem,
  MedicationLog,
  MedicationLogStatus,
  Reminder,
  ReminderDraft,
} from '@/types/models'
import { reminderService } from '@/services/reminder'
import { getTodayStr } from '@/utils/date'
import { buildDailySchedule, countScheduleStats } from '@/utils/reminder'
import { useBoxStore } from './boxStore'
import { useMedicineStore } from './medicineStore'

export const useReminderStore = defineStore('reminder', () => {
  const reminders = ref<Reminder[]>([])
  const logs = ref<MedicationLog[]>([])
  const loading = ref(false)
  const selectedDate = ref<string>(getTodayStr())

  const boxStore = useBoxStore()
  const medicineStore = useMedicineStore()

  const todaySchedule = computed<DailyScheduleItem[]>(() =>
    buildDailySchedule(reminders.value, logs.value, selectedDate.value),
  )

  const todayStats = computed(() => countScheduleStats(todaySchedule.value))

  async function fetchList(boxId?: string) {
    const targetBoxId = boxId || boxStore.currentBoxId
    if (!targetBoxId) return
    loading.value = true
    try {
      const res = await reminderService.listByBox(targetBoxId)
      reminders.value = res.reminders
      logs.value = res.logs
    } finally {
      loading.value = false
    }
  }

  async function createReminder(draft: ReminderDraft) {
    if (!boxStore.currentBoxId) throw new Error('请先选择药箱')
    const created = await reminderService.create(boxStore.currentBoxId, draft)
    reminders.value.unshift(created)
    return created
  }

  async function updateReminder(id: string, patch: Partial<ReminderDraft>) {
    const updated = await reminderService.update(id, patch)
    const idx = reminders.value.findIndex((r) => r._id === id)
    if (idx !== -1) reminders.value[idx] = updated
    return updated
  }

  async function toggleReminder(id: string, enabled: boolean) {
    return updateReminder(id, { enabled })
  }

  async function removeReminder(id: string) {
    await reminderService.remove(id)
    reminders.value = reminders.value.filter((r) => r._id !== id)
  }

  async function logDose(
    item: DailyScheduleItem,
    status: MedicationLogStatus,
    deductStock = true,
  ) {
    if (!boxStore.currentBoxId) return
    const saved = await reminderService.logDose({
      boxId: boxStore.currentBoxId,
      reminderId: item.reminderId,
      medicineId: item.medicineId,
      medicineName: item.medicineName,
      memberName: item.memberName,
      scheduledDate: item.scheduledDate,
      scheduledTime: item.scheduledTime,
      status,
      deductStock,
    })

    const idx = logs.value.findIndex(
      (l) =>
        l.reminderId === saved.reminderId &&
        l.scheduledDate === saved.scheduledDate &&
        l.scheduledTime === saved.scheduledTime,
    )
    if (idx === -1) {
      logs.value.unshift(saved)
    } else {
      logs.value[idx] = saved
    }

    if (status === 'taken' && deductStock && item.medicineId) {
      await medicineStore.fetchList(boxStore.currentBoxId)
    }
  }

  function findById(id: string): Reminder | undefined {
    return reminders.value.find((r) => r._id === id)
  }

  return {
    reminders,
    logs,
    loading,
    selectedDate,
    todaySchedule,
    todayStats,
    fetchList,
    createReminder,
    updateReminder,
    toggleReminder,
    removeReminder,
    logDose,
    findById,
  }
})
