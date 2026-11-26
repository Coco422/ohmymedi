<template>
  <view class="page safe-bottom">
    <view class="form-card">
      <text class="card-title">药品与服药成员</text>

      <view v-if="medicineStore.items.length > 0" class="field">
        <text class="label">关联药箱中已有药品（选填）</text>
        <picker
          :range="medicinePickerLabels"
          :value="selectedMedicineIdx"
          @change="onMedicinePick"
        >
          <view class="picker-box">
            <text>{{ medicinePickerLabels[selectedMedicineIdx] }}</text>
            <AppIcon name="chevron-right" :size="26" color="#94A3B8" />
          </view>
        </picker>
      </view>

      <view class="field">
        <text class="label">药品名称 *</text>
        <input
          v-model="form.medicineName"
          class="input"
          placeholder="例如：阿司匹林肠溶片"
        />
      </view>

      <view class="field">
        <text class="label">服药成员 *</text>
        <view class="chip-row">
          <view
            v-for="name in memberCandidates"
            :key="name"
            class="chip"
            :class="{ 'chip--active': form.memberName === name }"
            @tap="form.memberName = name"
          >
            {{ name }}
          </view>
        </view>
        <input
          v-model="form.memberName"
          class="input"
          style="margin-top: 12rpx"
          placeholder="或输入自定义称呼，如：妈妈、宝宝"
        />
      </view>

      <view class="field">
        <text class="label">每次剂量 *</text>
        <input
          v-model="form.dosage"
          class="input"
          placeholder="例如：1片（100mg），饭后温水送服"
        />
      </view>
    </view>

    <!-- 服药频率与时间点 -->
    <view class="form-card">
      <text class="card-title">提醒时间与频率</text>

      <view class="field">
        <text class="label">重复频率</text>
        <view class="freq-row">
          <view
            class="freq-btn"
            :class="{ 'freq-btn--active': form.frequency === 'daily' }"
            @tap="form.frequency = 'daily'"
          >
            每天
          </view>
          <view
            class="freq-btn"
            :class="{ 'freq-btn--active': form.frequency === 'weekly' }"
            @tap="form.frequency = 'weekly'"
          >
            每周指定日期
          </view>
        </view>

        <view v-if="form.frequency === 'weekly'" class="weekday-row">
          <view
            v-for="w in WEEKDAY_LABELS"
            :key="w.value"
            class="day-btn"
            :class="{ 'day-btn--active': form.daysOfWeek.includes(w.value) }"
            @tap="toggleWeekday(w.value)"
          >
            {{ w.short }}
          </view>
        </view>
      </view>

      <view class="field">
        <view class="label-row">
          <text class="label">每日服药时间点 *</text>
          <picker mode="time" value="12:00" @change="onAddTime">
            <text class="add-time-link">+ 添加时间点</text>
          </picker>
        </view>

        <view class="time-tags">
          <view v-for="(t, idx) in form.times" :key="`${t}-${idx}`" class="time-tag">
            <AppIcon name="clock" :size="24" color="#13A669" />
            <picker mode="time" :value="t" @change="onEditTime(idx, $event)">
              <text class="time-val">{{ t }}</text>
            </picker>
            <text
              v-if="form.times.length > 1"
              class="time-del"
              @tap="removeTime(idx)"
            >
              ×
            </text>
          </view>
        </view>
      </view>

      <view class="two-col">
        <view class="field" style="flex: 1">
          <text class="label">开始日期</text>
          <picker mode="date" :value="form.startDate" @change="onStartDateChange">
            <view class="picker-box">{{ form.startDate }}</view>
          </picker>
        </view>
        <view class="field" style="flex: 1">
          <text class="label">结束日期（选填）</text>
          <picker mode="date" :value="form.endDate || form.startDate" @change="onEndDateChange">
            <view class="picker-box">{{ form.endDate || '长期有效' }}</view>
          </picker>
        </view>
      </view>
      <text v-if="form.endDate" class="clear-end" @tap="form.endDate = ''">
        清除结束日期（改为长期）
      </text>
    </view>

    <view class="submit-bar">
      <button class="btn-primary" :disabled="saving" @tap="handleSubmit">
        {{ saving ? '保存中...' : editId ? '保存提醒修改' : '保存并开启提醒' }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import type { ReminderDraft } from '@/types/models'
import { WEEKDAY_LABELS } from '@/utils/constants'
import { getTodayStr } from '@/utils/date'
import { requestSubscribeReminder } from '@/services/cloud'
import { useBoxStore } from '@/stores/boxStore'
import { useMedicineStore } from '@/stores/medicineStore'
import { useReminderStore } from '@/stores/reminderStore'
import AppIcon from '@/components/AppIcon.vue'

const boxStore = useBoxStore()
const medicineStore = useMedicineStore()
const reminderStore = useReminderStore()

const editId = ref('')
const saving = ref(false)
const selectedMedicineIdx = ref(0)

const form = reactive<ReminderDraft>({
  medicineId: undefined,
  medicineName: '',
  memberName: '我',
  times: ['08:00'],
  dosage: '1次1片',
  frequency: 'daily',
  daysOfWeek: [1, 2, 3, 4, 5, 6, 0],
  startDate: getTodayStr(),
  endDate: '',
  enabled: true,
})

const medicinePickerLabels = computed(() => [
  '自定义药品（不关联库存）',
  ...medicineStore.items.map((m) => `${m.name}（剩 ${m.quantity}${m.unit}）`),
])

const memberCandidates = computed(() => {
  const base = boxStore.currentMemberNames
  return base.length > 0 ? base : ['我', '妈妈', '爸爸']
})

onLoad(async (query) => {
  await boxStore.init()
  if (boxStore.currentBoxId) {
    await Promise.all([
      medicineStore.fetchList(boxStore.currentBoxId),
      reminderStore.fetchList(boxStore.currentBoxId),
    ])
  }

  if (query?.id) {
    editId.value = String(query.id)
    uni.setNavigationBarTitle({ title: '编辑服药计划' })
    const existing = reminderStore.findById(editId.value)
    if (existing) {
      form.medicineId = existing.medicineId
      form.medicineName = existing.medicineName
      form.memberName = existing.memberName
      form.times = [...existing.times]
      form.dosage = existing.dosage
      form.frequency = existing.frequency
      form.daysOfWeek = [...existing.daysOfWeek]
      form.startDate = existing.startDate
      form.endDate = existing.endDate || ''
      form.enabled = existing.enabled

      if (existing.medicineId) {
        const idx = medicineStore.items.findIndex((m) => m._id === existing.medicineId)
        selectedMedicineIdx.value = idx >= 0 ? idx + 1 : 0
      }
    }
  } else if (query?.medicineId) {
    const medId = String(query.medicineId)
    const idx = medicineStore.items.findIndex((m) => m._id === medId)
    if (idx >= 0) {
      selectedMedicineIdx.value = idx + 1
      applyMedicineSelection(idx)
    }
  }
})

function applyMedicineSelection(medIdx: number) {
  const med = medicineStore.items[medIdx]
  if (!med) return
  form.medicineId = med._id
  form.medicineName = med.name
  if (med.dosageNote) {
    form.dosage = med.dosageNote.slice(0, 26)
  }
}

function onMedicinePick(e: { detail: { value: number | string } }) {
  const idx = Number(e.detail.value)
  selectedMedicineIdx.value = idx
  if (idx === 0) {
    form.medicineId = undefined
  } else {
    applyMedicineSelection(idx - 1)
  }
}

function toggleWeekday(day: number) {
  const idx = form.daysOfWeek.indexOf(day)
  if (idx >= 0) {
    if (form.daysOfWeek.length === 1) {
      uni.showToast({ title: '至少保留一天', icon: 'none' })
      return
    }
    form.daysOfWeek.splice(idx, 1)
  } else {
    form.daysOfWeek.push(day)
  }
}

function onAddTime(e: { detail: { value: string } }) {
  const val = e.detail.value
  if (!val) return
  if (!form.times.includes(val)) {
    form.times.push(val)
    form.times.sort()
  }
}

function onEditTime(idx: number, e: { detail: { value: string } }) {
  const val = e.detail.value
  if (!val) return
  form.times[idx] = val
  form.times = Array.from(new Set(form.times)).sort()
}

function removeTime(idx: number) {
  form.times.splice(idx, 1)
}

function onStartDateChange(e: { detail: { value: string } }) {
  form.startDate = e.detail.value
}

function onEndDateChange(e: { detail: { value: string } }) {
  form.endDate = e.detail.value
}

async function handleSubmit() {
  if (!form.medicineName.trim()) {
    uni.showToast({ title: '请填写药品名称', icon: 'none' })
    return
  }
  if (!form.memberName.trim()) {
    uni.showToast({ title: '请指定服药成员', icon: 'none' })
    return
  }
  if (form.times.length === 0) {
    uni.showToast({ title: '请至少添加一个提醒时间', icon: 'none' })
    return
  }

  saving.value = true
  try {
    await requestSubscribeReminder()

    const payload: ReminderDraft = {
      medicineId: form.medicineId,
      medicineName: form.medicineName.trim(),
      memberName: form.memberName.trim(),
      times: [...form.times].sort(),
      dosage: form.dosage.trim() || '遵医嘱',
      frequency: form.frequency,
      daysOfWeek:
        form.frequency === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : [...form.daysOfWeek],
      startDate: form.startDate || getTodayStr(),
      endDate: form.endDate || undefined,
      enabled: form.enabled,
      subscribeTemplateId: boxStore.settings.subscribeTemplateId || undefined,
    }

    if (editId.value) {
      await reminderStore.updateReminder(editId.value, payload)
      uni.showToast({ title: '计划已更新', icon: 'success' })
    } else {
      await reminderStore.createReminder(payload)
      uni.showToast({ title: '提醒已创建', icon: 'success' })
    }
    setTimeout(() => uni.navigateBack(), 350)
  } finally {
    saving.value = false
  }
}
</script>

<style lang="scss" scoped>
.page {
  padding: 20rpx 28rpx 100rpx;
  min-height: 100vh;
  background: #f4f7f6;
}

.form-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 8rpx 26rpx rgba(16, 42, 36, 0.045);
}

.card-title {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 22rpx;
}

.field {
  margin-bottom: 22rpx;

  &:last-child {
    margin-bottom: 0;
  }
}

.label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12rpx;
}

.label {
  display: block;
  font-size: 24rpx;
  color: #475569;
  font-weight: 600;
  margin-bottom: 10rpx;
}

.label-row .label {
  margin-bottom: 0;
}

.input,
.picker-box {
  height: 80rpx;
  line-height: 80rpx;
  background: #f6f9f8;
  border: 2rpx solid #e5ece9;
  border-radius: 16rpx;
  padding: 0 22rpx;
  font-size: 26rpx;
  color: #1e293b;
}

.picker-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.chip {
  padding: 10rpx 24rpx;
  border-radius: 999rpx;
  background: #f6f9f8;
  border: 2rpx solid #e5ece9;
  color: #475569;
  font-size: 24rpx;

  &--active {
    background: #ecfbf3;
    color: #13a669;
    border-color: #13a669;
    font-weight: 600;
  }
}

.freq-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14rpx;
}

.freq-btn {
  text-align: center;
  padding: 18rpx 0;
  border-radius: 16rpx;
  background: #f6f9f8;
  border: 2rpx solid #e5ece9;
  color: #475569;
  font-size: 26rpx;
  font-weight: 600;

  &--active {
    background: #ecfbf3;
    color: #13a669;
    border-color: #13a669;
  }
}

.weekday-row {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 10rpx;
  margin-top: 16rpx;
}

.day-btn {
  height: 68rpx;
  line-height: 68rpx;
  text-align: center;
  border-radius: 14rpx;
  background: #f6f9f8;
  border: 2rpx solid #e5ece9;
  color: #64748b;
  font-size: 24rpx;
  font-weight: 600;

  &--active {
    background: #13a669;
    color: #ffffff;
    border-color: #13a669;
  }
}

.add-time-link {
  font-size: 24rpx;
  color: #13a669;
  font-weight: 600;
}

.time-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
}

.time-tag {
  display: inline-flex;
  align-items: center;
  gap: 10rpx;
  background: #ecfbf3;
  border: 2rpx solid #bdecd4;
  padding: 12rpx 20rpx;
  border-radius: 999rpx;
}

.time-val {
  font-size: 26rpx;
  font-weight: 700;
  color: #0f764b;
}

.time-del {
  font-size: 28rpx;
  color: #64748b;
  font-weight: 700;
}

.two-col {
  display: flex;
  gap: 16rpx;
}

.clear-end {
  display: inline-block;
  margin-top: 12rpx;
  font-size: 22rpx;
  color: #13a669;
}

.submit-bar {
  margin-top: 28rpx;
}
</style>
