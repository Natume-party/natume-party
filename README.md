# Natume · 河边书斋

natume.party 是一个可交互的三维个人网站。书斋、菜园、河岸与上游渡槽由 Three.js 实时绘制。前端直接读取 `public/` 中的静态资源，留言簿通过 Cloudflare Worker 访问 D1。推送到 `main` 会触发自动部署。

## 浏览与操作

- 拖动旋转，滚轮缩放。在河边、全院与后院视角下，按住右键拖动可平移，手机可用双指平移或缩放。“探索与设置”中有“复位视角”和“减少动态效果”。
- “全院”可查看从河岸到月门的整座院子。再选“后院”可近看茶亭、荷池和石桌。点书斋正门或后窗入内，点书架读日记，点书案看作品，点画轴切换四时。按 Esc 逐层返回。
- 点小狗、三花猫、两只鸡或河里的鸭子可以看它们的动作。点枣树摇枣，落地后点选拾取。点信箱打开留言簿，连续点两次纸船读最新日记。
- 点“菜园”或水渠阀门，选一畦空地播种、浇水，30 秒后收菜。点鱼竿进入垂钓，鱼漂下沉时提竿。菜园、拾枣和垂钓进度保存在当前浏览器中。
- 默认显示秋日 08:30。可调整季节、晴雨、时间或启用当地时间。冬季雨变雪，河面结冰。环境音默认关闭。“静赏与拍照”可以保存不带界面的 PNG。

## 内容与链接

`public/content/about.md` 和 `works.md` 分别对应个人介绍和作品。日记放在 `public/content/diary/` 下，新文章使用 `YYYY-MM-DD-标题.md` 文件名，在同目录的 `index.json` 开头添加含 `slug`、`title`、`date` 的条目。`slug` 为去掉扩展名的文件名。纸船打开索引的第一篇日记。

- 页面支持 `#/about`、`#/works`、`#/diary`、`#/diary/文章的slug` 和 `#/guestbook`。
- 参数 `view` 可选 `river`、`courtyard`、`backyard`、`aqueduct`、`room`、`garden` 或 `fishing`。例如 `/?view=courtyard&season=autumn&hour=8.5`。
- `season` 可选 `spring`、`summer`、`autumn` 或 `winter`。`weather=rain` 启用降水。`hour` 接受小数小时或 `local`。
- 画质默认自动调整。`quality=low` 和 `quality=high` 可指定画质，`ui=0` 隐藏界面。

## 本地核验

使用 Node.js 24 和 Wrangler 4，在仓库根目录执行以下命令。留言测试使用独立的本地 D1，访客的新留言默认等待审核。

```sh
node --test tests/model-geometry.mjs
wrangler d1 migrations apply GUESTBOOK_DB --local
wrangler dev --local --ip 127.0.0.1
```

1. 打开本地预览，分别检查桌面和手机尺寸。水平转至屋后应保留俯仰角，点“全院”应看见院墙、月门与河岸。点“后院”，确认茶亭和荷池可见，点茶亭可进入静赏。回到河边后视角应恢复。
2. 逐只点选动物，检查鸭群在冬季停留、回春游动。通过“作品”进入渡槽，返回后进书斋打开日记，再点信箱查看留言簿。
3. 在测试存档中播种、浇水，刷新后确认进度仍在，成熟后收菜并核对菜篮。抛竿后在提示时提竿，检查计数。保存一张静赏画面，确认图片中没有操作控件。
