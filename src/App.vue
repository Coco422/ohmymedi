<script setup lang="ts">
import { onLaunch, onShow } from '@dcloudio/uni-app'
import { initCloud } from '@/services/cloud'

onLaunch(() => {
  initCloud()
})

onShow(() => {
  // App foreground hook
})
</script>

<style lang="scss">
page {
  background-color: #f4f7f6;
  color: #1e293b;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  font-size: 28rpx;
  line-height: 1.5;
  box-sizing: border-box;
}

view,
text,
scroll-view,
input,
textarea,
button {
  box-sizing: border-box;
}

button::after {
  border: none;
}

.card {
  background: #ffffff;
  border-radius: 24rpx;
  box-shadow: 0 8rpx 28rpx rgba(16, 42, 36, 0.045);
}

.btn-primary {
  background: linear-gradient(135deg, #16b372 0%, #0f9c60 100%);
  color: #ffffff;
  border-radius: 999rpx;
  font-weight: 600;
  font-size: 28rpx;
  height: 86rpx;
  line-height: 86rpx;
  text-align: center;
  border: none;
  box-shadow: 0 8rpx 20rpx rgba(19, 166, 105, 0.22);
}

.btn-secondary {
  background: #ecfbf3;
  color: #13a669;
  border-radius: 999rpx;
  font-weight: 600;
  font-size: 28rpx;
  height: 84rpx;
  line-height: 84rpx;
  text-align: center;
  border: 2rpx solid #bdecd4;
}

.safe-bottom {
  padding-bottom: calc(36rpx + env(safe-area-inset-bottom));
}
</style>
