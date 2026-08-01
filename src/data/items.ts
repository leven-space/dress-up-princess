// 服饰素材清单：所有图层与角色底图同尺寸（1024x1536），默认无需任何定位参数。
// offset 仅作为个别素材的兜底微调（通过 ?dev=1 校准模式获得），默认 0/0/1。

export type Category = 'hair' | 'top' | 'skirt' | 'shoes' | 'accessory'

export interface ItemOffset {
  dx: number // 相对舞台宽度的百分比偏移
  dy: number
  scale: number
}

export interface DressItem {
  id: string
  name: string
  category: Category
  layer: string
  thumb: string
  offset?: ItemOffset
}

export interface CategoryInfo {
  key: Category
  label: string
  icon: string
  zIndex: number
}

export const CATEGORIES: CategoryInfo[] = [
  { key: 'hair', label: '发型', icon: '/assets/ui/icon_hair.png', zIndex: 40 },
  { key: 'top', label: '上衣', icon: '/assets/ui/icon_top.png', zIndex: 30 },
  { key: 'skirt', label: '裙子', icon: '/assets/ui/icon_skirt.png', zIndex: 20 },
  { key: 'shoes', label: '鞋子', icon: '/assets/ui/icon_shoes.png', zIndex: 10 },
  { key: 'accessory', label: '配饰', icon: '/assets/ui/icon_accessory.png', zIndex: 50 },
]

const item = (category: Category, index: number, name: string, offset?: ItemOffset): DressItem => ({
  id: `${category}_${index}`,
  name,
  category,
  layer: `/assets/layers/${category}_${index}.png`,
  thumb: `/assets/thumbs/${category}_${index}.png`,
  offset,
})

export const ITEMS: DressItem[] = [
  item('hair', 1, '双马尾'),
  item('hair', 2, '俏短发'),
  item('hair', 3, '长卷发'),
  item('hair', 4, '丸子头'),
  item('hair', 5, '粉色麻花辫'),
  item('hair', 6, '水蓝侧马尾'),
  item('hair', 7, '糖果半扎丸子'),

  item('top', 1, '粉红T恤'),
  item('top', 2, '柠檬黄上衣'),
  item('top', 3, '天蓝卫衣'),
  item('top', 4, '草莓毛衣'),
  item('top', 5, '酷洛米卫衣'),
  item('top', 6, '小猫上衣'),
  item('top', 7, '彩虹云朵衫'),

  item('skirt', 1, '蓬蓬纱裙'),
  item('skirt', 2, '牛仔短裙'),
  item('skirt', 3, '花朵长裙'),
  item('skirt', 4, '彩虹短裙'),
  item('skirt', 5, '酷洛米蓬蓬裙'),
  item('skirt', 6, '星空蓬蓬裙'),
  item('skirt', 7, '云朵雨滴裙'),

  item('shoes', 1, '红色小皮鞋'),
  item('shoes', 2, '小白运动鞋'),
  item('shoes', 3, '粉色雨靴'),
  item('shoes', 4, '芭蕾舞鞋'),
  item('shoes', 5, '酷洛米厚底鞋'),
  item('shoes', 6, '兔兔拖鞋'),
  item('shoes', 7, '太阳小雨靴'),

  item('accessory', 1, '小皇冠'),
  item('accessory', 2, '蝴蝶结发夹'),
  item('accessory', 3, '珍珠项链'),
  item('accessory', 4, '小挎包'),
  item('accessory', 5, '酷洛米帽'),
  item('accessory', 6, '小熊耳朵'),
  item('accessory', 7, '云朵彩虹夹'),
  item('accessory', 8, '星星发夹'),
]

export const itemsOf = (category: Category): DressItem[] =>
  ITEMS.filter((it) => it.category === category)

export const findItem = (id: string): DressItem | undefined =>
  ITEMS.find((it) => it.id === id)

export type Selection = Record<Category, string | null>

export const EMPTY_SELECTION: Selection = {
  hair: null,
  top: null,
  skirt: null,
  shoes: null,
  accessory: null,
}
