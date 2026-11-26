<template>
  <view class="page safe-bottom">
    <!-- 顶部两大淡色快捷入口：扫条形码/药监码（淡绿） + 拍照识别药盒（淡蓝） -->
    <view v-if="!editId" class="quick-grid">
      <view class="quick-card quick-card--scan" @tap="handleScanBarcode">
        <view class="quick-icon">
          <AppIcon name="scan" :size="44" color="#13A669" :stroke-width="2.1" />
        </view>
        <text class="quick-title">扫条形码/药监码</text>
        <text class="quick-sub">快速获取药品信息</text>
      </view>

      <view class="quick-card quick-card--ocr" @tap="handleOcrPhoto">
        <view class="quick-icon">
          <AppIcon name="camera" :size="44" color="#2563EB" :stroke-width="2.1" />
        </view>
        <text class="quick-title">拍照识别药盒</text>
        <text class="quick-sub">自动识别药品信息</text>
      </view>
    </view>

    <view v-if="recognizing" class="recognizing-bar">
      <text>正在智能识别药盒信息，请稍候...</text>
    </view>

    <!-- 紧凑行式表单卡片（对应设计图第 5 屏） -->
    <view class="form-card">
      <view class="form-row">
        <view class="row-label">
          <text class="req">*</text>
          <text>药名</text>
        </view>
        <input
          v-model="form.name"
          class="row-input"
          placeholder="请输入药品名称"
          placeholder-style="color: #94A3B8"
        />
      </view>

      <view class="form-row">
        <view class="row-label">
          <text>通用名</text>
        </view>
        <input
          v-model="form.genericName"
          class="row-input"
          placeholder="请输入通用名（如：布洛芬）"
          placeholder-style="color: #94A3B8"
        />
      </view>

      <picker :range="categoryLabels" :value="categoryIndex" @change="onCategoryChange">
        <view class="form-row">
          <view class="row-label">
            <text class="req">*</text>
            <text>分类</text>
          </view>
          <view class="row-picker">
            <text class="picker-val">{{ categoryLabels[categoryIndex] }}</text>
            <AppIcon name="chevron-right" :size="26" color="#94A3B8" />
          </view>
        </view>
      </picker>

      <picker
        :range="boxStore.currentLocations"
        :value="locationIndex"
        @change="onLocationChange"
      >
        <view class="form-row">
          <view class="row-label">
            <text class="req">*</text>
            <text>存放位置</text>
          </view>
          <view class="row-picker">
            <text class="picker-val">{{ form.location || '请选择存放位置' }}</text>
            <AppIcon name="chevron-right" :size="26" color="#94A3B8" />
          </view>
        </view>
      </picker>

      <view class="form-row">
        <view class="row-label">
          <text class="req">*</text>
          <text>数量</text>
        </view>
        <view class="stepper-inline">
          <view class="step-box" @tap="stepQuantity(-1)">
            <AppIcon name="minus" :size="24" color="#475569" />
          </view>
          <input
            v-model="quantityInput"
            class="step-input"
            type="digit"
          />
          <view class="step-box step-box--plus" @tap="stepQuantity(1)">
            <AppIcon name="plus" :size="24" color="#13A669" />
          </view>
        </view>
      </view>

      <picker :range="MEDICINE_UNITS" :value="unitIndex" @change="onUnitChange">
        <view class="form-row">
          <view class="row-label">
            <text class="req">*</text>
            <text>单位</text>
          </view>
          <view class="row-picker">
            <text class="picker-val">{{ form.unit }}</text>
            <AppIcon name="chevron-right" :size="26" color="#94A3B8" />
          </view>
        </view>
      </picker>

      <!-- 效期行（支持直接选日期或切换生产日期+保质期推算） -->
      <view class="form-row form-row--col">
        <view class="row-top-between">
          <view class="row-label">
            <text class="req">*</text>
            <text>效期</text>
          </view>
          <view class="row-right-group">
            <text class="mode-switch" @tap="useMfgCalc = !useMfgCalc">
              {{ useMfgCalc ? '直接选到期日' : '按生产日期推算' }}
            </text>
            <picker
              v-if="!useMfgCalc"
              mode="date"
              :value="form.expiryDate"
              @change="onExpiryChange"
            >
              <view class="date-trigger">
                <text :class="form.expiryDate ? 'picker-val' : 'picker-placeholder'">
                  {{ form.expiryDate || '请选择有效期' }}
                </text>
                <AppIcon name="calendar" :size="28" color="#64748B" />
              </view>
            </picker>
          </view>
        </view>

        <view v-if="useMfgCalc" class="mfg-panel">
          <view class="mfg-grid">
            <picker mode="date" :value="mfgDate" @change="onMfgDateChange">
              <view class="mfg-input">生产：{{ mfgDate }}</view>
            </picker>
            <input
              v-model="shelfLifeMonths"
              class="mfg-input"
              type="number"
              placeholder="保质期(月)"
              @input="recalcExpiry"
            />
          </view>
          <text v-if="form.expiryDate" class="mfg-result">
            自动推算有效期至：{{ form.expiryDate }}
          </text>
        </view>
      </view>

      <view class="form-row">
        <view class="row-label">
          <text>开封后有效</text>
        </view>
        <view class="opened-inline">
          <input
            v-model="openedDaysInput"
            class="row-input"
            type="number"
            placeholder="例如：开封后 30 天（选填）"
            placeholder-style="color: #94A3B8"
          />
          <text v-if="openedDaysInput" class="opened-unit">天</text>
        </view>
      </view>

      <view class="form-row">
        <view class="row-label">
          <text>补货预警</text>
        </view>
        <input
          v-model="thresholdInput"
          class="row-input"
          type="number"
          placeholder="低于该库存时预警，默认 1"
          placeholder-style="color: #94A3B8"
        />
      </view>

      <view class="form-row">
        <view class="row-label">
          <text>适应症</text>
        </view>
        <input
          v-model="indicationsText"
          class="row-input"
          placeholder="多个用逗号分隔，如：退热, 头痛"
          placeholder-style="color: #94A3B8"
        />
      </view>

      <view class="form-row form-row--last form-row--col">
        <text class="block-label">用法用量备注</text>
        <textarea
          v-model="form.dosageNote"
          class="note-area"
          placeholder="例如：一次1片，一日3次，饭后服用"
          placeholder-style="color: #94A3B8"
        />
      </view>
    </view>

    <!-- 药品照片上传卡 -->
    <view class="photo-card">
      <text class="block-label">药品照片（可选）</text>
      <view class="photo-grid">
        <view v-if="form.imageUrl" class="photo-item">
          <image
            :src="form.imageUrl"
            class="photo-img"
            mode="aspectFill"
            @tap="previewPhoto"
          />
          <view class="photo-remove" @tap="form.imageUrl = ''">
            <AppIcon name="x" :size="20" color="#FFFFFF" :stroke-width="2.6" />
          </view>
        </view>

        <view class="photo-add" @tap="choosePhoto">
          <AppIcon name="plus" :size="36" color="#94A3B8" />
          <text class="photo-add-text">添加照片</text>
        </view>
      </view>
    </view>

    <!-- 底部绿色主按钮 -->
    <view class="submit-wrap">
      <button class="btn-primary" :disabled="saving" @tap="handleSubmit">
        {{ saving ? '保存中...' : editId ? '保存修改' : '保存药品' }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import type { MedicineCategory, MedicineDraft, RecognitionResult } from '@/types/models'
import { MEDICINE_CATEGORIES, MEDICINE_UNITS } from '@/utils/constants'
import { addMonths, calculateExpiryFromManufacture, getTodayStr } from '@/utils/date'
import { recognitionService } from '@/services/recognition'
import { uploadImageToCloud } from '@/services/cloud'
import { useBoxStore } from '@/stores/boxStore'
import { useMedicineStore } from '@/stores/medicineStore'
import AppIcon from '@/components/AppIcon.vue'

const boxStore = useBoxStore()
const medicineStore = useMedicineStore()

const editId = ref('')
const saving = ref(false)
const recognizing = ref(false)
const useMfgCalc = ref(false)
const mfgDate = ref(getTodayStr())
const shelfLifeMonths = ref('24')

const form = reactive<MedicineDraft>({
  name: '',
  genericName: '',
  barcode: '',
  category: 'cold' as MedicineCategory,
  location: '客厅药箱',
  quantity: 1,
  unit: '盒',
  minThreshold: 1,
  expiryDate: addMonths(getTodayStr(), 18),
  openedDate: '',
  openedValidDays: undefined,
  dosageNote: '',
  indications: [],
  imageUrl: '',
})

const quantityInput = ref('1')
const thresholdInput = ref('1')
const openedDaysInput = ref('')
const indicationsText = ref('')

const categoryLabels = MEDICINE_CATEGORIES.map((c) => c.label)
const categoryIndex = computed(() =>
  Math.max(0, MEDICINE_CATEGORIES.findIndex((c) => c.id === form.category)),
)
const locationIndex = computed(() =>
  Math.max(0, boxStore.currentLocations.indexOf(form.location)),
)
const unitIndex = computed(() => Math.max(0, MEDICINE_UNITS.indexOf(form.unit)))

onLoad(async (query) => {
  await boxStore.init()
  if (boxStore.currentLocations.length > 0) {
    form.location = boxStore.currentLocations[0]
  }

  if (query?.id) {
    editId.value = String(query.id)
    uni.setNavigationBarTitle({ title: '编辑药品' })
    if (boxStore.currentBoxId && medicineStore.items.length === 0) {
      await medicineStore.fetchList(boxStore.currentBoxId)
    }
    const existing = medicineStore.findById(editId.value)
    if (existing) {
      form.name = existing.name
      form.genericName = existing.genericName || ''
      form.barcode = existing.barcode || ''
      form.category = existing.category
      form.location = existing.location
      form.quantity = existing.quantity
      form.unit = existing.unit
      form.minThreshold = existing.minThreshold
      form.expiryDate = existing.expiryDate
      form.openedDate = existing.openedDate || ''
      form.openedValidDays = existing.openedValidDays
      form.dosageNote = existing.dosageNote || ''
      form.indications = [...(existing.indications || [])]
      form.imageUrl = existing.imageUrl || ''

      quantityInput.value = String(existing.quantity)
      thresholdInput.value = String(existing.minThreshold)
      indicationsText.value = form.indications.join(', ')
      if (existing.openedValidDays) {
        openedDaysInput.value = String(existing.openedValidDays)
      }
    }
  } else if (query?.autoScan === '1') {
    setTimeout(() => {
      handleScanBarcode()
    }, 250)
  }
})

function applyRecognition(res: RecognitionResult) {
  if (res.name) form.name = res.name
  if (res.genericName) form.genericName = res.genericName
  if (res.barcode) form.barcode = res.barcode
  if (res.category) form.category = res.category
  if (res.unit && MEDICINE_UNITS.includes(res.unit)) form.unit = res.unit
  if (res.expiryDate) {
    form.expiryDate = res.expiryDate
    useMfgCalc.value = false
  }
  if (res.dosageNote) form.dosageNote = res.dosageNote
  if (res.indications && res.indications.length > 0) {
    indicationsText.value = res.indications.join(', ')
  }
}

async function handleScanBarcode() {
  // #ifdef H5
  recognizing.value = true
  try {
    const demoCodes = ['6901234567892', '6902827110013', '6920312600014', '6907376100127']
    const picked = demoCodes[Math.floor(Math.random() * demoCodes.length)]
    const res = await recognitionService.lookupBarcode(picked)
    applyRecognition(res)
    uni.showToast({ title: `已识别：${res.name || picked}`, icon: 'none' })
  } finally {
    recognizing.value = false
  }
  // #endif

  // #ifndef H5
  uni.scanCode({
    scanType: ['barCode', 'qrCode'],
    success: async (scanRes) => {
      recognizing.value = true
      try {
        const res = await recognitionService.lookupBarcode(scanRes.result)
        applyRecognition(res)
        uni.showToast({
          title: res.name ? '已自动回填药品信息' : '已读取条码，请补全药名',
          icon: 'none',
        })
      } finally {
        recognizing.value = false
      }
    },
    fail: () => {
      uni.showToast({ title: '已取消扫码', icon: 'none' })
    },
  })
  // #endif
}

function handleOcrPhoto() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['camera', 'album'],
    success: async (chooseRes) => {
      const path = chooseRes.tempFilePaths[0]
      if (!path) return
      recognizing.value = true
      try {
        form.imageUrl = path
        const res = await recognitionService.recognizeBoxImage(path)
        applyRecognition(res)
        uni.showToast({ title: 'OCR 识别完成，请核对', icon: 'success' })
      } catch (err) {
        uni.showToast({ title: (err as Error).message || '识别失败', icon: 'none' })
      } finally {
        recognizing.value = false
      }
    },
  })
}

function choosePhoto() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    success: async (res) => {
      const path = res.tempFilePaths[0]
      if (path) {
        form.imageUrl = await uploadImageToCloud(path)
      }
    },
  })
}

function previewPhoto() {
  if (!form.imageUrl) return
  uni.previewImage({ urls: [form.imageUrl] })
}

function stepQuantity(delta: number) {
  const cur = Number(quantityInput.value) || 0
  quantityInput.value = String(Math.max(0, cur + delta))
}

function onCategoryChange(e: { detail: { value: number | string } }) {
  const picked = MEDICINE_CATEGORIES[Number(e.detail.value)]
  if (picked) form.category = picked.id
}

function onLocationChange(e: { detail: { value: number | string } }) {
  const loc = boxStore.currentLocations[Number(e.detail.value)]
  if (loc) form.location = loc
}

function onUnitChange(e: { detail: { value: number | string } }) {
  form.unit = MEDICINE_UNITS[Number(e.detail.value)] || '盒'
}

function onExpiryChange(e: { detail: { value: string } }) {
  form.expiryDate = e.detail.value
}

function onMfgDateChange(e: { detail: { value: string } }) {
  mfgDate.value = e.detail.value
  recalcExpiry()
}

function recalcExpiry() {
  const months = Number(shelfLifeMonths.value)
  if (mfgDate.value && months > 0) {
    form.expiryDate = calculateExpiryFromManufacture(mfgDate.value, months)
  }
}

async function handleSubmit() {
  if (!form.name.trim()) {
    uni.showToast({ title: '请填写药品名称', icon: 'none' })
    return
  }
  if (!form.expiryDate) {
    uni.showToast({ title: '请选择有效期', icon: 'none' })
    return
  }

  const qty = Number(quantityInput.value)
  const threshold = Number(thresholdInput.value)
  const openedDays = Number(openedDaysInput.value)

  const payload: MedicineDraft = {
    name: form.name.trim(),
    genericName: form.genericName?.trim() || undefined,
    barcode: form.barcode?.trim() || undefined,
    category: form.category,
    location: form.location || boxStore.currentLocations[0] || '客厅药箱',
    quantity: Number.isFinite(qty) && qty >= 0 ? qty : 1,
    unit: form.unit || '盒',
    minThreshold: Number.isFinite(threshold) && threshold >= 0 ? threshold : 1,
    expiryDate: form.expiryDate,
    openedDate: openedDays > 0 ? form.openedDate || getTodayStr() : undefined,
    openedValidDays: openedDays > 0 ? openedDays : undefined,
    dosageNote: form.dosageNote?.trim() || undefined,
    indications: indicationsText.value
      .split(/[,，、\s]+/)
      .map((s) => s.trim())
      .filter(Boolean),
    imageUrl: form.imageUrl || undefined,
  }

  saving.value = true
  try {
    if (editId.value) {
      await medicineStore.updateMedicine(editId.value, payload)
      uni.showToast({ title: '修改已保存', icon: 'success' })
    } else {
      await medicineStore.createMedicine(payload)
      uni.showToast({ title: '已存入家庭药箱', icon: 'success' })
    }
    setTimeout(() => {
      uni.navigateBack()
    }, 350)
  } finally {
    saving.value = false
  }
}
</script>

<style lang="scss" scoped>
.page {
  min-height: 100vh;
  background: #f4f7f6;
  padding: 20rpx 28rpx 80rpx;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 18rpx;
  margin-bottom: 22rpx;
}

.quick-card {
  border-radius: 22rpx;
  padding: 28rpx 16rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;

  &--scan {
    background: linear-gradient(180deg, #e7f8ef 0%, #dbf4e7 100%);
    border: 2rpx solid #c4ecd8;
  }

  &--ocr {
    background: linear-gradient(180deg, #eaf3ff 0%, #ddebfd 100%);
    border: 2rpx solid #c5ddfb;
  }
}

.quick-icon {
  margin-bottom: 10rpx;
}

.quick-title {
  font-size: 27rpx;
  font-weight: 700;
  color: #1e293b;
}

.quick-sub {
  font-size: 21rpx;
  color: #64748b;
  margin-top: 4rpx;
}

.recognizing-bar {
  background: #ecfbf3;
  color: #13a669;
  border: 2rpx solid #bdecd4;
  border-radius: 16rpx;
  padding: 16rpx;
  text-align: center;
  font-size: 24rpx;
  font-weight: 600;
  margin-bottom: 20rpx;
}

.form-card,
.photo-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 8rpx 26rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 8rpx 26rpx rgba(16, 42, 36, 0.045);
}

.photo-card {
  padding: 24rpx 26rpx;
}

.form-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  min-height: 92rpx;
  padding: 14rpx 0;
  border-bottom: 2rpx solid #f1f5f4;

  &--col {
    flex-direction: column;
    align-items: stretch;
  }

  &--last {
    border-bottom: none;
  }
}

.row-top-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.row-label {
  width: 170rpx;
  flex-shrink: 0;
  font-size: 26rpx;
  font-weight: 600;
  color: #1e293b;
  display: flex;
  align-items: center;
  gap: 4rpx;
}

.req {
  color: #ef4444;
}

.row-input {
  flex: 1;
  font-size: 26rpx;
  color: #1e293b;
  text-align: left;
}

.row-picker {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.picker-val {
  font-size: 26rpx;
  color: #1e293b;
}

.picker-placeholder {
  font-size: 26rpx;
  color: #94a3b8;
}

.stepper-inline {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.step-box {
  width: 52rpx;
  height: 52rpx;
  border-radius: 12rpx;
  background: #f4f7f6;
  display: flex;
  align-items: center;
  justify-content: center;

  &--plus {
    background: #e8f8f0;
  }
}

.step-input {
  width: 84rpx;
  text-align: center;
  font-size: 28rpx;
  font-weight: 700;
  color: #1e293b;
}

.row-right-group {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.mode-switch {
  font-size: 22rpx;
  color: #13a669;
  font-weight: 600;
}

.date-trigger {
  display: inline-flex;
  align-items: center;
  gap: 10rpx;
}

.mfg-panel {
  margin-top: 12rpx;
  background: #f6f9f8;
  border-radius: 16rpx;
  padding: 16rpx;
}

.mfg-grid {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 12rpx;
}

.mfg-input {
  height: 68rpx;
  line-height: 68rpx;
  background: #ffffff;
  border: 2rpx solid #e2e8f0;
  border-radius: 12rpx;
  padding: 0 18rpx;
  font-size: 24rpx;
  color: #1e293b;
}

.mfg-result {
  display: block;
  margin-top: 10rpx;
  font-size: 22rpx;
  color: #13a669;
  font-weight: 600;
}

.opened-inline {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.opened-unit {
  font-size: 24rpx;
  color: #64748b;
}

.block-label {
  display: block;
  font-size: 26rpx;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 14rpx;
}

.note-area {
  width: 100%;
  min-height: 136rpx;
  background: #f6f9f8;
  border-radius: 16rpx;
  padding: 18rpx;
  font-size: 25rpx;
  color: #1e293b;
}

.photo-grid {
  display: flex;
  align-items: center;
  gap: 18rpx;
}

.photo-item {
  position: relative;
  width: 144rpx;
  height: 144rpx;
  border-radius: 16rpx;
  overflow: hidden;
  border: 2rpx solid #e5ece9;
}

.photo-img {
  width: 100%;
  height: 100%;
}

.photo-remove {
  position: absolute;
  top: 6rpx;
  right: 6rpx;
  width: 34rpx;
  height: 34rpx;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.65);
  display: flex;
  align-items: center;
  justify-content: center;
}

.photo-add {
  width: 144rpx;
  height: 144rpx;
  border-radius: 16rpx;
  border: 2rpx dashed #cbd5e1;
  background: #f8faf9;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
}

.photo-add-text {
  font-size: 21rpx;
  color: #94a3b8;
}

.submit-wrap {
  margin-top: 28rpx;
}
</style>
