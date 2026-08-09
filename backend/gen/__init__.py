"""在线组件生成：让用户自助创建场景 / 服饰 / 人物，产出与 scripts/ 本地管线一致的资产。

模块划分：
  templates.py      模板选项树与 prompt 拼装（单一真源，前端不硬编码任何句式）
  dashscope_gen.py  百炼文生图 / 图生图封装
  store.py          UGC 清单（manifest.json）读写
  queue.py          串行任务队列与任务状态机
  router.py         /api/gen 路由
  scene.py          场景管线（文生图空景背景）
  items.py          服饰管线（edit + 差分抠图得到透明图层）
  characters.py     人物管线（edit 生成全幅角色底图 + 无发头皮底图）
"""
