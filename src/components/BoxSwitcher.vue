<template>
  <view v-if="visible" class="sheet-mask" @tap="$emit('close')">
    <view class="sheet-panel safe-bottom" @tap.stop>
      <view class="sheet-header">
        <text class="sheet-title">切换家庭药箱</text>
        <view class="sheet-close" @tap="$emit('close')">
          <AppIcon name="x" :size="34" color="#94A3B8" />
        </view>
      </view>

      <scroll-view scroll-y class="box-list">
        <view
          v-for="box in boxes"
          :key="box._id"
          class="box-item"
          :class="{ 'box-item--active': box._id === currentBoxId }"
          @tap="handlePick(box._id)"
        >
          <view class="box-left">
            <view class="box-icon-wrap">
              <AppIcon
                name="medkit"
                :size="36"
                :color="box._id === currentBoxId ? '#FFFFFF' : '#13A669'"
              />
            </view>
            <view class="box-info">
              <text class="box-name">{{ box.name }}</text>
              <text class="box-sub">
                共 {{ box.members.length }} 位成员 · 邀请码 {{ box.inviteCode }}
              </text>
            </view>
          </view>
          <text v-if="box._id === currentBoxId" class="box-check">当前</text>
        </view>
      </scroll-view>

      <view class="sheet-actions">
        <button class="btn-secondary" @tap="$emit('manage')">管理 / 创建 / 加入药箱</button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import type { MedicineBox } from '@/types/models'
import AppIcon from './AppIcon.vue'

defineProps<{
  visible: boolean
  boxes: MedicineBox[]
  currentBoxId: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'select', boxId: string): void
  (e: 'manage'): void
}>()

function handlePick(boxId: string) {
  emit('select', boxId)
  emit('close')
}
</script>

<style lang="scss" scoped>
.sheet-mask {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.42);
  z-index: 999;
  display: flex;
  align-items: flex-end;
}

.sheet-panel {
  width: 100%;
  background: #ffffff;
  border-radius: 32rpx 32rpx 0 0;
  padding: 32rpx 32rpx 24rpx;
  max-height: 75vh;
  display: flex;
  flex-direction: column;
}

.sheet-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.sheet-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #1e293b;
}

.sheet-close {
  padding: 8rpx;
}

.box-list {
  max-height: 50vh;
}

.box-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx;
  border-radius: 20rpx;
  background: #f6f9f8;
  margin-bottom: 16rpx;
  border: 2rpx solid transparent;

  &--active {
    background: #ecfbf3;
    border-color: #13a669;

    .box-icon-wrap {
      background: #13a669;
    }
  }
}

.box-left {
  display: flex;
  align-items: center;
  gap: 18rpx;
}

.box-icon-wrap {
  width: 72rpx;
  height: 72rpx;
  border-radius: 18rpx;
  background: #e8f8f0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.box-info {
  display: flex;
  flex-direction: column;
}

.box-name {
  font-size: 28rpx;
  font-weight: 700;
  color: #1e293b;
}

.box-sub {
  font-size: 22rpx;
  color: #64748b;
  margin-top: 4rpx;
}

.box-check {
  font-size: 22rpx;
  font-weight: 700;
  color: #13a669;
  background: #d1fae5;
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
}

.sheet-actions {
  margin-top: 16rpx;
}
</style>
