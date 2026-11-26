import { describe, expect, it } from 'vitest'
import {
  addDays,
  addMonths,
  calculateExpiryFromManufacture,
  diffDays,
} from '@/utils/date'
import { evaluateExpiry, isLowStock, sortMedicinesByExpiry } from '@/utils/expiry'
import { isValidBarcode, parseOcrText } from '@/utils/recognition'
import { buildDailySchedule, countScheduleStats } from '@/utils/reminder'
import type { Medicine, MedicationLog, Reminder } from '@/types/models'

describe('date utilities', () => {
  it('computes day differences and date arithmetic accurately', () => {
    expect(diffDays('2026-11-01', '2026-11-11')).toBe(10)
    expect(diffDays('2026-11-11', '2026-11-01')).toBe(-10)
    expect(addDays('2026-11-26', 10)).toBe('2026-12-06')
    expect(addMonths('2025-01-31', 1)).toBe('2025-02-28')
  })

  it('calculates expiry date from manufacture date and shelf life months', () => {
    expect(calculateExpiryFromManufacture('2025-11-01', 24)).toBe('2027-10-31')
    expect(calculateExpiryFromManufacture('2026-01-15', 12)).toBe('2027-01-14')
  })
})

describe('expiry evaluation', () => {
  const today = '2026-11-26'

  it('classifies normal, expiring, and expired medicines', () => {
    const expired = evaluateExpiry({ expiryDate: '2026-11-20' }, 30, today)
    expect(expired.level).toBe('expired')
    expect(expired.daysLeft).toBe(-6)
    expect(expired.label).toBe('已过期 6 天')

    const expiring = evaluateExpiry({ expiryDate: '2026-12-10' }, 30, today)
    expect(expiring.level).toBe('expiring')
    expect(expiring.daysLeft).toBe(14)
    expect(expiring.label).toBe('剩 14 天')

    const normal = evaluateExpiry({ expiryDate: '2027-06-01' }, 30, today)
    expect(normal.level).toBe('normal')
    expect(normal.daysLeft).toBeGreaterThan(30)
  })

  it('prefers earlier opened expiry date when openedValidDays is configured', () => {
    const eyedrop = evaluateExpiry(
      {
        expiryDate: '2027-08-01',
        openedDate: '2026-11-01',
        openedValidDays: 28,
      },
      30,
      today,
    )
    expect(eyedrop.isOpenedLimit).toBe(true)
    expect(eyedrop.effectiveDate).toBe('2026-11-29')
    expect(eyedrop.daysLeft).toBe(3)
    expect(eyedrop.level).toBe('expiring')
    expect(eyedrop.label).toBe('开封剩 3 天')
  })

  it('sorts medicines by earliest effective expiry first and detects low stock', () => {
    const base = {
      boxId: 'b1',
      category: 'cold' as const,
      location: '客厅药箱',
      unit: '盒',
      indications: [],
      status: 'active' as const,
      createdBy: 'u1',
      updatedAt: '',
    }
    const list: Medicine[] = [
      { ...base, _id: '1', name: 'A', quantity: 3, minThreshold: 1, expiryDate: '2027-05-01' },
      { ...base, _id: '2', name: 'B', quantity: 1, minThreshold: 1, expiryDate: '2026-11-20' },
      {
        ...base,
        _id: '3',
        name: 'C',
        quantity: 2,
        minThreshold: 1,
        expiryDate: '2027-10-01',
        openedDate: '2026-11-10',
        openedValidDays: 20,
      },
    ]

    const sorted = sortMedicinesByExpiry(list, today)
    expect(sorted.map((m) => m._id)).toEqual(['2', '3', '1'])
    expect(isLowStock(list[0])).toBe(false)
    expect(isLowStock(list[1])).toBe(true)
  })
})

describe('OCR and barcode recognition utilities', () => {
  it('validates EAN-13 and 20-digit drug traceability codes', () => {
    expect(isValidBarcode('6901234567892')).toBe(true)
    expect(isValidBarcode('6901234567899')).toBe(false)
    expect(isValidBarcode('81234567890123456789')).toBe(true)
    expect(isValidBarcode('abc123')).toBe(false)
  })

  it('parses medicine name, approval no, expiry date, and category from OCR text', () => {
    const sample1 = `OTC 甲类
对乙酰氨基酚片（泰诺林）
国药准字H20003152
用法用量：口服，成人一次1片，每8小时一次
适应症：用于感冒引起的发热、头痛
有效期至：2027.10.31`

    const res1 = parseOcrText(sample1)
    expect(res1.name).toBe('对乙酰氨基酚片（泰诺林）')
    expect(res1.approvalNo).toBe('国药准字H20003152')
    expect(res1.expiryDate).toBe('2027-10-31')
    expect(res1.category).toBe('cold')
    expect(res1.indications).toContain('发热')

    const sample2 = `双歧杆菌三联活菌散
国药准字S10970105
生产日期：2025-11-01
有效期：24个月
用于腹泻和消化不良`

    const res2 = parseOcrText(sample2)
    expect(res2.name).toBe('双歧杆菌三联活菌散')
    expect(res2.expiryDate).toBe('2027-10-31')
    expect(res2.category).toBe('stomach')
  })
})

describe('daily medication schedule builder', () => {
  it('instantiates active reminders and merges existing logs', () => {
    // 2026-11-26 is Thursday (day 4)
    const dateStr = '2026-11-26'
    const reminders: Reminder[] = [
      {
        _id: 'r1',
        boxId: 'b1',
        medicineId: 'm1',
        medicineName: '降压药',
        memberName: '爸爸',
        times: ['08:00', '20:00'],
        dosage: '1片',
        frequency: 'daily',
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        startDate: '2026-11-01',
        enabled: true,
        createdAt: '',
      },
      {
        _id: 'r2',
        boxId: 'b1',
        medicineName: '维生素D',
        memberName: '我',
        times: ['09:00'],
        dosage: '1粒',
        frequency: 'weekly',
        daysOfWeek: [1, 3, 5], // Mon/Wed/Fri - not Thursday
        startDate: '2026-11-01',
        enabled: true,
        createdAt: '',
      },
      {
        _id: 'r3',
        boxId: 'b1',
        medicineName: '停用计划',
        memberName: '妈妈',
        times: ['12:00'],
        dosage: '1袋',
        frequency: 'daily',
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        startDate: '2026-11-01',
        enabled: false,
        createdAt: '',
      },
    ]

    const logs: MedicationLog[] = [
      {
        _id: 'l1',
        boxId: 'b1',
        reminderId: 'r1',
        medicineId: 'm1',
        medicineName: '降压药',
        memberName: '爸爸',
        scheduledDate: dateStr,
        scheduledTime: '08:00',
        status: 'taken',
        takenAt: '2026-11-26 08:05',
      },
    ]

    const schedule = buildDailySchedule(reminders, logs, dateStr)
    expect(schedule).toHaveLength(2)
    expect(schedule[0].scheduledTime).toBe('08:00')
    expect(schedule[0].status).toBe('taken')
    expect(schedule[1].scheduledTime).toBe('20:00')
    expect(schedule[1].status).toBe('pending')

    const stats = countScheduleStats(schedule)
    expect(stats).toEqual({ total: 2, taken: 1, skipped: 0, pending: 1 })
  })
})
