<template>
  <view class="empty-state">
    <view class="empty-circle">
      <AppIcon :name="iconName" :size="56" color="#13A669" :stroke-width="1.8" />
    </view>
    <text class="empty-title">{{ title }}</text>
    <text v-if="desc" class="empty-desc">{{ desc }}</text>
    <button v-if="actionText" class="empty-btn" @tap="$emit('action')">
      {{ actionText }}
    </button>
  </view>
</template>

<script setup lang="ts">
import AppIcon, { type IconName } from './AppIcon.vue'

withDefaults(
  defineProps<{
    iconName?: IconName
    title: string
    desc?: string
    actionText?: string
  }>(),
  {
    iconName: 'medkit',
    desc: '',
    actionText: '',
  },
)

defineEmits<{
  (e: 'action'): void
}>()
</script>

<style lang="scss" scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 72rpx 48rpx;
  text-align: center;
}

.empty-circle {
  width: 112rpx;
  height: 112rpx;
  border-radius: 50%;
  background: #e8f8f0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 22rpx;
}

.empty-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #334155;
  margin-bottom: 10rpx;
}

.empty-desc {
  font-size: 24rpx;
  color: #94a3b8;
  line-height: 1.6;
  max-width: 480rpx;
}

.empty-btn {
  margin-top: 30rpx;
  background: linear-gradient(135deg, #16b372 0%, #0f9c60 100%);
  color: #ffffff;
  font-size: 26rpx;
  font-weight: 600;
  padding: 0 42rpx;
  height: 76rpx;
  line-height: 76rpx;
  border-radius: 999rpx;
}
</style>
