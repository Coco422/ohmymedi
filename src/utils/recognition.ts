import type { MedicineCategory, RecognitionResult } from '@/types/models'
import { calculateExpiryFromManufacture, pad2 } from './date'

/**
 * 校验商品条形码（EAN-13 / EAN-8）或 20 位中国药品电子监管码/追溯码
 */
export function isValidBarcode(code: string): boolean {
  const cleaned = code.trim()
  if (/^\d{20}$/.test(cleaned)) {
    return true
  }
  if (/^\d{13}$/.test(cleaned)) {
    let sum = 0
    for (let i = 0; i < 12; i++) {
      sum += Number(cleaned[i]) * (i % 2 === 0 ? 1 : 3)
    }
    const checkDigit = (10 - (sum % 10)) % 10
    return checkDigit === Number(cleaned[12])
  }
  if (/^\d{8}$/.test(cleaned)) {
    let sum = 0
    for (let i = 0; i < 7; i++) {
      sum += Number(cleaned[i]) * (i % 2 === 0 ? 3 : 1)
    }
    const checkDigit = (10 - (sum % 10)) % 10
    return checkDigit === Number(cleaned[7])
  }
  return false
}

function normalizeYearMonthDay(year: string, month: string, day?: string): string {
  const y = year.length === 2 ? `20${year}` : year
  const m = Number(month)
  if (m < 1 || m > 12) return ''
  if (day) {
    const d = Number(day)
    if (d < 1 || d > 31) return ''
    return `${y}-${pad2(m)}-${pad2(d)}`
  }
  // 只有年月时默认取当月最后一天
  const lastDay = new Date(Number(y), m, 0).getDate()
  return `${y}-${pad2(m)}-${pad2(lastDay)}`
}

export function inferCategoryFromText(text: string): MedicineCategory {
  if (/感冒|退热|退烧|布洛芬|对乙酰氨基酚|连花清瘟|感康|999|解热|止咳|咽/.test(text)) {
    return 'cold'
  }
  if (/肠胃|胃|腹泻|蒙脱石|益生菌|健胃|消食|奥美拉唑|铝碳酸镁|止泻/.test(text)) {
    return 'stomach'
  }
  if (/外用|碘伏|创可贴|红霉素|莫匹罗星|膏|凝胶|喷雾|酒精|滴眼|眼药水|跌打/.test(text)) {
    return 'external'
  }
  if (/降压|降糖|高血压|糖尿病|阿司匹林|氨氯地平|二甲双胍|他汀|氯沙坦/.test(text)) {
    return 'chronic'
  }
  if (/儿童|小儿|婴幼儿|美林|泰诺林|颗粒/.test(text)) {
    return 'children'
  }
  if (/维生素|钙|鱼油|叶酸|益生元|保健|膳食|褪黑素/.test(text)) {
    return 'vitamin'
  }
  return 'other'
}

/**
 * 从药盒 OCR 识别出的非结构化文本中提取药名、有效期、批准文号、用法用量等
 */
export function parseOcrText(rawText: string): RecognitionResult {
  const text = rawText.replace(/\r/g, '\n').trim()
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  const result: RecognitionResult = {
    source: 'ocr',
    rawText: text,
  }

  // 1. 批准文号
  const approvalMatch = text.match(/国药准字[A-Z]\d{8}/)
  if (approvalMatch) {
    result.approvalNo = approvalMatch[0]
  }

  // 2. 有效期直接匹配（支持 有效期至 2027.08.15 / 2027年08月 / EXP 2027/08/15 / 202708）
  const expiryYmdMatch = text.match(
    /(?:有效期至?|失效日期|EXP\.?)[:：\s]*(\d{4})[./\-年](\d{1,2})(?:[./\-月](\d{1,2})日?)?/i,
  )
  if (expiryYmdMatch) {
    result.expiryDate = normalizeYearMonthDay(
      expiryYmdMatch[1],
      expiryYmdMatch[2],
      expiryYmdMatch[3],
    )
  } else {
    const compactMatch = text.match(/(?:有效期至?|EXP\.?)[:：\s]*(\d{4})(\d{2})(\d{2})?/i)
    if (compactMatch) {
      result.expiryDate = normalizeYearMonthDay(
        compactMatch[1],
        compactMatch[2],
        compactMatch[3],
      )
    }
  }

  // 3. 若未直接匹配到有效期，则尝试匹配 生产日期 + 有效期XX个月
  if (!result.expiryDate) {
    const mfgMatch = text.match(
      /(?:生产日期|MFG\.?)[:：\s]*(\d{4})[./\-年](\d{1,2})[./\-月](\d{1,2})日?/i,
    )
    const monthsMatch = text.match(/(?:有效期|保质期)[:：\s]*(\d{1,2})\s*个?月/)
    if (mfgMatch && monthsMatch) {
      const mfgDate = normalizeYearMonthDay(mfgMatch[1], mfgMatch[2], mfgMatch[3])
      const months = Number(monthsMatch[1])
      if (mfgDate && months > 0) {
        result.expiryDate = calculateExpiryFromManufacture(mfgDate, months)
      }
    }
  }

  // 4. 药品名称提取：优先找带常见剂型后缀的行，否则取首个非元数据行
  const dosageFormRegex =
    /(胶囊|片|颗粒|口服液|混悬液|软膏|乳膏|凝胶|滴眼液|滴耳液|喷雾剂|贴|散|丸|糖浆|溶液|注射液)/
  const skipLineRegex =
    /^(OTC|RX|国药准字|生产日期|有效期|失效日期|批号|产品批号|规格|包装|贮藏|用法用量|注意事项|生产企业|EXP|MFG)/i

  const formLine = lines.find((line) => dosageFormRegex.test(line) && !skipLineRegex.test(line))
  if (formLine) {
    result.name = formLine.replace(/^(药品名称|通用名称|品名)[:：\s]*/, '').slice(0, 28)
  } else {
    const fallbackLine = lines.find(
      (line) => !skipLineRegex.test(line) && line.length >= 2 && line.length <= 24,
    )
    if (fallbackLine) {
      result.name = fallbackLine.replace(/^(药品名称|通用名称|品名)[:：\s]*/, '')
    }
  }

  // 5. 用法用量
  const dosageMatch = text.match(/(?:用法用量|口服|外用)[:：\s]*([^\n]{4,50})/)
  if (dosageMatch) {
    result.dosageNote = dosageMatch[0].replace(/^用法用量[:：\s]*/, '').trim()
  }

  // 6. 适应症关键词提取
  const indicationKeywords = [
    '发热',
    '头痛',
    '感冒',
    '咳嗽',
    '咽痛',
    '腹泻',
    '胃痛',
    '消化不良',
    '过敏',
    '鼻炎',
    '消炎',
    '外伤消毒',
    '高血压',
    '降糖',
    '补充维生素',
  ]
  const foundIndications = indicationKeywords.filter((kw) => text.includes(kw))
  if (foundIndications.length > 0) {
    result.indications = foundIndications.slice(0, 4)
  }

  // 7. 推断分类
  result.category = inferCategoryFromText(text)
  if (result.name) {
    if (/滴眼液|喷雾|口服液|糖浆|混悬液|溶液/.test(result.name)) {
      result.unit = '瓶'
    } else if (/软膏|乳膏|凝胶/.test(result.name)) {
      result.unit = '支'
    } else {
      result.unit = '盒'
    }
  }

  return result
}
