// 「小公主的一天」餐食数据：早餐与午餐各 8 种食物。
// 贴纸为透明底 PNG（由白底卡通贴纸抠图得到），用于侧栏餐食网格与餐盘摆放。

export type MealKind = 'breakfast' | 'lunch'

/** 食物分组：用于轻量的「营养均衡」小提示，不做错误判定 */
export type FoodGroup = 'staple' | 'protein' | 'veg' | 'fruit' | 'drink'

export interface FoodItem {
  id: string
  name: string
  meal: MealKind
  group: FoodGroup
  sticker: string
}

const food = (meal: MealKind, id: string, name: string, group: FoodGroup): FoodItem => ({
  id,
  name,
  meal,
  group,
  sticker: `/assets/activity/food/${id}.png`,
})

export const FOODS: FoodItem[] = [
  // 早餐 8 种
  food('breakfast', 'milk', '牛奶', 'drink'),
  food('breakfast', 'bread', '面包', 'staple'),
  food('breakfast', 'egg', '煎蛋', 'protein'),
  food('breakfast', 'strawberry', '草莓', 'fruit'),
  food('breakfast', 'cereal', '麦片', 'staple'),
  food('breakfast', 'orange_juice', '橙汁', 'drink'),
  food('breakfast', 'pancake', '松饼', 'staple'),
  food('breakfast', 'banana', '香蕉', 'fruit'),

  // 午餐 8 种
  food('lunch', 'rice', '米饭', 'staple'),
  food('lunch', 'broccoli', '西兰花', 'veg'),
  food('lunch', 'chicken_leg', '鸡腿', 'protein'),
  food('lunch', 'carrot', '胡萝卜', 'veg'),
  food('lunch', 'tomato_egg', '番茄炒蛋', 'protein'),
  food('lunch', 'fish', '小鱼', 'protein'),
  food('lunch', 'soup', '蔬菜汤', 'veg'),
  food('lunch', 'apple', '苹果', 'fruit'),
]

export const foodsOfMeal = (meal: MealKind): FoodItem[] => FOODS.filter((f) => f.meal === meal)

export const findFood = (id: string): FoodItem | undefined => FOODS.find((f) => f.id === id)

/** 餐盘最多可摆几份食物（2 行 × 3 列） */
export const MAX_PLATE = 6
