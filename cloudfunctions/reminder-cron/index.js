const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

function getChinaNow() {
  const now = new Date()
  const utc = now.getTime() + now.getTimezoneOffset() * 60000
  return new Date(utc + 8 * 3600 * 1000)
}

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function toMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number)
  return h * 60 + m
}

exports.main = async () => {
  const now = getChinaNow()
  const todayStr = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
  const dow = now.getDay()
  const nowMins = now.getHours() * 60 + now.getMinutes()

  const remRes = await db.collection('reminders').where({ enabled: true }).limit(200).get()
  let sentCount = 0

  for (const rem of remRes.data) {
    if (!rem.subscribeTemplateId || !rem.ownerOpenid) continue
    if (rem.startDate && todayStr < rem.startDate) continue
    if (rem.endDate && todayStr > rem.endDate) continue
    if (rem.frequency === 'weekly' && !rem.daysOfWeek.includes(dow)) continue

    for (const t of rem.times || []) {
      const diff = nowMins - toMinutes(t)
      // 命中当前 5 分钟窗口
      if (diff >= 0 && diff < 5) {
        try {
          await cloud.openapi.subscribeMessage.send({
            touser: rem.ownerOpenid,
            templateId: rem.subscribeTemplateId,
            page: 'pages/reminder/index',
            data: {
              thing1: { value: String(rem.medicineName || '家庭用药').slice(0, 20) },
              thing2: { value: String(`${rem.memberName} · ${rem.dosage}`).slice(0, 20) },
              time3: { value: `${todayStr} ${t}` },
            },
          })
          sentCount += 1
        } catch (err) {
          console.error('send subscribeMessage failed:', rem._id, err.message)
        }
      }
    }
  }

  return { ok: true, todayStr, sentCount }
}
