import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Medicine, MedicineDraft } from '@/types/models'
import { medicineService } from '@/services/medicine'
import { evaluateExpiry, isLowStock, sortMedicinesByExpiry } from '@/utils/expiry'
import { useBoxStore } from './boxStore'

export const useMedicineStore = defineStore('medicine', () => {
  const items = ref<Medicine[]>([])
  const loading = ref(false)
  const loadedBoxId = ref('')

  const boxStore = useBoxStore()

  const warningDays = computed(() => boxStore.settings.warningDays || 30)

  const sortedItems = computed(() => sortMedicinesByExpiry(items.value))

  const expiredItems = computed(() =>
    sortedItems.value.filter((m) => evaluateExpiry(m, warningDays.value).level === 'expired'),
  )

  const expiringItems = computed(() =>
    sortedItems.value.filter((m) => evaluateExpiry(m, warningDays.value).level === 'expiring'),
  )

  const normalItems = computed(() =>
    sortedItems.value.filter((m) => evaluateExpiry(m, warningDays.value).level === 'normal'),
  )

  const lowStockItems = computed(() => sortedItems.value.filter((m) => isLowStock(m)))

  const summary = computed(() => ({
    total: items.value.length,
    expired: expiredItems.value.length,
    expiring: expiringItems.value.length,
    normal: normalItems.value.length,
    lowStock: lowStockItems.value.length,
  }))

  async function fetchList(boxId?: string) {
    const targetBoxId = boxId || boxStore.currentBoxId
    if (!targetBoxId) return
    loading.value = true
    try {
      items.value = await medicineService.listByBox(targetBoxId)
      loadedBoxId.value = targetBoxId
    } finally {
      loading.value = false
    }
  }

  async function createMedicine(draft: MedicineDraft) {
    if (!boxStore.currentBoxId) throw new Error('请先选择药箱')
    const created = await medicineService.create(boxStore.currentBoxId, draft)
    items.value.unshift(created)
    return created
  }

  async function updateMedicine(id: string, patch: Partial<MedicineDraft>) {
    const updated = await medicineService.update(id, patch)
    const idx = items.value.findIndex((m) => m._id === id)
    if (idx !== -1) items.value[idx] = updated
    return updated
  }

  async function adjustQuantity(id: string, delta: number) {
    const updated = await medicineService.adjustQuantity(id, delta)
    const idx = items.value.findIndex((m) => m._id === id)
    if (idx !== -1) items.value[idx] = updated
    return updated
  }

  async function restockMedicine(id: string, addedQty: number, newExpiryDate?: string) {
    const updated = await medicineService.restock(id, addedQty, newExpiryDate)
    const idx = items.value.findIndex((m) => m._id === id)
    if (idx !== -1) items.value[idx] = updated
    return updated
  }

  async function discardMedicine(id: string) {
    await medicineService.discard(id)
    items.value = items.value.filter((m) => m._id !== id)
  }

  async function removeMedicine(id: string) {
    await medicineService.remove(id)
    items.value = items.value.filter((m) => m._id !== id)
  }

  function findById(id: string): Medicine | undefined {
    return items.value.find((m) => m._id === id)
  }

  return {
    items,
    loading,
    loadedBoxId,
    warningDays,
    sortedItems,
    expiredItems,
    expiringItems,
    normalItems,
    lowStockItems,
    summary,
    fetchList,
    createMedicine,
    updateMedicine,
    adjustQuantity,
    restockMedicine,
    discardMedicine,
    removeMedicine,
    findById,
  }
})
