import type { ExpiryEvaluation, ExpiryLevel, Medicine } from '@/types/models'
import { addDays, diffDays, getTodayStr, parseLocalDate } from './date'

export function getEffectiveExpiryDate(
  medicine: Pick<Medicine, 'expiryDate' | 'openedDate' | 'openedValidDays'>,
): { effectiveDate: string; isOpenedLimit: boolean } {
  const baseExpiry = medicine.expiryDate
  if (
    medicine.openedDate &&
    medicine.openedValidDays &&
    medicine.openedValidDays > 0 &&
    parseLocalDate(medicine.openedDate)
  ) {
    const openedExpiry = addDays(medicine.openedDate, medicine.openedValidDays)
    if (!parseLocalDate(baseExpiry) || diffDays(openedExpiry, baseExpiry) > 0) {
      return {
        effectiveDate: openedExpiry,
        isOpenedLimit: true,
      }
    }
  }
  return {
    effectiveDate: baseExpiry,
    isOpenedLimit: false,
  }
}

export function evaluateExpiry(
  medicine: Pick<Medicine, 'expiryDate' | 'openedDate' | 'openedValidDays'>,
  warningDays = 30,
  todayStr: string = getTodayStr(),
): ExpiryEvaluation {
  const { effectiveDate, isOpenedLimit } = getEffectiveExpiryDate(medicine)
  const daysLeft = diffDays(todayStr, effectiveDate)

  let level: ExpiryLevel = 'normal'
  let label = ''

  if (daysLeft < 0) {
    level = 'expired'
    label = `已过期 ${Math.abs(daysLeft)} 天`
  } else if (daysLeft === 0) {
    level = 'expiring'
    label = isOpenedLimit ? '开封效期今日到期' : '今日到期'
  } else if (daysLeft <= warningDays) {
    level = 'expiring'
    label = isOpenedLimit ? `开封剩 ${daysLeft} 天` : `剩 ${daysLeft} 天`
  } else {
    level = 'normal'
    if (daysLeft >= 365) {
      const years = Math.floor(daysLeft / 365)
      const remainMonths = Math.floor((daysLeft % 365) / 30)
      label = remainMonths > 0 ? `剩 ${years}年${remainMonths}月` : `剩 ${years}年以上`
    } else if (daysLeft >= 60) {
      const months = Math.floor(daysLeft / 30)
      label = `剩约 ${months} 个月`
    } else {
      label = `剩 ${daysLeft} 天`
    }
  }

  return {
    effectiveDate,
    isOpenedLimit,
    daysLeft,
    level,
    label,
  }
}

export function isLowStock(medicine: Pick<Medicine, 'quantity' | 'minThreshold'>): boolean {
  return medicine.quantity <= medicine.minThreshold
}

export function sortMedicinesByExpiry(
  medicines: Medicine[],
  todayStr: string = getTodayStr(),
): Medicine[] {
  return [...medicines].sort((a, b) => {
    const aEval = evaluateExpiry(a, 30, todayStr)
    const bEval = evaluateExpiry(b, 30, todayStr)
    return aEval.daysLeft - bEval.daysLeft
  })
}

export function getExpiryProgress(
  medicine: Pick<Medicine, 'expiryDate' | 'openedDate' | 'openedValidDays'>,
  todayStr: string = getTodayStr(),
): number {
  const { daysLeft } = evaluateExpiry(medicine, 30, todayStr)
  if (daysLeft <= 0) return 0
  // 以 365 天作为满进度条基准，便于直观展示剩余健康度
  return Math.max(4, Math.min(100, Math.round((daysLeft / 365) * 100)))
}
