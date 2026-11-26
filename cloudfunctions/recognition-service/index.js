const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const BARCODE_DICT = {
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

exports.main = async (event) => {
  const { action } = event || {}

  try {
    if (action === 'barcodeLookup') {
      const barcode = String(event.barcode || '').trim()
      if (BARCODE_DICT[barcode]) {
        return {
          ok: true,
          data: {
            ...BARCODE_DICT[barcode],
            barcode,
            source: 'barcode',
          },
        }
      }

      // 如已配置第三方药品条码 API（环境变量 BARCODE_API_URL & BARCODE_API_KEY），可在此扩展查询
      return {
        ok: true,
        data: {
          barcode,
          source: 'barcode',
        },
      }
    }

    if (action === 'ocrRecognize') {
      const fileID = String(event.fileID || '')
      if (!fileID) return { ok: false, message: '缺少药盒图片 fileID' }

      // 调用微信云开发内置 OCR 通用印刷体识别接口（需在 config.json 中声明 openapi.ocr.printedText 权限）
      const tempUrlRes = await cloud.getTempFileURL({ fileList: [fileID] })
      const imgUrl = tempUrlRes.fileList?.[0]?.tempFileURL
      if (!imgUrl) return { ok: false, message: '获取图片临时链接失败' }

      const ocrRes = await cloud.openapi.ocr.printedText({
        imgUrl,
      })
      const rawText = (ocrRes.items || []).map((it) => it.text).join('\n')
      return {
        ok: true,
        data: {
          rawText,
        },
      }
    }

    return { ok: false, message: `未知操作: ${action}` }
  } catch (err) {
    return { ok: false, message: err.message || '识别服务异常' }
  }
}
