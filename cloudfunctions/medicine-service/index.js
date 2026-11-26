const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

async function assertBoxMember(boxId, openid) {
  const res = await db
    .collection('boxes')
    .where({ _id: boxId, 'members.openid': openid })
    .count()
  if (res.total === 0) {
    throw new Error('无权访问此药箱')
  }
}

async function getAuthorizedMedicine(id, openid) {
  const docRes = await db.collection('medicines').doc(id).get()
  const med = docRes.data
  if (!med) throw new Error('药品不存在')
  await assertBoxMember(med.boxId, openid)
  return med
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { action } = event || {}

  try {
    if (action === 'list') {
      await assertBoxMember(event.boxId, OPENID)
      const res = await db
        .collection('medicines')
        .where({ boxId: event.boxId, status: 'active' })
        .orderBy('expiryDate', 'asc')
        .limit(200)
        .get()
      return { ok: true, data: res.data }
    }

    if (action === 'get') {
      const med = await getAuthorizedMedicine(event.id, OPENID)
      return { ok: true, data: med }
    }

    if (action === 'create') {
      await assertBoxMember(event.boxId, OPENID)
      const doc = {
        ...event.data,
        boxId: event.boxId,
        status: 'active',
        createdBy: OPENID,
        updatedAt: new Date().toISOString(),
      }
      const addRes = await db.collection('medicines').add({ data: doc })
      return { ok: true, data: { ...doc, _id: addRes._id } }
    }

    if (action === 'update') {
      const existing = await getAuthorizedMedicine(event.id, OPENID)
      const patch = {
        ...event.data,
        updatedAt: new Date().toISOString(),
      }
      await db.collection('medicines').doc(event.id).update({ data: patch })
      return { ok: true, data: { ...existing, ...patch } }
    }

    if (action === 'adjustQuantity') {
      const existing = await getAuthorizedMedicine(event.id, OPENID)
      const nextQty = Math.max(0, Number((existing.quantity + Number(event.delta || 0)).toFixed(2)))
      const updatedAt = new Date().toISOString()
      await db
        .collection('medicines')
        .doc(event.id)
        .update({ data: { quantity: nextQty, updatedAt } })
      return { ok: true, data: { ...existing, quantity: nextQty, updatedAt } }
    }

    if (action === 'restock') {
      const existing = await getAuthorizedMedicine(event.id, OPENID)
      const addedQty = Math.max(0, Number(event.addedQty || 0))
      const patch = {
        quantity: existing.quantity + addedQty,
        status: 'active',
        updatedAt: new Date().toISOString(),
      }
      if (event.newExpiryDate) {
        patch.expiryDate = event.newExpiryDate
        patch.openedDate = ''
        patch.openedValidDays = 0
      }
      await db.collection('medicines').doc(event.id).update({ data: patch })
      return { ok: true, data: { ...existing, ...patch } }
    }

    if (action === 'discard') {
      await getAuthorizedMedicine(event.id, OPENID)
      await db
        .collection('medicines')
        .doc(event.id)
        .update({ data: { status: 'discarded', updatedAt: new Date().toISOString() } })
      return { ok: true, data: { discarded: true } }
    }

    if (action === 'remove') {
      await getAuthorizedMedicine(event.id, OPENID)
      await db.collection('medicines').doc(event.id).remove()
      return { ok: true, data: { removed: true } }
    }

    return { ok: false, message: `未知操作: ${action}` }
  } catch (err) {
    return { ok: false, message: err.message || '药品服务异常' }
  }
}
