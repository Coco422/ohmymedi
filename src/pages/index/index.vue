<template>
  <view class="page">
    <!-- 顶部薄荷浅绿渐变背景区域 -->
    <view class="hero-backdrop">
      <view class="hero-top">
        <view class="box-pill" @tap="showSwitcher = true">
          <AppIcon name="home" :size="28" color="#13A669" />
          <text class="box-pill-name">{{ boxStore.currentBox?.name || '我的家庭药箱' }}</text>
          <AppIcon name="chevron-down" :size="24" color="#64748B" />
        </view>

        <!-- 占位插画：可直接替换 src/static/placeholders/hero-medkit.svg 为 3D PNG -->
        <image
          class="hero-art"
          :src="PLACEHOLDER_ASSETS.heroMedkit"
          mode="aspectFit"
        />
      </view>

      <!-- 4 格白色悬浮健康统计卡 -->
      <view class="stats-card">
        <view
          class="stat-col"
          :class="{ 'stat-col--active': statusFilter === 'all' }"
          @tap="statusFilter = 'all'"
        >
          <text class="stat-num stat-num--dark">{{ medicineStore.summary.total }}</text>
          <text class="stat-label">在库总数</text>
        </view>
        <view class="stat-divider" />
        <view
          class="stat-col"
          :class="{ 'stat-col--active': statusFilter === 'expiring' }"
          @tap="statusFilter = 'expiring'"
        >
          <text class="stat-num stat-num--warn">{{ medicineStore.summary.expiring }}</text>
          <text class="stat-label">临期</text>
        </view>
        <view class="stat-divider" />
        <view
          class="stat-col"
          :class="{ 'stat-col--active': statusFilter === 'expired' }"
          @tap="statusFilter = 'expired'"
        >
          <text class="stat-num stat-num--danger">{{ medicineStore.summary.expired }}</text>
          <text class="stat-label">已过期</text>
        </view>
        <view class="stat-divider" />
        <view class="stat-col" @tap="goReminderTab">
          <text class="stat-num stat-num--blue">{{ reminderStore.todayStats.pending }}</text>
          <text class="stat-label">今日待服药</text>
        </view>
      </view>
    </view>

    <!-- 主内容区域 -->
    <view class="main-body">
      <!-- 白色圆角搜索框（右侧扫码图标） -->
      <view class="search-bar">
        <AppIcon name="search" :size="30" color="#94A3B8" />
        <input
          v-model="keyword"
          class="search-input"
          placeholder="搜索药品名称、通用名"
          placeholder-style="color: #94A3B8"
          confirm-type="search"
        />
        <view v-if="keyword" class="search-action" @tap="keyword = ''">
          <AppIcon name="x" :size="26" color="#94A3B8" />
        </view>
        <view v-else class="search-action" @tap="goAddWithScan">
          <AppIcon name="scan" :size="32" color="#475569" />
        </view>
      </view>

      <!-- 两排紧凑分类标签（对应设计图） -->
      <view class="cat-wrap">
        <view
          class="cat-pill"
          :class="{ 'cat-pill--active': selectedCategory === 'all' }"
          @tap="selectedCategory = 'all'"
        >
          全部
        </view>
        <view
          v-for="cat in MEDICINE_CATEGORIES"
          :key="cat.id"
          class="cat-pill"
          :class="{ 'cat-pill--active': selectedCategory === cat.id }"
          @tap="selectedCategory = cat.id"
        >
          {{ cat.label }}
        </view>
      </view>

      <!-- 存放位置筛选条 -->
      <view class="loc-bar">
        <scroll-view scroll-x class="loc-scroll" :show-scrollbar="false">
          <view class="loc-row">
            <text
              class="loc-chip"
              :class="{ 'loc-chip--active': selectedLocation === 'all' }"
              @tap="selectedLocation = 'all'"
            >
              全部存放点
            </text>
            <text
              v-for="loc in boxStore.currentLocations"
              :key="loc"
              class="loc-chip"
              :class="{ 'loc-chip--active': selectedLocation === loc }"
              @tap="selectedLocation = loc"
            >
              {{ loc }}
            </text>
          </view>
        </scroll-view>
        <text class="sort-text">按效期排序</text>
      </view>

      <!-- 药品卡片列表 -->
      <view class="med-list">
        <MedicineCard
          v-for="item in filteredMedicines"
          :key="item._id"
          :medicine="item"
          :warning-days="medicineStore.warningDays"
          @select="goDetail"
          @adjust="handleAdjust"
        />

        <EmptyState
          v-if="!medicineStore.loading && filteredMedicines.length === 0"
          icon-name="medkit"
          :title="hasActiveFilter ? '没有找到符合条件的药品' : '药箱还没有药品'"
          :desc="
            hasActiveFilter
              ? '试试清空搜索词或切换其他分类查看'
              : '点击右下角“扫码录入”快速建立家庭药箱档案'
          "
          :action-text="hasActiveFilter ? '重置筛选' : '立即添加药品'"
          @action="hasActiveFilter ? resetFilters() : goAdd()"
        />
      </view>
    </view>

    <!-- 右下角圆形绿色悬浮按钮：扫码录入 -->
    <view class="fab-scan" @tap="goAdd">
      <AppIcon name="scan" :size="40" color="#FFFFFF" :stroke-width="2.2" />
      <text class="fab-label">扫码录入</text>
    </view>

    <!-- 药箱切换弹窗 -->
    <BoxSwitcher
      :visible="showSwitcher"
      :boxes="boxStore.boxes"
      :current-box-id="boxStore.currentBoxId"
      @close="showSwitcher = false"
      @select="handleSwitchBox"
      @manage="goFamilyTab"
    />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import type { ExpiryLevel, Medicine, MedicineCategory } from '@/types/models'
import { PLACEHOLDER_ASSETS } from '@/utils/assets'
import { MEDICINE_CATEGORIES } from '@/utils/constants'
import { evaluateExpiry } from '@/utils/expiry'
import { useBoxStore } from '@/stores/boxStore'
import { useMedicineStore } from '@/stores/medicineStore'
import { useReminderStore } from '@/stores/reminderStore'
import AppIcon from '@/components/AppIcon.vue'
import MedicineCard from '@/components/MedicineCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import BoxSwitcher from '@/components/BoxSwitcher.vue'

const boxStore = useBoxStore()
const medicineStore = useMedicineStore()
const reminderStore = useReminderStore()

const showSwitcher = ref(false)
const keyword = ref('')
const selectedCategory = ref<'all' | MedicineCategory>('all')
const selectedLocation = ref<string>('all')
const statusFilter = ref<'all' | ExpiryLevel>('all')

const hasActiveFilter = computed(
  () =>
    keyword.value.trim().length > 0 ||
    selectedCategory.value !== 'all' ||
    selectedLocation.value !== 'all' ||
    statusFilter.value !== 'all',
)

const filteredMedicines = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return medicineStore.sortedItems.filter((med) => {
    if (selectedCategory.value !== 'all' && med.category !== selectedCategory.value) {
      return false
    }
    if (selectedLocation.value !== 'all' && med.location !== selectedLocation.value) {
      return false
    }
    if (statusFilter.value !== 'all') {
      const level = evaluateExpiry(med, medicineStore.warningDays).level
      if (level !== statusFilter.value) return false
    }
    if (kw) {
      const haystack = [
        med.name,
        med.genericName || '',
        med.location,
        med.dosageNote || '',
        ...(med.indications || []),
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(kw)) return false
    }
    return true
  })
})

async function loadData() {
  await boxStore.init()
  if (boxStore.currentBoxId) {
    await Promise.all([
      medicineStore.fetchList(boxStore.currentBoxId),
      reminderStore.fetchList(boxStore.currentBoxId),
    ])
  }
}

onShow(() => {
  loadData()
})

async function handleSwitchBox(boxId: string) {
  await boxStore.switchBox(boxId)
  resetFilters()
  await Promise.all([medicineStore.fetchList(boxId), reminderStore.fetchList(boxId)])
  uni.showToast({ title: `已切换至 ${boxStore.currentBox?.name}`, icon: 'none' })
}

async function handleAdjust(id: string, delta: number) {
  const updated = await medicineStore.adjustQuantity(id, delta)
  if (updated.quantity <= updated.minThreshold && delta < 0) {
    uni.showToast({ title: `${updated.name} 余量不足，记得补货`, icon: 'none' })
  }
}

function resetFilters() {
  keyword.value = ''
  selectedCategory.value = 'all'
  selectedLocation.value = 'all'
  statusFilter.value = 'all'
}

function goAdd() {
  uni.navigateTo({ url: '/pages/medicine-form/index' })
}

function goAddWithScan() {
  uni.navigateTo({ url: '/pages/medicine-form/index?autoScan=1' })
}

function goDetail(med: Medicine) {
  uni.navigateTo({ url: `/pages/medicine-detail/index?id=${med._id}` })
}

function goReminderTab() {
  uni.switchTab({ url: '/pages/reminder/index' })
}

function goFamilyTab() {
  showSwitcher.value = false
  uni.switchTab({ url: '/pages/family/index' })
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  background: #f4f7f6;
  padding-bottom: 170rpx;
}

.hero-backdrop {
  background: linear-gradient(180deg, #e7f7ef 0%, #eff9f3 65%, #f4f7f6 100%);
  padding: 16rpx 28rpx 20rpx;
}

.hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;
  min-height: 112rpx;
}

.box-pill {
  display: inline-flex;
  align-items: center;
  gap: 10rpx;
  background: rgba(255, 255, 255, 0.92);
  padding: 12rpx 22rpx;
  border-radius: 999rpx;
  box-shadow: 0 6rpx 18rpx rgba(19, 166, 105, 0.08);
  max-width: 65%;
  z-index: 2;
}

.box-pill-name {
  font-size: 28rpx;
  font-weight: 700;
  color: #1e293b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero-art {
  width: 210rpx;
  height: 148rpx;
  margin-bottom: -26rpx;
  margin-right: -8rpx;
  flex-shrink: 0;
}

.stats-card {
  display: flex;
  align-items: center;
  background: #ffffff;
  border-radius: 26rpx;
  padding: 26rpx 12rpx;
  box-shadow: 0 10rpx 30rpx rgba(16, 42, 36, 0.06);
  position: relative;
  z-index: 2;
}

.stat-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 6rpx 4rpx;
  border-radius: 16rpx;

  &--active {
    background: #ecfbf3;
  }
}

.stat-divider {
  width: 2rpx;
  height: 44rpx;
  background: #eef3f1;
}

.stat-num {
  font-size: 40rpx;
  font-weight: 800;
  line-height: 1.15;

  &--dark {
    color: #1e293b;
  }

  &--warn {
    color: #f59e0b;
  }

  &--danger {
    color: #ef4444;
  }

  &--blue {
    color: #2563eb;
  }
}

.stat-label {
  font-size: 21rpx;
  color: #64748b;
  margin-top: 8rpx;
}

.main-body {
  padding: 8rpx 28rpx 0;
}

.search-bar {
  display: flex;
  align-items: center;
  gap: 14rpx;
  background: #ffffff;
  border-radius: 999rpx;
  height: 82rpx;
  padding: 0 26rpx;
  box-shadow: 0 6rpx 20rpx rgba(16, 42, 36, 0.04);
  margin-bottom: 22rpx;
}

.search-input {
  flex: 1;
  font-size: 26rpx;
  color: #1e293b;
}

.search-action {
  padding: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.cat-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
  margin-bottom: 18rpx;
}

.cat-pill {
  padding: 10rpx 24rpx;
  border-radius: 999rpx;
  background: #ffffff;
  color: #475569;
  font-size: 24rpx;
  font-weight: 500;
  box-shadow: 0 2rpx 10rpx rgba(16, 42, 36, 0.035);

  &--active {
    background: #13a669;
    color: #ffffff;
    font-weight: 600;
    box-shadow: 0 6rpx 16rpx rgba(19, 166, 105, 0.24);
  }
}

.loc-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14rpx;
  margin-bottom: 18rpx;
}

.loc-scroll {
  flex: 1;
  white-space: nowrap;
}

.loc-row {
  display: inline-flex;
  gap: 12rpx;
}

.loc-chip {
  font-size: 22rpx;
  color: #64748b;
  padding: 6rpx 16rpx;
  border-radius: 10rpx;
  background: #e9f0ed;

  &--active {
    background: #dcfce7;
    color: #13a669;
    font-weight: 600;
  }
}

.sort-text {
  font-size: 22rpx;
  color: #94a3b8;
  flex-shrink: 0;
}

.fab-scan {
  position: fixed;
  right: 32rpx;
  bottom: 44rpx;
  width: 124rpx;
  height: 124rpx;
  border-radius: 50%;
  background: linear-gradient(145deg, #1cc47c 0%, #109e62 100%);
  box-shadow: 0 12rpx 30rpx rgba(19, 166, 105, 0.36);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4rpx;
  z-index: 90;
}

.fab-label {
  color: #ffffff;
  font-size: 20rpx;
  font-weight: 600;
  line-height: 1;
}
</style>
