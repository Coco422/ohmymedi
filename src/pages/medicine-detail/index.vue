<template>
  <view v-if="medicine" class="page safe-bottom">
    <!-- 头部药品概览卡 -->
    <view class="hero-card">
      <view class="hero-top">
        <view class="thumb-lg">
          <image class="thumb-img" :src="thumbSrc" mode="aspectFill" @tap="previewImage" />
        </view>
        <view class="hero-info">
          <view class="title-row">
            <text class="med-title">{{ medicine.name }}</text>
            <StatusBadge :type="evaluation.level" :text="evaluation.label" />
          </view>
          <text v-if="medicine.genericName" class="med-generic">{{ medicine.genericName }}</text>
          <view class="meta-chips">
            <text class="chip">{{ catInfo.label }}</text>
            <view class="chip chip--loc">
              <AppIcon name="map-pin" :size="22" color="#64748B" />
              <text>{{ medicine.location }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 效期健康进度条 -->
      <view class="expiry-meter">
        <view class="meter-row">
          <text class="meter-label">
            {{ evaluation.isOpenedLimit ? '开封后有效期至' : '药盒有效期至' }}
          </text>
          <text class="meter-date">{{ evaluation.effectiveDate }}</text>
        </view>
        <view class="meter-track">
          <view
            class="meter-fill"
            :class="`meter-fill--${evaluation.level}`"
            :style="{ width: `${progress}%` }"
          />
        </view>
        <text v-if="medicine.openedDate" class="opened-note">
          已于 {{ medicine.openedDate }} 开封（有效 {{ medicine.openedValidDays }} 天，原效期至
          {{ medicine.expiryDate }}）
        </text>
      </view>
    </view>

    <!-- 库存快捷调整 -->
    <view class="section-card">
      <view class="stock-row">
        <view>
          <text class="sec-title">当前库存</text>
          <text class="stock-sub">
            补货预警阈值：{{ medicine.minThreshold }} {{ medicine.unit }}
          </text>
        </view>
        <view class="stock-ctrl">
          <view class="ctrl-btn" @tap="adjust(-1)">
            <AppIcon name="minus" :size="26" color="#475569" />
          </view>
          <text class="ctrl-num">{{ medicine.quantity }} {{ medicine.unit }}</text>
          <view class="ctrl-btn ctrl-btn--plus" @tap="adjust(1)">
            <AppIcon name="plus" :size="26" color="#FFFFFF" />
          </view>
        </view>
      </view>
    </view>

    <!-- 详情信息 -->
    <view class="section-card">
      <text class="sec-title">用药说明与档案</text>

      <view v-if="medicine.indications && medicine.indications.length > 0" class="detail-row">
        <text class="detail-label">适应症</text>
        <view class="indication-wrap">
          <text v-for="tag in medicine.indications" :key="tag" class="ind-tag">{{ tag }}</text>
        </view>
      </view>

      <view class="detail-row">
        <text class="detail-label">用法用量</text>
        <text class="detail-val">{{ medicine.dosageNote || '未填写，请遵医嘱或查看说明书' }}</text>
      </view>

      <view v-if="medicine.barcode" class="detail-row">
        <text class="detail-label">条形码 / 追溯码</text>
        <text class="detail-val">{{ medicine.barcode }}</text>
      </view>
    </view>

    <!-- 快捷操作区 -->
    <view class="action-grid">
      <button class="btn-primary btn-with-icon" @tap="goAddReminder">
        <AppIcon name="bell" :size="30" color="#FFFFFF" />
        <text>为此药添加服药提醒</text>
      </button>
      <view class="secondary-row">
        <button class="btn-secondary" style="flex: 1" @tap="goEdit">编辑档案</button>
        <button class="btn-danger-outline" style="flex: 1" @tap="confirmDiscard">
          标记清理 / 删除
        </button>
      </view>
    </view>
  </view>

  <EmptyState
    v-else
    icon-name="search"
    title="未找到该药品档案"
    action-text="返回药箱"
    @action="goBack"
  />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { getMedicineThumb } from '@/utils/assets'
import { CATEGORY_MAP } from '@/utils/constants'
import { evaluateExpiry, getExpiryProgress } from '@/utils/expiry'
import { useBoxStore } from '@/stores/boxStore'
import { useMedicineStore } from '@/stores/medicineStore'
import AppIcon from '@/components/AppIcon.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import EmptyState from '@/components/EmptyState.vue'

const boxStore = useBoxStore()
const medicineStore = useMedicineStore()

const medicineId = ref('')

const medicine = computed(() => medicineStore.findById(medicineId.value))
const catInfo = computed(() =>
  medicine.value ? CATEGORY_MAP[medicine.value.category] || CATEGORY_MAP.other : CATEGORY_MAP.other,
)
const thumbSrc = computed(() =>
  medicine.value ? getMedicineThumb(medicine.value.imageUrl, medicine.value.category) : '',
)
const evaluation = computed(() =>
  medicine.value
    ? evaluateExpiry(medicine.value, medicineStore.warningDays)
    : { effectiveDate: '', isOpenedLimit: false, daysLeft: 0, level: 'normal' as const, label: '' },
)
const progress = computed(() => (medicine.value ? getExpiryProgress(medicine.value) : 0))

onLoad((query) => {
  if (query?.id) {
    medicineId.value = String(query.id)
  }
})

onShow(async () => {
  await boxStore.init()
  if (boxStore.currentBoxId) {
    await medicineStore.fetchList(boxStore.currentBoxId)
  }
})

async function adjust(delta: number) {
  if (!medicine.value) return
  await medicineStore.adjustQuantity(medicine.value._id, delta)
}

function previewImage() {
  if (!medicine.value?.imageUrl) return
  uni.previewImage({ urls: [medicine.value.imageUrl] })
}

function goAddReminder() {
  if (!medicine.value) return
  uni.navigateTo({
    url: `/pages/reminder-form/index?medicineId=${medicine.value._id}`,
  })
}

function goEdit() {
  if (!medicine.value) return
  uni.navigateTo({
    url: `/pages/medicine-form/index?id=${medicine.value._id}`,
  })
}

function confirmDiscard() {
  if (!medicine.value) return
  const target = medicine.value
  uni.showActionSheet({
    itemList: ['标记为已清理 / 丢弃（归档）', '彻底删除该条记录'],
    itemColor: '#DC2626',
    success: async (res) => {
      if (res.tapIndex === 0) {
        await medicineStore.discardMedicine(target._id)
        uni.showToast({ title: '已清理归档', icon: 'success' })
      } else if (res.tapIndex === 1) {
        await medicineStore.removeMedicine(target._id)
        uni.showToast({ title: '已删除', icon: 'none' })
      }
      setTimeout(() => uni.navigateBack(), 350)
    },
  })
}

function goBack() {
  uni.navigateBack()
}
</script>

<style lang="scss" scoped>
.page {
  padding: 20rpx 28rpx 80rpx;
  min-height: 100vh;
  background: #f4f7f6;
}

.hero-card,
.section-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 26rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 8rpx 26rpx rgba(16, 42, 36, 0.045);
}

.hero-top {
  display: flex;
  gap: 22rpx;
}

.thumb-lg {
  width: 136rpx;
  height: 136rpx;
  border-radius: 20rpx;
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

.hero-info {
  flex: 1;
  min-width: 0;
}

.title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10rpx;
}

.med-title {
  font-size: 31rpx;
  font-weight: 700;
  color: #1e293b;
  flex: 1;
}

.med-generic {
  display: block;
  font-size: 23rpx;
  color: #64748b;
  margin-top: 4rpx;
}

.meta-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 12rpx;
}

.chip {
  font-size: 21rpx;
  color: #475569;
  background: #f4f7f6;
  padding: 4rpx 14rpx;
  border-radius: 10rpx;

  &--loc {
    display: inline-flex;
    align-items: center;
    gap: 6rpx;
  }
}

.expiry-meter {
  margin-top: 24rpx;
  padding-top: 20rpx;
  border-top: 2rpx solid #f1f5f4;
}

.meter-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12rpx;
}

.meter-label {
  font-size: 24rpx;
  color: #64748b;
}

.meter-date {
  font-size: 26rpx;
  font-weight: 700;
  color: #1e293b;
}

.meter-track {
  height: 14rpx;
  background: #eef3f1;
  border-radius: 999rpx;
  overflow: hidden;
}

.meter-fill {
  height: 100%;
  border-radius: 999rpx;

  &--normal {
    background: linear-gradient(90deg, #16b372, #13a669);
  }

  &--expiring {
    background: #f59e0b;
  }

  &--expired {
    background: #ef4444;
  }
}

.opened-note {
  display: block;
  margin-top: 12rpx;
  font-size: 22rpx;
  color: #d97706;
}

.stock-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
}

.sec-title {
  display: block;
  font-size: 28rpx;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 8rpx;
}

.stock-sub {
  font-size: 22rpx;
  color: #64748b;
}

.stock-ctrl {
  display: flex;
  align-items: center;
  gap: 14rpx;
}

.ctrl-btn {
  width: 56rpx;
  height: 56rpx;
  border-radius: 16rpx;
  background: #f1f5f4;
  display: flex;
  align-items: center;
  justify-content: center;

  &--plus {
    background: #13a669;
  }
}

.ctrl-num {
  font-size: 28rpx;
  font-weight: 800;
  color: #1e293b;
  min-width: 84rpx;
  text-align: center;
}

.detail-row {
  margin-top: 18rpx;
  padding-top: 16rpx;
  border-top: 2rpx solid #f6f9f8;
}

.detail-label {
  display: block;
  font-size: 22rpx;
  color: #94a3b8;
  margin-bottom: 8rpx;
}

.detail-val {
  display: block;
  font-size: 26rpx;
  color: #334155;
  line-height: 1.6;
}

.indication-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.ind-tag {
  background: #e8f8f0;
  color: #13a669;
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
  font-size: 22rpx;
  font-weight: 600;
}

.action-grid {
  margin-top: 26rpx;
}

.btn-with-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
}

.secondary-row {
  display: flex;
  gap: 16rpx;
  margin-top: 16rpx;
}

.btn-danger-outline {
  background: #feecec;
  color: #e53e3e;
  border: 2rpx solid #fecaca;
  border-radius: 999rpx;
  height: 84rpx;
  line-height: 84rpx;
  font-size: 26rpx;
  font-weight: 600;
}
</style>
