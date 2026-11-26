import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { AppSettings, MedicineBox } from '@/types/models'
import { boxService } from '@/services/box'
import { getAppSettings, isCloudEnabled, saveAppSettings } from '@/services/cloud'
import { resetLocalDb } from '@/services/mockData'

export const useBoxStore = defineStore('box', () => {
  const boxes = ref<MedicineBox[]>([])
  const currentBoxId = ref<string>('')
  const settings = ref<AppSettings>(getAppSettings())
  const loading = ref(false)
  const initialized = ref(false)

  const currentBox = computed<MedicineBox | null>(() => {
    return boxes.value.find((b) => b._id === currentBoxId.value) ?? boxes.value[0] ?? null
  })

  const currentLocations = computed<string[]>(() => {
    return currentBox.value?.locations ?? ['客厅药箱', '卧室抽屉', '冰箱冷藏']
  })

  const currentMemberNames = computed<string[]>(() => {
    const names = currentBox.value?.members.map((m) => m.nickName) ?? ['我']
    return Array.from(new Set(names))
  })

  const cloudActive = computed(() => {
    // 依赖 settings.cloudEnvId 触发响应
    return Boolean(settings.value.cloudEnvId) && isCloudEnabled()
  })

  async function init(force = false) {
    if (initialized.value && !force) return
    loading.value = true
    try {
      const res = await boxService.listBoxes()
      boxes.value = res.boxes
      currentBoxId.value = res.currentBoxId || res.boxes[0]?._id || ''
      settings.value = getAppSettings()
      initialized.value = true
    } finally {
      loading.value = false
    }
  }

  async function switchBox(boxId: string) {
    await boxService.switchBox(boxId)
    currentBoxId.value = boxId
  }

  async function createBox(name: string, icon: string, locations?: string[]) {
    const created = await boxService.createBox({ name, icon, locations })
    boxes.value.push(created)
    currentBoxId.value = created._id
    return created
  }

  async function joinBox(inviteCode: string) {
    const joined = await boxService.joinByInviteCode(inviteCode, settings.value.userNickName)
    const idx = boxes.value.findIndex((b) => b._id === joined._id)
    if (idx === -1) {
      boxes.value.push(joined)
    } else {
      boxes.value[idx] = joined
    }
    currentBoxId.value = joined._id
    return joined
  }

  async function updateLocations(locations: string[]) {
    if (!currentBox.value) return
    const updated = await boxService.updateLocations(currentBox.value._id, locations)
    const idx = boxes.value.findIndex((b) => b._id === updated._id)
    if (idx !== -1) boxes.value[idx] = updated
  }

  async function addMember(nickName: string) {
    if (!currentBox.value) return
    const updated = await boxService.addMemberMock(currentBox.value._id, nickName)
    const idx = boxes.value.findIndex((b) => b._id === updated._id)
    if (idx !== -1) boxes.value[idx] = updated
  }

  function updateSettings(patch: Partial<AppSettings>) {
    settings.value = saveAppSettings(patch)
  }

  async function resetDemoData() {
    resetLocalDb()
    initialized.value = false
    await init(true)
  }

  return {
    boxes,
    currentBoxId,
    currentBox,
    currentLocations,
    currentMemberNames,
    settings,
    cloudActive,
    loading,
    initialized,
    init,
    switchBox,
    createBox,
    joinBox,
    updateLocations,
    addMember,
    updateSettings,
    resetDemoData,
  }
})
