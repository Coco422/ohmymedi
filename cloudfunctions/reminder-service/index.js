const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

async function assertBoxMember(boxId, openid) {
  const res = await db
    .collection('boxes')
    .where({ _id: boxId, 'members.openid': openid })
    .count()
  if (res.total === 0) throw new Error('无权访问此药箱')
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { action } = event || {}

  try {
    if (action === 'list') {
      await assertBoxMember(event.boxId, OPENID)
      const [remRes, logRes] = await Promise.all([
        db
          .collection('reminders')
          .where({ boxId: event.boxId })
          .orderBy('createdAt', 'desc')
          .limit(100)
          .get(),
        db
          .collection('medication_logs')
          .where({ boxId: event.boxId })
          .orderBy('scheduledDate', 'desc')
          .limit(100)
          .get(),
      ])
      return {
        ok: true,
        data: {
          reminders: remRes.data,
          logs: logRes.data,
        },
      }
    }

    if (action === 'create') {
      await assertBoxMember(event.boxId, OPENID)
      const doc = {
        ...event.data,
        boxId: event.boxId,
        ownerOpenid: OPENID,
        createdAt: new Date().toISOString(),
      }
      const addRes = await db.collection('reminders').add({ data: doc })
      return { ok: true, data: { ...doc, _id: addRes._id } }
    }

    if (action === 'update') {
      const existing = (await db.collection('reminders').doc(event.id).get()).data
      if (!existing) return { ok: false, message: '计划不存在' }
      await assertBoxMember(existing.boxId, OPENID)
      await db.collection('reminders').doc(event.id).update({ data: event.data })
      return { ok: true, data: { ...existing, ...event.data } }
    }

    if (action === 'remove') {
      const existing = (await db.collection('reminders').doc(event.id).get()).data
      if (!existing) return { ok: false, message: '计划不存在' }
      await assertBoxMember(existing.boxId, OPENID)
      await db.collection('reminders').doc(event.id).remove()
      return { ok: true, data: { removed: true } }
    }

    if (action === 'logDose') {
      await assertBoxMember(event.boxId, OPENID)
      const existingRes = await db
        .collection('medication_logs')
        .where({
          boxId: event.boxId,
          reminderId: event.reminderId,
          scheduledDate: event.scheduledDate,
          scheduledTime: event.scheduledTime,
        })
        .limit(1)
        .get()

      const now = new Date()
      const hh = String(now.getHours()).padStart(2, '0')
      const mm = String(now.getMinutes()).padStart(2, '0')
      const takenAt = event.status === 'taken' ? `${event.scheduledDate} ${hh}:${mm}` : ''

      let savedLog
      let wasAlreadyTaken = false

      if (existingRes.data.length > 0) {
        const current = existingRes.data[0]
        wasAlreadyTaken = current.status === 'taken'
        await db
          .collection('medication_logs')
          .doc(current._id)
          .update({
            data: { status: event.status, takenAt, note: event.note || '' },
          })
        savedLog = { ...current, status: event.status, takenAt, note: event.note || '' }
      } else {
        const doc = {
          boxId: event.boxId,
          reminderId: event.reminderId,
          medicineId: event.medicineId || '',
          medicineName: event.medicineName,
          memberName: event.memberName,
          scheduledDate: event.scheduledDate,
          scheduledTime: event.scheduledTime,
          status: event.status,
          takenAt,
          note: event.note || '',
        }
        const addRes = await db.collection('medication_logs').add({ data: doc })
        savedLog = { ...doc, _id: addRes._id }
      }

      if (event.status === 'taken' && !wasAlreadyTaken && event.deductStock && event.medicineId) {
        try {
          const med = (await db.collection('medicines').doc(event.medicineId).get()).data
          if (med && med.quantity > 0) {
            await db
              .collection('medicines')
              .doc(event.medicineId)
              .update({
                data: {
                  quantity: Math.max(0, med.quantity - 1),
                  updatedAt: new Date().toISOString(),
                },
              })
          }
        } catch {
          // 药品已被删除时忽略扣减
        }
      }

      return { ok: true, data: savedLog }
    }

    return { ok: false, message: `未知操作: ${action}` }
  } catch (err) {
    return { ok: false, message: err.message || '提醒服务异常' }
  }
}
