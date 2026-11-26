<template>
  <view class="page">
    <!-- 顶部 3 段白色分段切换器：全部 / 本人 / 家人 -->
    <view class="hero-strip">
      <view class="segment-box">
        <view
          class="seg-item"
          :class="{ 'seg-item--active': memberScope === 'all' }"
          @tap="memberScope = 'all'"
        >
          全部
        </view>
        <view
          class="seg-item"
          :class="{ 'seg-item--active': memberScope === 'self' }"
          @tap="memberScope = 'self'"
        >
          本人
        </view>
        <view
          class="seg-item"
          :class="{ 'seg-item--active': memberScope === 'family' }"
          @tap="memberScope = 'family'"
        >
          家人
        </view>
      </view>
    </view>

    <view class="main-body">
      <!-- 按时间点分组的绿色圆点时间轴 -->
      <view v-if="groupedSchedule.length > 0" class="timeline-wrap">
        <view
          v-for="group in groupedSchedule"
          :key="group.time"
          class="time-group"
        >
          <view class="time-heading">
            <view class="time-dot" />
            <text class="time-label">{{ group.time }}</text>
          </view>

          <view class="group-cards">
            <view
              v-for="item in group.items"
              :key="item.key"
              class="dose-card"
            >
              <view class="dose-thumb">
                <image
                  class="thumb-img"
                  :src="getThumbForItem(item)"
                  mode="aspectFill"
                />
              </view>

              <view class="dose-info">
                <text class="dose-name">{{ item.medicineName }}</text>
                <view class="dose-meta">
                  <text class="member-tag">{{ item.memberName }}</text>
                  <text class="dosage-text">{{ item.dosage }}</text>
                </view>
              </view>

              <view class="dose-actions">
                <view
                  class="btn-taken"
                  :class="{ 'btn-taken--done': item.status === 'taken' }"
                  @tap="handleCheckIn(item, 'taken')"
                >
                  <AppIcon
                    name="check"
                    :size="22"
                    :color="item.status === 'taken' ? '#FFFFFF' : '#13A669'"
                    :stroke-width="2.6"
                  />
                  <text>已服用</text>
                </view>
                <view
                  class="btn-skip"
                  :class="{ 'btn-skip--done': item.status === 'skipped' }"
                  @tap="handleCheckIn(item, 'skipped')"
                >
                  <text>{{ item.status === 'skipped' ? '已跳过' : '跳过' }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>

      <EmptyState
        v-else
        icon-name="bell"
        title="今日暂无待服药安排"
        desc="为需要按时服药的家人创建用药计划，避免漏服或重复服药"
        action-text="新建服药计划"
        @action="goAddReminder"
      />

      <!-- 底部设置卡片：服药计划管理 + 开关 -->
      <view class="settings-card">
        <view class="setting-row" @tap="showPlansSheet = true">
          <view class="row-left">
            <view class="row-icon row-icon--green">
              <AppIcon name="clipboard-list" :size="30" color="#13A669" />
            </view>
            <view>
              <text class="row-title">服药计划管理</text>
              <text class="row-sub">共 {{ reminderStore.reminders.length }} 个计划，点击管理或新增</text>
            </view>
          </view>
          <AppIcon name="chevron-right" :size="28" color="#94A3B8" />
        </view>

        <view class="row-divider" />

        <view class="setting-row">
          <view class="row-left">
            <view class="row-icon row-icon--gray">
              <AppIcon name="bell" :size="30" color="#475569" />
            </view>
            <text class="row-title">用药提醒已开启</text>
          </view>
          <switch
            :checked="allRemindersEnabled"
            color="#13A669"
            @change="onToggleAllReminders"
          />
        </view>

        <view class="row-divider" />

        <view class="setting-row">
          <view class="row-left">
            <view class="row-icon row-icon--gray">
              <AppIcon name="message-circle" :size="30" color="#475569" />
            </view>
            <text class="row-title">订阅消息提醒（微信）</text>
          </view>
          <switch
            :checked="subscribeEnabled"
            color="#13A669"
            @change="onToggleSubscribe"
          />
        </view>
      </view>

      <!-- 底部薄荷绿订阅消息引导卡片 -->
      <view class="guide-banner" @tap="handleRequestSubscribe">
        <view class="guide-icon">
          <AppIcon name="message-circle" :size="36" color="#13A669" />
        </view>
        <view class="guide-body">
          <view class="guide-head">
            <text class="guide-title">订阅消息使用引导</text>
            <AppIcon name="chevron-right" :size="26" color="#13A669" />
          </view>
          <text class="guide-desc">
            开启后，将在用药时间通过微信向你发送服药提醒，不错过每一次用药。
          </text>
        </view>
      </view>
    </view>

    <!-- 服药计划管理与历史抽屉弹窗 -->
    <view v-if="showPlansSheet" class="sheet-mask" @tap="showPlansSheet = false">
      <view class="sheet-panel safe-bottom" @tap.stop>
        <view class="sheet-header">
          <text class="sheet-title">服药计划与打卡记录</text>
          <view class="sheet-close" @tap="showPlansSheet = false">
            <AppIcon name="x" :size="32" color="#94A3B8" />
          </view>
        </view>

        <view class="sheet-tabs">
          <view
            class="sheet-tab"
            :class="{ 'sheet-tab--active': sheetTab === 'plans' }"
            @tap="sheetTab = 'plans'"
          >
            全部计划 ({{ reminderStore.reminders.length }})
          </view>
          <view
            class="sheet-tab"
            :class="{ 'sheet-tab--active': sheetTab === 'history' }"
            @tap="sheetTab = 'history'"
          >
            近期打卡 ({{ reminderStore.logs.length }})
          </view>
        </view>

        <scroll-view scroll-y class="sheet-scroll">
          <view v-if="sheetTab === 'plans'">
            <view
              v-for="plan in reminderStore.reminders"
              :key="plan._id"
              class="plan-item"
            >
              <view class="plan-main" @tap="goEditReminder(plan._id)">
                <view class="plan-title-row">
                  <text class="plan-name">{{ plan.medicineName }}</text>
                  <text class="member-tag">{{ plan.memberName }}</text>
                </view>
                <text class="plan-meta">
                  {{ plan.frequency === 'daily' ? '每天' : formatWeekdays(plan.daysOfWeek) }} ·
                  {{ plan.times.join(' / ') }} · {{ plan.dosage }}
                </text>
              </view>
              <view class="plan-right">
                <switch
                  :checked="plan.enabled"
                  color="#13A669"
                  style="transform: scale(0.82)"
                  @change="onTogglePlan(plan._id, $event)"
                />
                <text class="del-link" @tap="confirmDeletePlan(plan._id, plan.medicineName)">
                  删除
                </text>
              </view>
            </view>
          </view>

          <view v-else>
            <view
              v-for="log in reminderStore.logs.slice(0, 30)"
              :key="log._id"
              class="log-item"
            >
              <view>
                <text class="log-name">{{ log.medicineName }}</text>
                <text class="log-sub">
                  {{ log.memberName }} · {{ log.scheduledDate }} {{ log.scheduledTime }}
                </text>
              </view>
              <StatusBadge
                :type="log.status === 'taken' ? 'normal' : 'muted'"
                :text="log.status === 'taken' ? '已服用' : '已跳过'"
              />
            </view>
          </view>
        </scroll-view>

        <view class="sheet-foot">
          <button class="btn-primary" @tap="goAddReminder">+ 新建服药计划</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import type { DailyScheduleItem, MedicationLogStatus } from '@/types/models'
import { getMedicineThumb } from '@/utils/assets'
import { WEEKDAY_LABELS } from '@/utils/constants'
import { requestSubscribeReminder } from '@/services/cloud'
import { useBoxStore } from '@/stores/boxStore'
import { useMedicineStore } from '@/stores/medicineStore'
import { useReminderStore } from '@/stores/reminderStore'
import AppIcon from '@/components/AppIcon.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import EmptyState from '@/components/EmptyState.vue'

const boxStore = useBoxStore()
const medicineStore = useMedicineStore()
const reminderStore = useReminderStore()

const memberScope = ref<'all' | 'self' | 'family'>('all')
const showPlansSheet = ref(false)
const sheetTab = ref<'plans' | 'history'>('plans')
const subscribeEnabled = ref(true)

const selfName = computed(() => boxStore.settings.userNickName || '我')

const filteredSchedule = computed(() => {
  return reminderStore.todaySchedule.filter((item) => {
    if (memberScope.value === 'all') return true
    const isSelf = item.memberName === '我' || item.memberName === selfName.value || item.memberName === '本人'
    return memberScope.value === 'self' ? isSelf : !isSelf
  })
})

const groupedSchedule = computed(() => {
  const map = new Map<string, DailyScheduleItem[]>()
  for (const item of filteredSchedule.value) {
    const arr = map.get(item.scheduledTime) || []
    arr.push(item)
    map.set(item.scheduledTime, arr)
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([time, items]) => ({ time, items }))
})

const allRemindersEnabled = computed(() =>
  reminderStore.reminders.some((r) => r.enabled),
)

function getThumbForItem(item: DailyScheduleItem): string {
  const med = item.medicineId ? medicineStore.findById(item.medicineId) : undefined
  return getMedicineThumb(med?.imageUrl, med?.category || 'other')
}

onShow(async () => {
  await boxStore.init()
  if (boxStore.currentBoxId) {
    await Promise.all([
      medicineStore.fetchList(boxStore.currentBoxId),
      reminderStore.fetchList(boxStore.currentBoxId),
    ])
  }
})

async function handleCheckIn(item: DailyScheduleItem, status: MedicationLogStatus) {
  await reminderStore.logDose(item, status, status === 'taken')
  uni.showToast({
    title: status === 'taken' ? '已打卡服用' : '已标记跳过',
    icon: 'success',
  })
}

async function onToggleAllReminders(e: Event) {
  const checked = Boolean((e as unknown as { detail?: { value?: boolean } }).detail?.value)
  await Promise.all(
    reminderStore.reminders.map((r) => reminderStore.toggleReminder(r._id, checked)),
  )
  uni.showToast({
    title: checked ? '已开启全部用药提醒' : '已暂停全部用药提醒',
    icon: 'none',
  })
}

async function onToggleSubscribe(e: Event) {
  const checked = Boolean((e as unknown as { detail?: { value?: boolean } }).detail?.value)
  subscribeEnabled.value = checked
  if (checked) {
    await handleRequestSubscribe()
  }
}

async function onTogglePlan(id: string, e: Event) {
  const detail = (e as unknown as { detail?: { value?: boolean } }).detail
  await reminderStore.toggleReminder(id, Boolean(detail?.value))
}

function confirmDeletePlan(id: string, name: string) {
  uni.showModal({
    title: '删除服药计划',
    content: `确定删除“${name}”的提醒计划吗？`,
    confirmColor: '#EF4444',
    success: async (res) => {
      if (res.confirm) {
        await reminderStore.removeReminder(id)
        uni.showToast({ title: '已删除', icon: 'none' })
      }
    },
  })
}

async function handleRequestSubscribe() {
  const ok = await requestSubscribeReminder()
  if (ok) {
    uni.showToast({ title: '已开启微信订阅提醒', icon: 'success' })
  } else {
    uni.showModal({
      title: '微信订阅消息引导',
      content:
        '在微信小程序真机环境中配置订阅消息模板 ID（位于“家庭 -> 订阅消息管理”）后，即可按时收到微信服务通知。',
      showCancel: false,
    })
  }
}

function formatWeekdays(days: number[]): string {
  if (days.length === 7) return '每天'
  return days
    .map((d) => WEEKDAY_LABELS.find((w) => w.value === d)?.full || '')
    .filter(Boolean)
    .join('、')
}

function goAddReminder() {
  showPlansSheet.value = false
  uni.navigateTo({ url: '/pages/reminder-form/index' })
}

function goEditReminder(id: string) {
  showPlansSheet.value = false
  uni.navigateTo({ url: `/pages/reminder-form/index?id=${id}` })
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  background: #f4f7f6;
  padding-bottom: 60rpx;
}

.hero-strip {
  background: linear-gradient(180deg, #effaf4 0%, #f4f7f6 100%);
  padding: 18rpx 28rpx 20rpx;
}

.segment-box {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  background: #ffffff;
  border-radius: 18rpx;
  padding: 6rpx;
  box-shadow: 0 6rpx 20rpx rgba(16, 42, 36, 0.045);
}

.seg-item {
  text-align: center;
  height: 64rpx;
  line-height: 64rpx;
  border-radius: 14rpx;
  font-size: 26rpx;
  font-weight: 600;
  color: #475569;

  &--active {
    background: #13a669;
    color: #ffffff;
  }
}

.main-body {
  padding: 4rpx 28rpx 0;
}

.time-group {
  position: relative;
  margin-bottom: 24rpx;
}

.time-heading {
  display: flex;
  align-items: center;
  gap: 14rpx;
  margin-bottom: 14rpx;
}

.time-dot {
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: #13a669;
  box-shadow: 0 0 0 6rpx rgba(19, 166, 105, 0.16);
}

.time-label {
  font-size: 30rpx;
  font-weight: 800;
  color: #1e293b;
}

.group-cards {
  padding-left: 22rpx;
  border-left: 3rpx solid #d7ece2;
  margin-left: 7rpx;
}

.dose-card {
  display: flex;
  align-items: center;
  gap: 18rpx;
  background: #ffffff;
  border-radius: 22rpx;
  padding: 20rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 8rpx 24rpx rgba(16, 42, 36, 0.045);
}

.dose-thumb {
  width: 88rpx;
  height: 88rpx;
  border-radius: 16rpx;
  background: #f6f9f8;
  border: 2rpx solid #eef3f1;
  overflow: hidden;
  flex-shrink: 0;
}

.thumb-img {
  width: 100%;
  height: 100%;
  display: block;
}

.dose-info {
  flex: 1;
  min-width: 0;
}

.dose-name {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  color: #1e293b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dose-meta {
  display: flex;
  align-items: center;
  gap: 10rpx;
  margin-top: 8rpx;
}

.member-tag {
  font-size: 20rpx;
  color: #475569;
  background: #f1f5f4;
  padding: 2rpx 12rpx;
  border-radius: 8rpx;
  font-weight: 600;
  flex-shrink: 0;
}

.dosage-text {
  font-size: 22rpx;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dose-actions {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  flex-shrink: 0;
}

.btn-taken {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  height: 50rpx;
  padding: 0 20rpx;
  border-radius: 999rpx;
  background: #e8f8f0;
  color: #13a669;
  font-size: 22rpx;
  font-weight: 700;

  &--done {
    background: #13a669;
    color: #ffffff;
  }
}

.btn-skip {
  height: 44rpx;
  line-height: 44rpx;
  padding: 0 20rpx;
  border-radius: 999rpx;
  background: #f4f7f6;
  color: #64748b;
  font-size: 21rpx;
  text-align: center;

  &--done {
    background: #e2e8f0;
    color: #475569;
    font-weight: 600;
  }
}

.settings-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 8rpx 24rpx;
  margin-top: 12rpx;
  box-shadow: 0 8rpx 24rpx rgba(16, 42, 36, 0.045);
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx 0;
}

.row-divider {
  height: 2rpx;
  background: #f1f5f4;
}

.row-left {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.row-icon {
  width: 56rpx;
  height: 56rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;

  &--green {
    background: #e8f8f0;
  }

  &--gray {
    background: #f4f7f6;
  }
}

.row-title {
  display: block;
  font-size: 27rpx;
  font-weight: 600;
  color: #1e293b;
}

.row-sub {
  display: block;
  font-size: 21rpx;
  color: #94a3b8;
  margin-top: 2rpx;
}

.guide-banner {
  margin-top: 20rpx;
  background: linear-gradient(135deg, #ecfbf3 0%, #e1f6eb 100%);
  border: 2rpx solid #cceee0;
  border-radius: 22rpx;
  padding: 24rpx;
  display: flex;
  align-items: flex-start;
  gap: 18rpx;
}

.guide-icon {
  width: 68rpx;
  height: 68rpx;
  border-radius: 50%;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.guide-body {
  flex: 1;
}

.guide-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6rpx;
}

.guide-title {
  font-size: 27rpx;
  font-weight: 700;
  color: #0f764b;
}

.guide-desc {
  font-size: 22rpx;
  color: #3f7d61;
  line-height: 1.55;
}

.sheet-mask {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: 999;
  display: flex;
  align-items: flex-end;
}

.sheet-panel {
  width: 100%;
  background: #ffffff;
  border-radius: 32rpx 32rpx 0 0;
  padding: 32rpx 28rpx 24rpx;
  max-height: 78vh;
  display: flex;
  flex-direction: column;
}

.sheet-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}

.sheet-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #1e293b;
}

.sheet-close {
  padding: 8rpx;
}

.sheet-tabs {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  background: #f4f7f6;
  border-radius: 16rpx;
  padding: 6rpx;
  margin-bottom: 20rpx;
}

.sheet-tab {
  text-align: center;
  height: 60rpx;
  line-height: 60rpx;
  border-radius: 12rpx;
  font-size: 24rpx;
  color: #64748b;
  font-weight: 600;

  &--active {
    background: #ffffff;
    color: #13a669;
  }
}

.sheet-scroll {
  max-height: 48vh;
}

.plan-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14rpx;
  padding: 20rpx;
  border-radius: 18rpx;
  background: #f8faf9;
  margin-bottom: 14rpx;
}

.plan-main {
  flex: 1;
  min-width: 0;
}

.plan-title-row {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.plan-name {
  font-size: 27rpx;
  font-weight: 700;
  color: #1e293b;
}

.plan-meta {
  display: block;
  font-size: 22rpx;
  color: #64748b;
  margin-top: 6rpx;
}

.plan-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8rpx;
}

.del-link {
  font-size: 22rpx;
  color: #ef4444;
}

.log-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18rpx 16rpx;
  border-bottom: 2rpx solid #f1f5f4;
}

.log-name {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  color: #1e293b;
}

.log-sub {
  display: block;
  font-size: 22rpx;
  color: #94a3b8;
  margin-top: 4rpx;
}

.sheet-foot {
  margin-top: 20rpx;
}
</style>
