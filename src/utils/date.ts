const MS_PER_DAY = 24 * 60 * 60 * 1000

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

export function formatDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function getTodayStr(now: Date = new Date()): string {
  return formatDate(now)
}

export function parseLocalDate(dateStr?: string): Date | null {
  if (!dateStr) return null
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(dateStr.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }
  return date
}

export function diffDays(fromStr: string, toStr: string): number {
  const from = parseLocalDate(fromStr)
  const to = parseLocalDate(toStr)
  if (!from || !to) return 0
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.round((utcTo - utcFrom) / MS_PER_DAY)
}

export function addDays(dateStr: string, days: number): string {
  const base = parseLocalDate(dateStr)
  if (!base) return dateStr
  const result = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days)
  return formatDate(result)
}

export function addMonths(dateStr: string, months: number): string {
  const base = parseLocalDate(dateStr)
  if (!base) return dateStr
  const targetYear = base.getFullYear()
  const targetMonth = base.getMonth() + months
  const desiredDay = base.getDate()
  // Clamp to last day of target month (e.g. Jan 31 + 1 month -> Feb 28/29)
  const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate()
  const clamped = new Date(targetYear, targetMonth, Math.min(desiredDay, lastDay))
  return formatDate(clamped)
}

/**
 * 根据生产日期和保质期（月数）推算有效期至（默认按保质期截止前一日）
 */
export function calculateExpiryFromManufacture(
  manufactureDate: string,
  shelfLifeMonths: number,
): string {
  if (!parseLocalDate(manufactureDate) || shelfLifeMonths <= 0) return ''
  const added = addMonths(manufactureDate, shelfLifeMonths)
  return addDays(added, -1)
}

export function formatTimeNow(now: Date = new Date()): string {
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`
}

export function getDayOfWeek(dateStr: string): number {
  const date = parseLocalDate(dateStr)
  return date ? date.getDay() : new Date().getDay()
}
