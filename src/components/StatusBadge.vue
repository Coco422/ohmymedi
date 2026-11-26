<template>
  <view class="status-badge" :class="`status-badge--${type}`">
    <text class="status-text">{{ text }}</text>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  type: 'normal' | 'expiring' | 'expired' | 'info' | 'muted'
  text: string
}>()
</script>

<style lang="scss" scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6rpx 16rpx;
  border-radius: 12rpx;
  font-size: 22rpx;
  font-weight: 600;
  line-height: 1.25;
  white-space: nowrap;
  flex-shrink: 0;

  &--normal {
    background: #e8f8f0;
    color: #13a669;
  }

  &--expiring {
    background: #fff4e0;
    color: #d97706;
  }

  &--expired {
    background: #feecec;
    color: #e53e3e;
  }

  &--info {
    background: #eaf3ff;
    color: #2563eb;
  }

  &--muted {
    background: #f1f5f9;
    color: #64748b;
  }
}
</style>
