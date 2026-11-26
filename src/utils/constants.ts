import type { MedicineCategory } from '@/types/models'

export interface CategoryOption {
  id: MedicineCategory
  label: string
  icon: string
  color: string
  bg: string
}

export const MEDICINE_CATEGORIES: CategoryOption[] = [
  { id: 'cold', label: '感冒发热', icon: '🌡️', color: '#0D9488', bg: '#F0FDFA' },
  { id: 'stomach', label: '肠胃消化', icon: '🍵', color: '#D97706', bg: '#FFFBEB' },
  { id: 'external', label: '外用创伤', icon: '🩹', color: '#2563EB', bg: '#EFF6FF' },
  { id: 'chronic', label: '慢病常备', icon: '❤️', color: '#DC2626', bg: '#FEF2F2' },
  { id: 'children', label: '儿童用药', icon: '🧸', color: '#7C3AED', bg: '#F5F3FF' },
  { id: 'vitamin', label: '维生素保健', icon: '🍋', color: '#059669', bg: '#ECFDF5' },
  { id: 'other', label: '其他常备', icon: '💊', color: '#475569', bg: '#F1F5F9' },
]

export const CATEGORY_MAP: Record<MedicineCategory, CategoryOption> = MEDICINE_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item
    return acc
  },
  {} as Record<MedicineCategory, CategoryOption>,
)

export const MEDICINE_UNITS = ['盒', '瓶', '板', '粒', '片', '袋', '支', 'ml']

export const DEFAULT_LOCATIONS = ['客厅药箱', '卧室抽屉', '冰箱冷藏', '随身包']

export const WARNING_DAYS_OPTIONS = [15, 30, 60, 90]

export const BOX_ICONS = ['🩺', '🏠', '🧳', '👶', '👵', '🌿']

export const WEEKDAY_LABELS = [
  { value: 1, short: '一', full: '周一' },
  { value: 2, short: '二', full: '周二' },
  { value: 3, short: '三', full: '周三' },
  { value: 4, short: '四', full: '周四' },
  { value: 5, short: '五', full: '周五' },
  { value: 6, short: '六', full: '周六' },
  { value: 0, short: '日', full: '周日' },
]

export const EXPIRED_DISPOSAL_TIPS = [
  '拆除外包装并撕毁个人隐私标签，防止过期药品被二次流入市场。',
  '普通片剂/胶囊可先从铝塑板挤出，与湿纸巾或咖啡渣混合装入密封袋，投入“有害垃圾”桶。',
  '滴眼液、糖浆等液体制剂切勿直接大量倒入下水道，建议先用纸巾吸附后再作为有害垃圾处理。',
  '抗肿瘤药、精神类或含汞体温计等特殊物品，请优先交回社区医院或药店的“过期药品回收箱”。',
]
