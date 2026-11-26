<template>
  <view class="page">
    <!-- 顶部 3 张浅色语义预警卡（红 / 橙 / 浅黄） -->
    <view class="hero-strip">
      <view class="summary-grid">
        <view
          class="sum-card sum-card--expired"
          :class="{ 'sum-card--active': activeTab === 'expired' }"
          @tap="activeTab = 'expired'"
        >
          <view class="sum-icon-circle sum-icon-circle--expired">
            <AppIcon name="alert-circle" :size="30" color="#FFFFFF" />
          </view>
          <text class="sum-num sum-num--expired">{{ medicineStore.expiredItems.length }}</text>
          <text class="sum-label">已过期</text>
        </view>

        <view
          class="sum-card sum-card--expiring"
          :class="{ 'sum-card--active': activeTab === 'expiring' }"
          @tap="activeTab = 'expiring'"
        >
          <view class="sum-icon-circle sum-icon-circle--expiring">
            <AppIcon name="calendar-clock" :size="30" color="#FFFFFF" />
          </view>
          <text class="sum-num sum-num--expiring">{{ medicineStore.expiringItems.length }}</text>
          <text class="sum-label">即将过期</text>
        </view>

        <view
          class="sum-card sum-card--low"
          :class="{ 'sum-card--active': activeTab === 'lowStock' }"
          @tap="activeTab = 'lowStock'"
        >
          <view class="sum-icon-circle sum-icon-circle--low">
            <AppIcon name="package" :size="30" color="#FFFFFF" />
          </view>
          <text class="sum-num sum-num--low">{{ medicineStore.lowStockItems.length }}</text>
          <text class="sum-label">余量不足</text>
        </view>
      </view>
    </view>

    <!-- 4 段下划线 Tab：全部 / 已过期 / 即将过期 / 余量不足 -->
    <view class="tab-bar">
      <view
        class="tab-item"
        :class="{ 'tab-item--active': activeTab === 'all' }"
        @tap="activeTab = 'all'"
      >
        <text>全部({{ allAlertItems.length }})</text>
      </view>
      <view
        class="tab-item"
        :class="{ 'tab-item--active': activeTab === 'expired' }"
        @tap="activeTab = 'expired'"
      >
        <text>已过期({{ medicineStore.expiredItems.length }})</text>
      </view>
      <view
        class="tab-item"
        :class="{ 'tab-item--active': activeTab === 'expiring' }"
        @tap="activeTab = 'expiring'"
      >
        <text>即将过期({{ medicineStore.expiringItems.length }})</text>
      </view>
      <view
        class="tab-item"
        :class="{ 'tab-item--active': activeTab === 'lowStock' }"
        @tap="activeTab = 'lowStock'"
      >
        <text>余量不足({{ medicineStore.lowStockItems.length }})</text>
      </view>
    </view>

    <view class="content-wrap">
      <!-- 预警卡片列表 -->
      <view v-if="currentList.length > 0" class="alert-list">
        <view v-for="med in currentList" :key="med._id" class="alert-card">
          <view class="alert-main" @tap="goDetail(med._id)">
            <view class="thumb-box">
              <image
                class="thumb-img"
                :src="getMedicineThumb(med.imageUrl, med.category)"
                mode="aspectFill"
              />
            </view>

            <view class="info-col">
              <view class="info-top">
                <view class="title-wrap">
                  <text class="med-name">{{ med.name }}</text>
                  <text class="med-cat">{{ getCatLabel(med.category) }}</text>
                </view>
                <StatusBadge
                  :type="getBadgeInfo(med).type"
                  :text="getBadgeInfo(med).text"
                />
              </view>

              <text class="expiry-line">
                效期：{{ getEval(med).effectiveDate }}
                <text
                  v-if="getEval(med).level !== 'normal'"
                  :class="getEval(med).level === 'expired' ? 'txt-danger' : 'txt-warn'"
                >
                  （{{ getEval(med).label }}）
                </text>
              </text>

              <view class="stock-line">
                <text>库存：{{ med.quantity }} {{ med.unit }}</text>
                <text>存放：{{ med.location }}</text>
              </view>
            </view>
          </view>

          <view class="card-actions">
            <button
              v-if="getEval(med).level !== 'normal'"
              class="btn-clean"
              @tap="confirmDiscard(med)"
            >
              标记已清理
            </button>
            <button class="btn-restock" @tap="openRestock(med)">
              一键补货
            </button>
          </view>
        </view>
      </view>

      <EmptyState
        v-else
        icon-name="shield-check"
        :title="emptyTitle"
        :desc="emptyDesc"
      />

      <!-- 底部淡黄过期药品安全丢弃指南卡 -->
      <view class="guide-card" @tap="guideExpanded = !guideExpanded">
        <view class="guide-header">
          <view class="guide-title-row">
            <view class="guide-icon-box">
              <AppIcon name="trash" :size="28" color="#D97706" />
            </view>
            <text class="guide-title">过期药品安全丢弃指南</text>
          </view>
          <AppIcon name="chevron-right" :size="28" color="#B45309" />
        </view>
        <view class="guide-body">
          <text class="guide-lead">
            过期药品不可随意丢弃，应按以下方式安全处理：
          </text>
          <view
            v-for="(tip, idx) in visibleTips"
            :key="idx"
            class="guide-item"
          >
            <text class="guide-text">{{ idx + 1 }}. {{ tip }}</text>
          </view>
          <text v-if="!guideExpanded" class="guide-more">点击展开全部 4 条安全建议 ›</text>
        </view>
      </view>
    </view>

    <!-- 一键补货弹窗 -->
    <view v-if="restockTarget" class="modal-mask" @tap="restockTarget = null">
      <view class="modal-panel" @tap.stop>
        <text class="modal-title">补货：{{ restockTarget.name }}</text>
        <view class="modal-field">
          <text class="field-label">本次补充数量（{{ restockTarget.unit }}）</text>
          <input
            v-model="restockQty"
            class="field-input"
            type="number"
            placeholder="例如 1"
          />
        </view>
        <view class="modal-field">
          <text class="field-label">新批次有效期至</text>
          <picker mode="date" :value="restockExpiry" @change="onRestockDateChange">
            <view class="field-picker">{{ restockExpiry || '选择新的有效期' }}</view>
          </picker>
        </view>
        <view class="modal-btns">
          <button class="modal-cancel" @tap="restockTarget = null">取消</button>
          <button class="modal-confirm" @tap="submitRestock">确认补货</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import type { Medicine, MedicineCategory } from '@/types/models'
import { getMedicineThumb } from '@/utils/assets'
import { CATEGORY_MAP, EXPIRED_DISPOSAL_TIPS } from '@/utils/constants'
import { addMonths, getTodayStr } from '@/utils/date'
import { evaluateExpiry, isLowStock } from '@/utils/expiry'
import { useBoxStore } from '@/stores/boxStore'
import { useMedicineStore } from '@/stores/medicineStore'
import AppIcon from '@/components/AppIcon.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import EmptyState from '@/components/EmptyState.vue'

const boxStore = useBoxStore()
const medicineStore = useMedicineStore()

const activeTab = ref<'all' | 'expired' | 'expiring' | 'lowStock'>('all')
const guideExpanded = ref(false)
const restockTarget = ref<Medicine | null>(null)
const restockQty = ref('1')
const restockExpiry = ref('')

const allAlertItems = computed(() => {
  const seen = new Set<string>()
  const merged: Medicine[] = []
  for (const list of [
    medicineStore.expiredItems,
    medicineStore.expiringItems,
    medicineStore.lowStockItems,
  ]) {
    for (const item of list) {
      if (!seen.has(item._id)) {
        seen.add(item._id)
        merged.push(item)
      }
    }
  }
  return merged
})

const currentList = computed(() => {
  if (activeTab.value === 'all') return allAlertItems.value
  if (activeTab.value === 'expired') return medicineStore.expiredItems
  if (activeTab.value === 'expiring') return medicineStore.expiringItems
  return medicineStore.lowStockItems
})

const visibleTips = computed(() =>
  guideExpanded.value ? EXPIRED_DISPOSAL_TIPS : EXPIRED_DISPOSAL_TIPS.slice(0, 1),
)

const emptyTitle = computed(() => {
  if (activeTab.value === 'expired') return '当前没有已过期药品'
  if (activeTab.value === 'expiring') return `未来 ${medicineStore.warningDays} 天内无临期药品`
  if (activeTab.value === 'lowStock') return '所有药品库存充足'
  return '药箱状态非常健康'
})

const emptyDesc = computed(() => {
  if (activeTab.value === 'lowStock') return '当药品库存低于预警阈值时会自动提醒补货'
  return `当前提前 ${medicineStore.warningDays} 天预警，可在“家庭”页自定义提醒天数`
})

function getCatLabel(cat: MedicineCategory): string {
  return CATEGORY_MAP[cat]?.label || '其他常备'
}

function getEval(med: Medicine) {
  return evaluateExpiry(med, medicineStore.warningDays)
}

function getBadgeInfo(med: Medicine): { type: 'expired' | 'expiring' | 'normal'; text: string } {
  const ev = getEval(med)
  if (ev.level === 'expired') return { type: 'expired', text: '已过期' }
  if (ev.level === 'expiring') return { type: 'expiring', text: ev.label }
  if (isLowStock(med)) return { type: 'expiring', text: '库存不足' }
  return { type: 'normal', text: ev.label }
}

onShow(async () => {
  await boxStore.init()
  if (boxStore.currentBoxId) {
    await medicineStore.fetchList(boxStore.currentBoxId)
  }
})

function openRestock(med: Medicine) {
  restockTarget.value = med
  restockQty.value = '1'
  restockExpiry.value = addMonths(getTodayStr(), 18)
}

function onRestockDateChange(e: { detail: { value: string } }) {
  restockExpiry.value = e.detail.value
}

async function submitRestock() {
  if (!restockTarget.value) return
  const qty = Number(restockQty.value)
  if (!Number.isFinite(qty) || qty <= 0) {
    uni.showToast({ title: '请输入有效的补货数量', icon: 'none' })
    return
  }
  await medicineStore.restockMedicine(restockTarget.value._id, qty, restockExpiry.value)
  restockTarget.value = null
  uni.showToast({ title: '补货与效期已更新', icon: 'success' })
}

function confirmDiscard(med: Medicine) {
  uni.showModal({
    title: '标记已清理',
    content: `确定已安全丢弃“${med.name}”并将其移出在库列表吗？`,
    confirmColor: '#EF4444',
    success: async (res) => {
      if (res.confirm) {
        await medicineStore.discardMedicine(med._id)
        uni.showToast({ title: '已清理归档', icon: 'success' })
      }
    },
  })
}

function goDetail(id: string) {
  uni.navigateTo({ url: `/pages/medicine-detail/index?id=${id}` })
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
  padding: 20rpx 28rpx 16rpx;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18rpx;
}

.sum-card {
  border-radius: 22rpx;
  padding: 24rpx 12rpx 20rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 2rpx solid transparent;

  &--expired {
    background: linear-gradient(180deg, #fff1f1 0%, #ffe6e6 100%);
    &.sum-card--active {
      border-color: #fca5a5;
    }
  }

  &--expiring {
    background: linear-gradient(180deg, #fff6e8 0%, #ffedd5 100%);
    &.sum-card--active {
      border-color: #fdba74;
    }
  }

  &--low {
    background: linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%);
    &.sum-card--active {
      border-color: #fcd34d;
    }
  }
}

.sum-icon-circle {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12rpx;

  &--expired {
    background: #ef4444;
  }

  &--expiring {
    background: #f59e0b;
  }

  &--low {
    background: #eab308;
  }
}

.sum-num {
  font-size: 40rpx;
  font-weight: 800;
  line-height: 1.15;

  &--expired {
    color: #dc2626;
  }

  &--expiring {
    color: #ea580c;
  }

  &--low {
    color: #ca8a04;
  }
}

.sum-label {
  font-size: 22rpx;
  color: #475569;
  font-weight: 600;
  margin-top: 6rpx;
}

.tab-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6rpx 28rpx 0;
  margin-bottom: 20rpx;
  border-bottom: 2rpx solid #e5ece9;
}

.tab-item {
  position: relative;
  padding: 16rpx 4rpx 18rpx;
  font-size: 24rpx;
  color: #64748b;
  font-weight: 500;

  &--active {
    color: #13a669;
    font-weight: 700;

    &::after {
      content: '';
      position: absolute;
      left: 16%;
      right: 16%;
      bottom: 0;
      height: 6rpx;
      border-radius: 999rpx;
      background: #13a669;
    }
  }
}

.content-wrap {
  padding: 0 28rpx;
}

.alert-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 8rpx 26rpx rgba(16, 42, 36, 0.045);
}

.alert-main {
  display: flex;
  gap: 20rpx;
}

.thumb-box {
  width: 112rpx;
  height: 112rpx;
  border-radius: 18rpx;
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

.info-col {
  flex: 1;
  min-width: 0;
}

.info-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12rpx;
}

.title-wrap {
  flex: 1;
  min-width: 0;
}

.med-name {
  display: block;
  font-size: 29rpx;
  font-weight: 700;
  color: #1e293b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.med-cat {
  display: block;
  font-size: 22rpx;
  color: #94a3b8;
  margin-top: 2rpx;
}

.expiry-line {
  display: block;
  font-size: 23rpx;
  color: #475569;
  margin-top: 10rpx;
}

.txt-danger {
  color: #e53e3e;
  font-weight: 600;
}

.txt-warn {
  color: #d97706;
  font-weight: 600;
}

.stock-line {
  display: flex;
  gap: 24rpx;
  font-size: 22rpx;
  color: #64748b;
  margin-top: 6rpx;
}

.card-actions {
  display: flex;
  justify-content: flex-end;
  gap: 16rpx;
  margin-top: 20rpx;
  padding-top: 16rpx;
  border-top: 2rpx solid #f1f5f4;
}

.btn-clean,
.btn-restock {
  height: 62rpx;
  line-height: 62rpx;
  padding: 0 30rpx;
  border-radius: 999rpx;
  font-size: 24rpx;
  font-weight: 600;
  margin: 0;
}

.btn-clean {
  background: #f1f5f4;
  color: #475569;
}

.btn-restock {
  background: linear-gradient(135deg, #16b372 0%, #0f9c60 100%);
  color: #ffffff;
}

.guide-card {
  margin-top: 24rpx;
  background: #fff9eb;
  border: 2rpx solid #fde6b8;
  border-radius: 22rpx;
  padding: 24rpx;
}

.guide-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12rpx;
}

.guide-title-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.guide-icon-box {
  width: 48rpx;
  height: 48rpx;
  border-radius: 14rpx;
  background: #fef3c7;
  display: flex;
  align-items: center;
  justify-content: center;
}

.guide-title {
  font-size: 27rpx;
  font-weight: 700;
  color: #92400e;
}

.guide-lead {
  display: block;
  font-size: 23rpx;
  color: #78350f;
  margin-bottom: 6rpx;
}

.guide-item {
  margin-top: 6rpx;
}

.guide-text {
  font-size: 22rpx;
  color: #92400e;
  line-height: 1.6;
}

.guide-more {
  display: block;
  margin-top: 10rpx;
  font-size: 22rpx;
  color: #d97706;
  font-weight: 600;
}

.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40rpx;
}

.modal-panel {
  width: 100%;
  background: #ffffff;
  border-radius: 28rpx;
  padding: 36rpx 32rpx;
}

.modal-title {
  display: block;
  font-size: 30rpx;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 24rpx;
}

.modal-field {
  margin-bottom: 22rpx;
}

.field-label {
  display: block;
  font-size: 24rpx;
  color: #64748b;
  margin-bottom: 10rpx;
}

.field-input,
.field-picker {
  height: 80rpx;
  line-height: 80rpx;
  background: #f6f9f8;
  border: 2rpx solid #e2e8f0;
  border-radius: 16rpx;
  padding: 0 22rpx;
  font-size: 28rpx;
  color: #1e293b;
}

.modal-btns {
  display: flex;
  gap: 16rpx;
  margin-top: 28rpx;
}

.modal-cancel,
.modal-confirm {
  flex: 1;
  height: 78rpx;
  line-height: 78rpx;
  border-radius: 999rpx;
  font-size: 26rpx;
  font-weight: 600;
}

.modal-cancel {
  background: #f1f5f4;
  color: #475569;
}

.modal-confirm {
  background: linear-gradient(135deg, #16b372 0%, #0f9c60 100%);
  color: #ffffff;
}
</style>
