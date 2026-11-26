import type {
  Medicine,
  MedicineBox,
  MedicationLog,
  Reminder,
} from '@/types/models'
import { addDays, getTodayStr } from '@/utils/date'
import { DEFAULT_LOCATIONS } from '@/utils/constants'

const DB_KEY = 'ohmymedi_local_db_v1'

export interface LocalDbSchema {
  boxes: MedicineBox[]
  medicines: Medicine[]
  reminders: Reminder[]
  logs: MedicationLog[]
  currentBoxId: string
}

let memoryFallback: LocalDbSchema | null = null

export function genId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function genInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

export function createSeedDb(today: string = getTodayStr()): LocalDbSchema {
  const boxHomeId = 'box_home_default'
  const boxTravelId = 'box_travel_demo'
  const nowIso = new Date().toISOString()

  const boxes: MedicineBox[] = [
    {
      _id: boxHomeId,
      name: '温馨家庭药箱',
      icon: '🩺',
      ownerOpenid: 'local_owner_001',
      inviteCode: 'MEDI88',
      locations: [...DEFAULT_LOCATIONS],
      members: [
        {
          openid: 'local_owner_001',
          nickName: '我',
          role: 'owner',
          joinedAt: nowIso,
        },
        {
          openid: 'local_member_mom',
          nickName: '妈妈',
          role: 'member',
          joinedAt: nowIso,
        },
        {
          openid: 'local_member_dad',
          nickName: '爸爸',
          role: 'member',
          joinedAt: nowIso,
        },
      ],
      createdAt: nowIso,
    },
    {
      _id: boxTravelId,
      name: '出差便携药包',
      icon: '🧳',
      ownerOpenid: 'local_owner_001',
      inviteCode: 'TRIP26',
      locations: ['洗漱收纳包', '随身双肩包'],
      members: [
        {
          openid: 'local_owner_001',
          nickName: '我',
          role: 'owner',
          joinedAt: nowIso,
        },
      ],
      createdAt: nowIso,
    },
  ]

  const medicines: Medicine[] = [
    {
      _id: 'med_ibuprofen',
      boxId: boxHomeId,
      name: '布洛芬缓释胶囊（芬必得）',
      genericName: '布洛芬缓释胶囊',
      barcode: '6901234567892',
      category: 'cold',
      location: '客厅药箱',
      quantity: 2,
      unit: '盒',
      minThreshold: 1,
      expiryDate: addDays(today, 210),
      dosageNote: '成人一次1粒，一日2次（早晚各一次），餐后服用',
      indications: ['退热', '头痛', '肌肉酸痛'],
      status: 'active',
      createdBy: 'local_owner_001',
      updatedAt: nowIso,
    },
    {
      _id: 'med_999cold',
      boxId: boxHomeId,
      name: '999 感冒灵颗粒',
      genericName: '感冒灵颗粒',
      barcode: '6902827110013',
      category: 'cold',
      location: '客厅药箱',
      quantity: 1,
      unit: '盒',
      minThreshold: 1,
      expiryDate: addDays(today, 14),
      dosageNote: '开水冲服，一次1袋，一日3次',
      indications: ['感冒', '发热', '鼻塞流涕', '咽痛'],
      status: 'active',
      createdBy: 'local_owner_001',
      updatedAt: nowIso,
    },
    {
      _id: 'med_montmorillonite',
      boxId: boxHomeId,
      name: '思密达 蒙脱石散',
      genericName: '蒙脱石散',
      barcode: '6921168590018',
      category: 'stomach',
      location: '客厅药箱',
      quantity: 6,
      unit: '袋',
      minThreshold: 3,
      expiryDate: addDays(today, 380),
      dosageNote: '倒入50ml温水混匀速服，一次1袋，一日3次',
      indications: ['急慢性腹泻', '肠胃保护'],
      status: 'active',
      createdBy: 'local_owner_001',
      updatedAt: nowIso,
    },
    {
      _id: 'med_eyedrops',
      boxId: boxHomeId,
      name: '玻璃酸钠滴眼液',
      genericName: '玻璃酸钠滴眼液',
      category: 'external',
      location: '冰箱冷藏',
      quantity: 1,
      unit: '瓶',
      minThreshold: 1,
      expiryDate: addDays(today, 180),
      openedDate: addDays(today, -22),
      openedValidDays: 28,
      dosageNote: '滴眼，一次1滴，一日5~6次；开封后28天内用完',
      indications: ['眼干', '视疲劳'],
      status: 'active',
      createdBy: 'local_owner_001',
      updatedAt: nowIso,
    },
    {
      _id: 'med_amlodipine',
      boxId: boxHomeId,
      name: '苯磺酸氨氯地平片（络活喜）',
      genericName: '苯磺酸氨氯地平片',
      category: 'chronic',
      location: '卧室抽屉',
      quantity: 18,
      unit: '片',
      minThreshold: 7,
      expiryDate: addDays(today, 320),
      dosageNote: '每日一次，每次5mg（1片），晨起固定时间服用',
      indications: ['高血压'],
      status: 'active',
      createdBy: 'local_owner_001',
      updatedAt: nowIso,
    },
    {
      _id: 'med_iodophor',
      boxId: boxHomeId,
      name: '碘伏消毒棉签',
      genericName: '聚维酮碘溶液',
      category: 'external',
      location: '客厅药箱',
      quantity: 1,
      unit: '盒',
      minThreshold: 1,
      expiryDate: addDays(today, -5),
      dosageNote: '外用消毒，折断彩环端待碘伏浸润棉头涂抹创面',
      indications: ['外伤消毒', '皮肤擦伤'],
      status: 'active',
      createdBy: 'local_owner_001',
      updatedAt: nowIso,
    },
    {
      _id: 'med_vitamind',
      boxId: boxHomeId,
      name: '维生素 D3 软胶囊',
      genericName: '维生素D3',
      category: 'vitamin',
      location: '卧室抽屉',
      quantity: 45,
      unit: '粒',
      minThreshold: 10,
      expiryDate: addDays(today, 450),
      dosageNote: '每日1粒，随早餐吞服',
      indications: ['补充维生素D', '骨骼健康'],
      status: 'active',
      createdBy: 'local_owner_001',
      updatedAt: nowIso,
    },
    {
      _id: 'med_travel_loratadine',
      boxId: boxTravelId,
      name: '氯雷他定片（开瑞坦）',
      genericName: '氯雷他定片',
      category: 'other',
      location: '随身双肩包',
      quantity: 6,
      unit: '片',
      minThreshold: 2,
      expiryDate: addDays(today, 260),
      dosageNote: '成人每日1次，每次1片（10mg）',
      indications: ['过敏性鼻炎', '荨麻疹'],
      status: 'active',
      createdBy: 'local_owner_001',
      updatedAt: nowIso,
    },
  ]

  const reminders: Reminder[] = [
    {
      _id: 'rem_bp_morning',
      boxId: boxHomeId,
      medicineId: 'med_amlodipine',
      medicineName: '苯磺酸氨氯地平片（络活喜）',
      memberName: '爸爸',
      times: ['08:00'],
      dosage: '1片（5mg）',
      frequency: 'daily',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startDate: addDays(today, -30),
      enabled: true,
      createdAt: nowIso,
    },
    {
      _id: 'rem_vitd',
      boxId: boxHomeId,
      medicineId: 'med_vitamind',
      medicineName: '维生素 D3 软胶囊',
      memberName: '我',
      times: ['08:30'],
      dosage: '1粒，随早餐',
      frequency: 'daily',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startDate: addDays(today, -15),
      enabled: true,
      createdAt: nowIso,
    },
    {
      _id: 'rem_cold_999',
      boxId: boxHomeId,
      medicineId: 'med_999cold',
      medicineName: '999 感冒灵颗粒',
      memberName: '妈妈',
      times: ['09:00', '13:30', '20:30'],
      dosage: '1袋，温水冲服',
      frequency: 'daily',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startDate: addDays(today, -2),
      endDate: addDays(today, 3),
      enabled: true,
      createdAt: nowIso,
    },
  ]

  const logs: MedicationLog[] = [
    {
      _id: 'log_seed_1',
      boxId: boxHomeId,
      reminderId: 'rem_bp_morning',
      medicineId: 'med_amlodipine',
      medicineName: '苯磺酸氨氯地平片（络活喜）',
      memberName: '爸爸',
      scheduledDate: today,
      scheduledTime: '08:00',
      status: 'taken',
      takenAt: `${today} 08:06`,
    },
  ]

  return {
    boxes,
    medicines,
    reminders,
    logs,
    currentBoxId: boxHomeId,
  }
}

export function loadLocalDb(): LocalDbSchema {
  try {
    const raw = uni.getStorageSync(DB_KEY)
    if (raw) {
      const parsed = typeof raw === 'string' ? (JSON.parse(raw) as LocalDbSchema) : (raw as LocalDbSchema)
      if (parsed && Array.isArray(parsed.boxes) && parsed.boxes.length > 0) {
        memoryFallback = parsed
        return parsed
      }
    }
  } catch {
    // non-uni runtime (e.g. vitest)
  }
  if (memoryFallback) return memoryFallback
  const seeded = createSeedDb()
  saveLocalDb(seeded)
  return seeded
}

export function saveLocalDb(db: LocalDbSchema): void {
  memoryFallback = db
  try {
    uni.setStorageSync(DB_KEY, JSON.stringify(db))
  } catch {
    // ignore outside uni runtime
  }
}

export function resetLocalDb(): LocalDbSchema {
  const seeded = createSeedDb()
  saveLocalDb(seeded)
  return seeded
}
