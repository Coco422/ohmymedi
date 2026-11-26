import type { MedicineCategory } from '@/types/models'

/**
 * 占位图片资源路径清单（均可直接用设计稿导出的透明 PNG/WebP 同名替换）
 */
export const PLACEHOLDER_ASSETS = {
  // 首页顶部右上角 3D 家庭药箱插画占位（建议替换尺寸 320x240px PNG）
  heroMedkit: '/static/placeholders/hero-medkit.svg',
  // 药品分类默认缩略图占位（用户未上传实拍照片时展示）
  medicineByCategory: {
    cold: '/static/placeholders/med-cold.svg',
    stomach: '/static/placeholders/med-stomach.svg',
    external: '/static/placeholders/med-external.svg',
    chronic: '/static/placeholders/med-chronic.svg',
    children: '/static/placeholders/med-default.svg',
    vitamin: '/static/placeholders/med-vitamin.svg',
    other: '/static/placeholders/med-default.svg',
  } as Record<MedicineCategory, string>,
  // 家庭成员头像占位
  avatarOwner: '/static/placeholders/avatar-owner.svg',
  avatarMembers: [
    '/static/placeholders/avatar-member-1.svg',
    '/static/placeholders/avatar-member-2.svg',
  ],
}

export function getMedicineThumb(imageUrl?: string, category: MedicineCategory = 'other'): string {
  if (imageUrl && imageUrl.trim()) return imageUrl
  return PLACEHOLDER_ASSETS.medicineByCategory[category] || PLACEHOLDER_ASSETS.medicineByCategory.other
}

export function getMemberAvatar(role: 'owner' | 'member', index: number): string {
  if (role === 'owner') return PLACEHOLDER_ASSETS.avatarOwner
  return PLACEHOLDER_ASSETS.avatarMembers[index % PLACEHOLDER_ASSETS.avatarMembers.length]
}
