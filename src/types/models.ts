export type MedicineCategory =
  | 'cold'
  | 'stomach'
  | 'external'
  | 'chronic'
  | 'children'
  | 'vitamin'
  | 'other'

export type MedicineStatus = 'active' | 'discarded' | 'used_up'

export type ExpiryLevel = 'expired' | 'expiring' | 'normal'

export type MemberRole = 'owner' | 'member'

export interface BoxMember {
  openid: string
  nickName: string
  role: MemberRole
  joinedAt: string
}

export interface MedicineBox {
  _id: string
  name: string
  icon: string
  ownerOpenid: string
  inviteCode: string
  locations: string[]
  members: BoxMember[]
  createdAt: string
}

export interface Medicine {
  _id: string
  boxId: string
  name: string
  genericName?: string
  barcode?: string
  category: MedicineCategory
  location: string
  quantity: number
  unit: string
  minThreshold: number
  expiryDate: string
  openedDate?: string
  openedValidDays?: number
  dosageNote?: string
  indications: string[]
  imageUrl?: string
  status: MedicineStatus
  createdBy: string
  updatedAt: string
}

export type MedicineDraft = Omit<Medicine, '_id' | 'boxId' | 'status' | 'createdBy' | 'updatedAt'> & {
  status?: MedicineStatus
}

export type ReminderFrequency = 'daily' | 'weekly'

export interface Reminder {
  _id: string
  boxId: string
  medicineId?: string
  medicineName: string
  memberName: string
  times: string[]
  dosage: string
  frequency: ReminderFrequency
  daysOfWeek: number[] // 0 = Sun, 1 = Mon, ..., 6 = Sat
  startDate: string
  endDate?: string
  enabled: boolean
  subscribeTemplateId?: string
  createdAt: string
}

export type ReminderDraft = Omit<Reminder, '_id' | 'boxId' | 'createdAt'>

export type MedicationLogStatus = 'taken' | 'skipped' | 'pending'

export interface MedicationLog {
  _id: string
  boxId: string
  reminderId: string
  medicineId?: string
  medicineName: string
  memberName: string
  scheduledDate: string // YYYY-MM-DD
  scheduledTime: string // HH:mm
  status: MedicationLogStatus
  takenAt?: string
  note?: string
}

export interface DailyScheduleItem {
  key: string
  reminderId: string
  medicineId?: string
  medicineName: string
  memberName: string
  scheduledDate: string
  scheduledTime: string
  dosage: string
  status: MedicationLogStatus
  takenAt?: string
  logId?: string
}

export interface ExpiryEvaluation {
  effectiveDate: string
  isOpenedLimit: boolean
  daysLeft: number
  level: ExpiryLevel
  label: string
}

export interface RecognitionResult {
  name?: string
  genericName?: string
  barcode?: string
  category?: MedicineCategory
  expiryDate?: string
  dosageNote?: string
  indications?: string[]
  unit?: string
  approvalNo?: string
  rawText?: string
  source: 'barcode' | 'ocr'
}

export interface AppSettings {
  warningDays: number
  cloudEnvId: string
  subscribeTemplateId: string
  userNickName: string
  currentOpenid: string
}
