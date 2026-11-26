<template>
  <view class="med-card" @tap="$emit('select', medicine)">
    <!-- 左侧药品实拍/占位缩略图 -->
    <view class="thumb-wrap">
      <image class="thumb-img" :src="thumbSrc" mode="aspectFill" />
    </view>

    <!-- 右侧信息主体 -->
    <view class="med-body">
      <view class="med-top">
        <view class="name-col">
          <text class="med-name">{{ medicine.name }}</text>
          <text class="cat-sub">{{ catInfo.label }}</text>
        </view>
        <StatusBadge :type="evaluation.level" :text="evaluation.label" />
      </view>

      <view class="meta-line">
        <view class="loc-wrap">
          <AppIcon name="map-pin" :size="24" color="#94A3B8" />
          <text class="meta-text">存放：{{ medicine.location }}</text>
        </view>
        <text class="stock-inline">库存：{{ medicine.quantity }} {{ medicine.unit }}</text>
      </view>

      <view class="med-bottom">
        <view class="extra-left">
          <text v-if="lowStock" class="low-pill">库存不足</text>
          <text v-else class="expiry-hint">效期 {{ evaluation.effectiveDate }}</text>
        </view>

        <view class="qty-stepper" @tap.stop>
          <view class="step-btn" @tap="$emit('adjust', medicine._id, -1)">
            <AppIcon name="minus" :size="22" color="#64748B" :stroke-width="2.4" />
          </view>
          <text class="qty-num">{{ medicine.quantity }}</text>
          <view class="step-btn step-btn--plus" @tap="$emit('adjust', medicine._id, 1)">
            <AppIcon name="plus" :size="22" color="#13A669" :stroke-width="2.4" />
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Medicine } from '@/types/models'
import { getMedicineThumb } from '@/utils/assets'
import { CATEGORY_MAP } from '@/utils/constants'
import { evaluateExpiry, isLowStock } from '@/utils/expiry'
import AppIcon from './AppIcon.vue'
import StatusBadge from './StatusBadge.vue'

const props = withDefaults(
  defineProps<{
    medicine: Medicine
    warningDays?: number
  }>(),
  {
    warningDays: 30,
  },
)

defineEmits<{
  (e: 'select', medicine: Medicine): void
  (e: 'adjust', id: string, delta: number): void
}>()

const catInfo = computed(() => CATEGORY_MAP[props.medicine.category] || CATEGORY_MAP.other)
const evaluation = computed(() => evaluateExpiry(props.medicine, props.warningDays))
const lowStock = computed(() => isLowStock(props.medicine))
const thumbSrc = computed(() => getMedicineThumb(props.medicine.imageUrl, props.medicine.category))
</script>

<style lang="scss" scoped>
.med-card {
  display: flex;
  align-items: stretch;
  gap: 22rpx;
  background: #ffffff;
  border-radius: 24rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 8rpx 26rpx rgba(16, 42, 36, 0.045);
}

.thumb-wrap {
  width: 128rpx;
  height: 128rpx;
  border-radius: 18rpx;
  background: #f6f9f8;
  border: 2rpx solid #eef3f1;
  overflow: hidden;
  flex-shrink: 0;
  align-self: center;
}

.thumb-img {
  width: 100%;
  height: 100%;
  display: block;
}

.med-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.med-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12rpx;
}

.name-col {
  flex: 1;
  min-width: 0;
}

.med-name {
  display: block;
  font-size: 30rpx;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cat-sub {
  display: block;
  font-size: 22rpx;
  color: #94a3b8;
  margin-top: 4rpx;
}

.meta-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
  margin-top: 12rpx;
}

.loc-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
  min-width: 0;
}

.meta-text {
  font-size: 22rpx;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stock-inline {
  font-size: 22rpx;
  color: #475569;
  font-weight: 500;
  flex-shrink: 0;
}

.med-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 14rpx;
}

.extra-left {
  display: flex;
  align-items: center;
}

.low-pill {
  font-size: 20rpx;
  font-weight: 600;
  color: #d97706;
  background: #fff4e0;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.expiry-hint {
  font-size: 21rpx;
  color: #94a3b8;
}

.qty-stepper {
  display: inline-flex;
  align-items: center;
  gap: 12rpx;
}

.step-btn {
  width: 44rpx;
  height: 44rpx;
  border-radius: 12rpx;
  background: #f1f5f4;
  display: flex;
  align-items: center;
  justify-content: center;

  &--plus {
    background: #e8f8f0;
  }
}

.qty-num {
  min-width: 44rpx;
  text-align: center;
  font-size: 26rpx;
  font-weight: 700;
  color: #1e293b;
}
</style>
