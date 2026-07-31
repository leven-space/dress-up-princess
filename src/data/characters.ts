// 场景角色表：与 backend/characters.py 对应（id = 场景 id）

export interface Character {
  id: string
  name: string
  greeting: string
}

const character = (id: string, name: string, greeting: string): Character => ({
  id,
  name,
  greeting,
})

export const CHARACTERS: Character[] = [
  character('sky', '云朵小公主', '哇～欢迎来到云朵上，我们一起飞吧！'),
  character('garden', '花仙子公主', '好香呀～快来花园里和我一起玩！'),
  character('beach', '阳光沙滩公主', '冲呀！我们去海边捡贝壳吧！'),
  character('castle', '优雅小公主', '欢迎来到我的城堡，请随我参观吧。'),
  character('bedroom', '晚安小公主', '嘘～来我的小房间，说说悄悄话吧。'),
  character('snow', '冰雪小公主', '雪花报告：今天适合堆雪人，一起吗？'),
]

export const findCharacter = (id: string): Character =>
  CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0]
