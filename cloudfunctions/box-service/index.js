const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

const DEFAULT_LOCATIONS = ['客厅药箱', '卧室抽屉', '冰箱冷藏', '随身包']

function genInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

async function ensureUser(openid) {
  const res = await db.collection('users').where({ _openid: openid }).limit(1).get()
  if (res.data.length > 0) return res.data[0]
  const now = new Date().toISOString()
  const doc = {
    _openid: openid,
    nickName: '我',
    avatarUrl: '',
    currentBoxId: '',
    createdAt: now,
  }
  const created = await db.collection('users').add({ data: doc })
  return { ...doc, _id: created._id }
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { action } = event || {}

  try {
    const user = await ensureUser(OPENID)

    if (action === 'list') {
      const boxRes = await db
        .collection('boxes')
        .where({ 'members.openid': OPENID })
        .orderBy('createdAt', 'asc')
        .get()

      let boxes = boxRes.data
      if (boxes.length === 0) {
        const now = new Date().toISOString()
        const newBox = {
          name: '我的家庭药箱',
          icon: '🩺',
          ownerOpenid: OPENID,
          inviteCode: genInviteCode(),
          locations: DEFAULT_LOCATIONS,
          members: [
            {
              openid: OPENID,
              nickName: user.nickName || '我',
              role: 'owner',
              joinedAt: now,
            },
          ],
          createdAt: now,
        }
        const addRes = await db.collection('boxes').add({ data: newBox })
        boxes = [{ ...newBox, _id: addRes._id }]
        await db.collection('users').doc(user._id).update({
          data: { currentBoxId: addRes._id },
        })
      }

      const currentBoxId =
        boxes.find((b) => b._id === user.currentBoxId)?._id || boxes[0]._id
      return { ok: true, data: { boxes, currentBoxId } }
    }

    if (action === 'create') {
      const name = String(event.name || '').trim()
      if (!name) return { ok: false, message: '请输入药箱名称' }
      const now = new Date().toISOString()
      const doc = {
        name,
        icon: event.icon || '🩺',
        ownerOpenid: OPENID,
        inviteCode: genInviteCode(),
        locations:
          Array.isArray(event.locations) && event.locations.length > 0
            ? event.locations
            : DEFAULT_LOCATIONS,
        members: [
          {
            openid: OPENID,
            nickName: user.nickName || '我',
            role: 'owner',
            joinedAt: now,
          },
        ],
        createdAt: now,
      }
      const addRes = await db.collection('boxes').add({ data: doc })
      await db.collection('users').doc(user._id).update({
        data: { currentBoxId: addRes._id },
      })
      return { ok: true, data: { ...doc, _id: addRes._id } }
    }

    if (action === 'switch') {
      const boxId = String(event.boxId || '')
      const check = await db
        .collection('boxes')
        .where({ _id: boxId, 'members.openid': OPENID })
        .count()
      if (check.total === 0) return { ok: false, message: '无权访问该药箱' }
      await db.collection('users').doc(user._id).update({
        data: { currentBoxId: boxId },
      })
      return { ok: true, data: { currentBoxId: boxId } }
    }

    if (action === 'join') {
      const code = String(event.inviteCode || '').trim().toUpperCase()
      const found = await db.collection('boxes').where({ inviteCode: code }).limit(1).get()
      if (found.data.length === 0) {
        return { ok: false, message: '邀请码无效或药箱不存在' }
      }
      const box = found.data[0]
      const exists = (box.members || []).some((m) => m.openid === OPENID)
      if (!exists) {
        const newMember = {
          openid: OPENID,
          nickName: event.nickName || user.nickName || '家人',
          role: 'member',
          joinedAt: new Date().toISOString(),
        }
        await db
          .collection('boxes')
          .doc(box._id)
          .update({
            data: { members: _.push(newMember) },
          })
        box.members.push(newMember)
      }
      await db.collection('users').doc(user._id).update({
        data: { currentBoxId: box._id },
      })
      return { ok: true, data: box }
    }

    if (action === 'updateLocations') {
      const boxId = String(event.boxId || '')
      const locations = Array.isArray(event.locations) ? event.locations : []
      const res = await db
        .collection('boxes')
        .where({ _id: boxId, 'members.openid': OPENID })
        .limit(1)
        .get()
      if (res.data.length === 0) return { ok: false, message: '无权修改该药箱' }
      await db.collection('boxes').doc(boxId).update({ data: { locations } })
      return { ok: true, data: { ...res.data[0], locations } }
    }

    if (action === 'addMemberLabel') {
      const boxId = String(event.boxId || '')
      const nickName = String(event.nickName || '').trim()
      if (!nickName) return { ok: false, message: '请输入成员昵称' }
      const res = await db
        .collection('boxes')
        .where({ _id: boxId, 'members.openid': OPENID })
        .limit(1)
        .get()
      if (res.data.length === 0) return { ok: false, message: '无权修改该药箱' }
      const newMember = {
        openid: `label_${Date.now().toString(36)}`,
        nickName,
        role: 'member',
        joinedAt: new Date().toISOString(),
      }
      await db
        .collection('boxes')
        .doc(boxId)
        .update({ data: { members: _.push(newMember) } })
      const box = res.data[0]
      box.members.push(newMember)
      return { ok: true, data: box }
    }

    return { ok: false, message: `未知操作: ${action}` }
  } catch (err) {
    return { ok: false, message: err.message || '服务异常' }
  }
}
