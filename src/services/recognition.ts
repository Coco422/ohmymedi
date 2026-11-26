import type { RecognitionResult } from '@/types/models'
import { parseOcrText } from '@/utils/recognition'
import { callCloudFunction, isCloudEnabled, uploadImageToCloud } from './cloud'

const LOCAL_BARCODE_DICT: Record<string, Omit<RecognitionResult, 'source' | 'barcode'>> = {
  '6901234567892': {
    name: '布洛芬缓释胶囊（芬必得）',
    genericName: '布洛芬缓释胶囊',
    category: 'cold',
    unit: '盒',
    dosageNote: '口服，成人一次1粒，一日2次（早晚各一次）',
    indications: ['退热', '头痛', '关节痛'],
    approvalNo: '国药准字H10900089',
  },
  '6902827110013': {
    name: '999 感冒灵颗粒',
    genericName: '感冒灵颗粒',
    category: 'cold',
    unit: '盒',
    dosageNote: '开水冲服，一次1袋，一日3次',
    indications: ['感冒', '发热', '鼻塞', '咽痛'],
    approvalNo: '国药准字Z44021940',
  },
  '6921168590018': {
    name: '思密达 蒙脱石散',
    genericName: '蒙脱石散',
    category: 'stomach',
    unit: '盒',
    dosageNote: '温水混匀服用，成人一次1袋，一日3次',
    indications: ['腹泻', '肠胃保护'],
    approvalNo: '国药准字H20000690',
  },
  '6920312600014': {
    name: '连花清瘟胶囊',
    genericName: '连花清瘟胶囊',
    category: 'cold',
    unit: '盒',
    dosageNote: '口服，一次4粒，一日3次',
    indications: ['流行性感冒', '发热', '咽干咽痛'],
    approvalNo: '国药准字Z20040063',
  },
  '6907376100127': {
    name: '莫匹罗星软膏（百多邦）',
    genericName: '莫匹罗星软膏',
    category: 'external',
    unit: '支',
    dosageNote: '外用，局部涂于患处，每日3次',
    indications: ['皮肤感染', '外伤消炎'],
    approvalNo: '国药准字H10930064',
  },
}

const DEMO_OCR_SAMPLES = [
  `OTC 甲类
对乙酰氨基酚片（泰诺林）
国药准字H20003152
规格：0.65g×10片
用法用量：口服，成人一次1片，每8小时一次
适应症：用于普通感冒或流行性感冒引起的发热、头痛
有效期至：2027.10.31`,
  `OTC
双歧杆菌三联活菌散
国药准字S10970105
贮藏：2~8℃避光保存
用法用量：温水冲服，一次1袋，一日2次，用于腹泻及消化不良
生产日期：2025-11-01
有效期：24个月`,
]

export const recognitionService = {
  async lookupBarcode(code: string): Promise<RecognitionResult> {
    const trimmed = code.trim()
    if (isCloudEnabled()) {
      return callCloudFunction<RecognitionResult>('recognition-service', {
        action: 'barcodeLookup',
        barcode: trimmed,
      })
    }
    const found = LOCAL_BARCODE_DICT[trimmed]
    if (found) {
      return {
        ...found,
        barcode: trimmed,
        source: 'barcode',
      }
    }
    return {
      barcode: trimmed,
      source: 'barcode',
    }
  },

  async recognizeBoxImage(localFilePath: string): Promise<RecognitionResult> {
    if (isCloudEnabled()) {
      const fileID = await uploadImageToCloud(localFilePath)
      const cloudRes = await callCloudFunction<{ rawText?: string; parsed?: RecognitionResult }>(
        'recognition-service',
        {
          action: 'ocrRecognize',
          fileID,
        },
      )
      if (cloudRes.parsed) return cloudRes.parsed
      return parseOcrText(cloudRes.rawText || '')
    }
    // 本地演示模式：使用真实 OCR 解析管道对示例药盒文本进行结构化提取
    const sample = DEMO_OCR_SAMPLES[Math.floor(Math.random() * DEMO_OCR_SAMPLES.length)]
    return parseOcrText(sample)
  },
}
