<template>
  <view class="page">
    <!-- 顶部薄荷渐变个人资料头图 -->
    <view class="profile-hero">
      <view class="profile-row">
        <view class="profile-left">
          <image
            class="avatar-lg"
            :src="PLACEHOLDER_ASSETS.avatarOwner"
            mode="aspectFill"
          />
          <view>
            <text class="profile-name">{{ boxStore.settings.userNickName || '小雨' }}</text>
            <text class="profile-sub">家庭健康的贴心管家 ›</text>
          </view>
        </view>
        <view class="settings-btn" @tap="showCloudModal = true">
          <AppIcon name="settings" :size="40" color="#334155" />
        </view>
      </view>

      <!-- 当前家庭药箱摘要卡 -->
      <view v-if="boxStore.currentBox" class="current-box-card" @tap="showSwitcher = true">
        <view class="box-left">
          <view class="box-green-badge">
            <AppIcon name="medkit" :size="38" color="#FFFFFF" />
          </view>
          <view>
            <text class="box-name">{{ boxStore.currentBox.name }}</text>
            <text class="box-meta">
              共 {{ boxStore.currentBox.members.length }} 位成员 · {{ medicineStore.summary.total }} 种药品
            </text>
          </view>
        </view>
        <AppIcon name="chevron-right" :size="28" color="#94A3B8" />
      </view>
    </view>

    <view class="main-body">
      <!-- 家庭成员卡片 -->
      <view v-if="boxStore.currentBox" class="section-card">
        <view class="sec-head">
          <text class="sec-title">家庭成员 ({{ boxStore.currentBox.members.length }})</text>
          <text class="sec-link" @tap="showAddMember = true">管理成员 ›</text>
        </view>

        <view
          v-for="(member, idx) in boxStore.currentBox.members"
          :key="member.openid"
          class="member-row"
        >
          <view class="member-left">
            <image
              class="avatar-sm"
              :src="getMemberAvatar(member.role, idx)"
              mode="aspectFill"
            />
            <text class="member-name">
              {{ member.nickName }}{{ member.role === 'owner' ? '（我）' : '' }}
            </text>
          </view>
          <text
            class="role-badge"
            :class="member.role === 'owner' ? 'role-badge--owner' : 'role-badge--member'"
          >
            {{ member.role === 'owner' ? '管理员' : '成员' }}
          </text>
        </view>

        <button class="invite-row-btn" open-type="share" @tap="copyInviteCode">
          <AppIcon name="user-plus" :size="28" color="#13A669" />
          <text>邀请家人加入（邀请码 {{ boxStore.currentBox.inviteCode }}）</text>
        </button>
      </view>

      <!-- 存放位置管理 -->
      <view class="section-card">
        <view class="sec-head">
          <view class="title-with-icon">
            <AppIcon name="package" :size="30" color="#13A669" />
            <text class="sec-title">存放位置管理</text>
          </view>
          <text class="sec-link" @tap="editingLocations = !editingLocations">
            {{ editingLocations ? '完成' : '管理 ›' }}
          </text>
        </view>

        <view class="loc-grid">
          <view
            v-for="(loc, idx) in boxStore.currentLocations"
            :key="loc"
            class="loc-pill"
            :class="{ 'loc-pill--primary': idx === 0 && !editingLocations }"
          >
            <text>{{ loc }}</text>
            <text
              v-if="editingLocations && boxStore.currentLocations.length > 1"
              class="loc-del"
              @tap="removeLocation(loc)"
            >
              ×
            </text>
          </view>
        </view>

        <view v-if="editingLocations" class="inline-form">
          <input
            v-model="newLocation"
            class="inline-input"
            placeholder="输入新存放位置，如：玄关抽屉"
          />
          <button class="inline-btn" @tap="addLocation">添加</button>
        </view>
      </view>

      <!-- 多药箱管理 -->
      <view class="section-card">
        <view class="sec-head">
          <view class="title-with-icon">
            <AppIcon name="layers" :size="30" color="#13A669" />
            <text class="sec-title">多药箱管理</text>
          </view>
          <text class="sec-sub-count">{{ boxStore.boxes.length }} 个药箱</text>
        </view>

        <view class="dual-actions">
          <view class="action-tile action-tile--mint" @tap="showCreateModal = true">
            <AppIcon name="plus" :size="28" color="#13A669" :stroke-width="2.4" />
            <text class="tile-text tile-text--mint">创建新药箱</text>
          </view>
          <view class="action-tile action-tile--gray" @tap="showJoinModal = true">
            <AppIcon name="link" :size="28" color="#334155" />
            <text class="tile-text">输入邀请码加入</text>
          </view>
        </view>
      </view>

      <!-- 系统设置列表卡片 -->
      <view class="list-card">
        <picker
          :range="warningLabels"
          :value="warningIndex"
          @change="onWarningDaysChange"
        >
          <view class="list-row">
            <view class="row-left">
              <AppIcon name="calendar-clock" :size="32" color="#475569" />
              <text class="row-label">临期预警提前天数</text>
            </view>
            <view class="row-right">
              <text class="row-val">{{ boxStore.settings.warningDays }} 天</text>
              <AppIcon name="chevron-right" :size="26" color="#94A3B8" />
            </view>
          </view>
        </picker>

        <view class="row-divider" />

        <view class="list-row" @tap="showCloudModal = true">
          <view class="row-left">
            <AppIcon name="cloud" :size="32" color="#475569" />
            <text class="row-label">云开发状态</text>
          </view>
          <view class="row-right">
            <view
              class="status-dot"
              :class="boxStore.cloudActive ? 'status-dot--ok' : 'status-dot--demo'"
            />
            <text class="row-val">
              {{ boxStore.cloudActive ? '正常' : '演示模式' }}
            </text>
            <AppIcon name="chevron-right" :size="26" color="#94A3B8" />
          </view>
        </view>

        <view class="row-divider" />

        <view class="list-row" @tap="showCloudModal = true">
          <view class="row-left">
            <AppIcon name="bell" :size="32" color="#475569" />
            <text class="row-label">订阅消息管理</text>
          </view>
          <view class="row-right">
            <text class="row-val">
              {{ boxStore.settings.subscribeTemplateId ? '已配置' : '待配置' }}
            </text>
            <AppIcon name="chevron-right" :size="26" color="#94A3B8" />
          </view>
        </view>
      </view>
    </view>

    <!-- 药箱切换器 -->
    <BoxSwitcher
      :visible="showSwitcher"
      :boxes="boxStore.boxes"
      :current-box-id="boxStore.currentBoxId"
      @close="showSwitcher = false"
      @select="handleSwitch"
      @manage="showSwitcher = false"
    />

    <!-- 创建新药箱弹窗 -->
    <view v-if="showCreateModal" class="modal-mask" @tap="showCreateModal = false">
      <view class="modal-panel" @tap.stop>
        <text class="modal-title">创建新药箱</text>
        <input
          v-model="newBoxName"
          class="modal-input"
          placeholder="例如：爸妈家药箱、出差便携药包"
        />
        <view class="modal-btns">
          <button class="modal-cancel" @tap="showCreateModal = false">取消</button>
          <button class="modal-confirm" @tap="submitCreateBox">创建</button>
        </view>
      </view>
    </view>

    <!-- 邀请码加入弹窗 -->
    <view v-if="showJoinModal" class="modal-mask" @tap="showJoinModal = false">
      <view class="modal-panel" @tap.stop>
        <text class="modal-title">输入 6 位邀请码加入药箱</text>
        <input
          v-model="joinCode"
          class="modal-input"
          maxlength="6"
          placeholder="例如 MEDI88"
        />
        <view class="modal-btns">
          <button class="modal-cancel" @tap="showJoinModal = false">取消</button>
          <button class="modal-confirm" @tap="submitJoinBox">立即加入</button>
        </view>
      </view>
    </view>

    <!-- 添加家庭成员标签弹窗 -->
    <view v-if="showAddMember" class="modal-mask" @tap="showAddMember = false">
      <view class="modal-panel" @tap.stop>
        <text class="modal-title">添加家庭成员</text>
        <input
          v-model="newMemberName"
          class="modal-input"
          placeholder="例如：宝宝、外婆、配偶"
        />
        <view class="modal-btns">
          <button class="modal-cancel" @tap="showAddMember = false">取消</button>
          <button class="modal-confirm" @tap="submitAddMember">添加</button>
        </view>
      </view>
    </view>

    <!-- 云开发与个人设置弹窗 -->
    <view v-if="showCloudModal" class="modal-mask" @tap="showCloudModal = false">
      <view class="modal-panel" @tap.stop>
        <text class="modal-title">云开发与个人配置</text>

        <view class="modal-field">
          <text class="modal-label">我的昵称</text>
          <input v-model="userNickName" class="modal-input" placeholder="例如：小雨" />
        </view>

        <view class="modal-field">
          <text class="modal-label">微信云开发环境 ID（留空则本地演示）</text>
          <input v-model="cloudEnvId" class="modal-input" placeholder="cloud1-xxxxxx" />
        </view>

        <view class="modal-field">
          <text class="modal-label">订阅消息模板 ID</text>
          <input v-model="subscribeTemplateId" class="modal-input" placeholder="模板 ID" />
        </view>

        <view class="modal-btns">
          <button class="modal-cancel" @tap="confirmResetDemo">重置演示数据</button>
          <button class="modal-confirm" @tap="saveCloudSettings">保存配置</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { onShareAppMessage, onShow } from '@dcloudio/uni-app'
import { getMemberAvatar, PLACEHOLDER_ASSETS } from '@/utils/assets'
import { WARNING_DAYS_OPTIONS } from '@/utils/constants'
import { useBoxStore } from '@/stores/boxStore'
import { useMedicineStore } from '@/stores/medicineStore'
import { useReminderStore } from '@/stores/reminderStore'
import AppIcon from '@/components/AppIcon.vue'
import BoxSwitcher from '@/components/BoxSwitcher.vue'

const boxStore = useBoxStore()
const medicineStore = useMedicineStore()
const reminderStore = useReminderStore()

const showSwitcher = ref(false)
const editingLocations = ref(false)
const newLocation = ref('')

const showCreateModal = ref(false)
const newBoxName = ref('')

const showJoinModal = ref(false)
const joinCode = ref('')

const showAddMember = ref(false)
const newMemberName = ref('')

const showCloudModal = ref(false)
const userNickName = ref('')
const cloudEnvId = ref('')
const subscribeTemplateId = ref('')

const warningLabels = WARNING_DAYS_OPTIONS.map((d) => `${d} 天`)
const warningIndex = computed(() =>
  Math.max(0, WARNING_DAYS_OPTIONS.indexOf(boxStore.settings.warningDays)),
)

onShow(async () => {
  await boxStore.init()
  if (boxStore.currentBoxId) {
    await medicineStore.fetchList(boxStore.currentBoxId)
  }
  userNickName.value = boxStore.settings.userNickName || '小雨'
  cloudEnvId.value = boxStore.settings.cloudEnvId
  subscribeTemplateId.value = boxStore.settings.subscribeTemplateId
})

onShareAppMessage(() => {
  const box = boxStore.currentBox
  return {
    title: `邀请你加入「${box?.name || '家庭药箱'}」（邀请码：${box?.inviteCode || ''}）`,
    path: `/pages/index/index?inviteCode=${box?.inviteCode || ''}`,
  }
})

function copyInviteCode() {
  const code = boxStore.currentBox?.inviteCode
  if (!code) return
  uni.setClipboardData({
    data: code,
    success: () => {
      uni.showToast({ title: '邀请码已复制，可发给家人', icon: 'none' })
    },
  })
}

async function addLocation() {
  const val = newLocation.value.trim()
  if (!val) return
  if (boxStore.currentLocations.includes(val)) {
    uni.showToast({ title: '该位置已存在', icon: 'none' })
    return
  }
  await boxStore.updateLocations([...boxStore.currentLocations, val])
  newLocation.value = ''
  uni.showToast({ title: '已添加位置', icon: 'success' })
}

async function removeLocation(loc: string) {
  await boxStore.updateLocations(boxStore.currentLocations.filter((l) => l !== loc))
}

async function handleSwitch(boxId: string) {
  if (boxId === boxStore.currentBoxId) return
  await boxStore.switchBox(boxId)
  await Promise.all([medicineStore.fetchList(boxId), reminderStore.fetchList(boxId)])
  uni.showToast({ title: `已切换至 ${boxStore.currentBox?.name}`, icon: 'none' })
}

async function submitCreateBox() {
  if (!newBoxName.value.trim()) {
    uni.showToast({ title: '请输入药箱名称', icon: 'none' })
    return
  }
  const created = await boxStore.createBox(newBoxName.value.trim(), 'medkit')
  await Promise.all([medicineStore.fetchList(created._id), reminderStore.fetchList(created._id)])
  newBoxName.value = ''
  showCreateModal.value = false
  uni.showToast({ title: '药箱创建成功', icon: 'success' })
}

async function submitJoinBox() {
  try {
    const joined = await boxStore.joinBox(joinCode.value)
    await Promise.all([medicineStore.fetchList(joined._id), reminderStore.fetchList(joined._id)])
    joinCode.value = ''
    showJoinModal.value = false
    uni.showToast({ title: `已加入 ${joined.name}`, icon: 'success' })
  } catch (err) {
    uni.showToast({ title: (err as Error).message || '加入失败', icon: 'none' })
  }
}

async function submitAddMember() {
  if (!newMemberName.value.trim()) return
  await boxStore.addMember(newMemberName.value.trim())
  newMemberName.value = ''
  showAddMember.value = false
  uni.showToast({ title: '成员已添加', icon: 'success' })
}

function onWarningDaysChange(e: { detail: { value: number | string } }) {
  const days = WARNING_DAYS_OPTIONS[Number(e.detail.value)] || 30
  boxStore.updateSettings({ warningDays: days })
  uni.showToast({ title: `已设为提前 ${days} 天预警`, icon: 'none' })
}

async function saveCloudSettings() {
  boxStore.updateSettings({
    userNickName: userNickName.value.trim() || '小雨',
    cloudEnvId: cloudEnvId.value.trim(),
    subscribeTemplateId: subscribeTemplateId.value.trim(),
  })
  await boxStore.init(true)
  showCloudModal.value = false
  uni.showToast({
    title: boxStore.cloudActive ? '已连接云开发' : '配置已保存',
    icon: 'success',
  })
}

function confirmResetDemo() {
  uni.showModal({
    title: '重置本地演示数据',
    content: '将恢复默认示例药箱、药品与服药提醒，确定吗？',
    success: async (res) => {
      if (res.confirm) {
        await boxStore.resetDemoData()
        if (boxStore.currentBoxId) {
          await Promise.all([
            medicineStore.fetchList(boxStore.currentBoxId),
            reminderStore.fetchList(boxStore.currentBoxId),
          ])
        }
        showCloudModal.value = false
        uni.showToast({ title: '已重置演示数据', icon: 'success' })
      }
    },
  })
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  background: #f4f7f6;
  padding-bottom: 60rpx;
}

.profile-hero {
  background: linear-gradient(180deg, #e7f7ef 0%, #eff9f3 65%, #f4f7f6 100%);
  padding: 20rpx 28rpx 20rpx;
}

.profile-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.profile-left {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.avatar-lg {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  border: 4rpx solid #ffffff;
  box-shadow: 0 6rpx 16rpx rgba(19, 166, 105, 0.14);
}

.profile-name {
  display: block;
  font-size: 34rpx;
  font-weight: 800;
  color: #1e293b;
}

.profile-sub {
  display: block;
  font-size: 23rpx;
  color: #64748b;
  margin-top: 4rpx;
}

.settings-btn {
  padding: 12rpx;
}

.current-box-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 24rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 10rpx 28rpx rgba(16, 42, 36, 0.05);
}

.box-left {
  display: flex;
  align-items: center;
  gap: 18rpx;
}

.box-green-badge {
  width: 76rpx;
  height: 76rpx;
  border-radius: 20rpx;
  background: linear-gradient(135deg, #1cc47c 0%, #109e62 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.box-name {
  display: block;
  font-size: 29rpx;
  font-weight: 700;
  color: #1e293b;
}

.box-meta {
  display: block;
  font-size: 22rpx;
  color: #64748b;
  margin-top: 4rpx;
}

.main-body {
  padding: 8rpx 28rpx 0;
}

.section-card,
.list-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 26rpx 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 8rpx 26rpx rgba(16, 42, 36, 0.045);
}

.list-card {
  padding: 6rpx 24rpx;
}

.sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}

.title-with-icon {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.sec-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #1e293b;
}

.sec-link {
  font-size: 23rpx;
  color: #13a669;
  font-weight: 600;
}

.sec-sub-count {
  font-size: 22rpx;
  color: #94a3b8;
}

.member-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14rpx 0;
}

.member-left {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.avatar-sm {
  width: 56rpx;
  height: 56rpx;
  border-radius: 50%;
}

.member-name {
  font-size: 27rpx;
  font-weight: 600;
  color: #1e293b;
}

.role-badge {
  font-size: 21rpx;
  font-weight: 600;
  padding: 4rpx 16rpx;
  border-radius: 999rpx;

  &--owner {
    background: #fff4e0;
    color: #d97706;
  }

  &--member {
    background: #f1f5f4;
    color: #64748b;
  }
}

.invite-row-btn {
  margin-top: 16rpx;
  height: 74rpx;
  border-radius: 16rpx;
  background: #f4fbf7;
  border: 2rpx dashed #a7e3c6;
  color: #13a669;
  font-size: 25rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
}

.loc-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
}

.loc-pill {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  padding: 12rpx 24rpx;
  border-radius: 14rpx;
  background: #f4f7f6;
  color: #334155;
  font-size: 24rpx;
  font-weight: 600;

  &--primary {
    background: #13a669;
    color: #ffffff;
  }
}

.loc-del {
  font-size: 28rpx;
  color: #94a3b8;
}

.inline-form {
  display: flex;
  gap: 12rpx;
  margin-top: 18rpx;
}

.inline-input {
  flex: 1;
  height: 74rpx;
  background: #f6f9f8;
  border: 2rpx solid #e2e8f0;
  border-radius: 14rpx;
  padding: 0 20rpx;
  font-size: 25rpx;
}

.inline-btn {
  height: 74rpx;
  line-height: 74rpx;
  padding: 0 28rpx;
  border-radius: 14rpx;
  background: #13a669;
  color: #ffffff;
  font-size: 25rpx;
  font-weight: 600;
  margin: 0;
}

.dual-actions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16rpx;
}

.action-tile {
  height: 82rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;

  &--mint {
    background: #ecfbf3;
    border: 2rpx solid #bdecd4;
  }

  &--gray {
    background: #f6f9f8;
    border: 2rpx solid #e5ece9;
  }
}

.tile-text {
  font-size: 25rpx;
  font-weight: 600;
  color: #334155;

  &--mint {
    color: #13a669;
  }
}

.list-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 0;
}

.row-divider {
  height: 2rpx;
  background: #f1f5f4;
}

.row-left,
.row-right {
  display: flex;
  align-items: center;
  gap: 14rpx;
}

.row-label {
  font-size: 27rpx;
  color: #1e293b;
  font-weight: 500;
}

.row-val {
  font-size: 25rpx;
  color: #64748b;
}

.status-dot {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;

  &--ok {
    background: #13a669;
  }

  &--demo {
    background: #3b82f6;
  }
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
  padding: 36rpx 30rpx;
}

.modal-title {
  display: block;
  font-size: 30rpx;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 22rpx;
}

.modal-field {
  margin-bottom: 18rpx;
}

.modal-label {
  display: block;
  font-size: 23rpx;
  color: #64748b;
  margin-bottom: 8rpx;
}

.modal-input {
  width: 100%;
  height: 78rpx;
  background: #f6f9f8;
  border: 2rpx solid #e2e8f0;
  border-radius: 16rpx;
  padding: 0 20rpx;
  font-size: 26rpx;
  color: #1e293b;
}

.modal-btns {
  display: flex;
  gap: 16rpx;
  margin-top: 26rpx;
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
