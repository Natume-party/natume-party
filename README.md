# Natume · 河边书斋

这是 Natume 的三维个人网站。从河边出发，过石桥，看看六畦菜地。推开书斋的门可以读日记，沿屋后的石径走到茶亭，池里有四尾锦鲤。

[![晚霞下的河边书斋、石桥和垂柳](public/og.jpg)](https://natume.party/?season=autumn&hour=17.4)

[逛逛河边书斋](https://natume.party/) · [作品](https://natume.party/#/works) · [日记](https://natume.party/#/diary) · [12 组场景对照](docs/scenes.md)

## 从这里开始

| 地点 | 可以做的事 |
| --- | --- |
| [全院](https://natume.party/?view=courtyard) | 从上方看院墙、菜园和河岸，拖动镜头绕到屋后。 |
| [后院](https://natume.party/?view=backyard&season=autumn&hour=8.6) | 看月门边的银杏、亭旁的枫树和荷池，点茶亭进入静赏。 |
| [小菜园](https://natume.party/?view=garden&season=summer&hour=8.6) | 空地可以种小白菜、胡萝卜和番茄，浇水后等半分钟就能收菜。 |
| [书斋](https://natume.party/?view=room&season=spring&weather=rain&hour=9) | 雨天听雨，点书架读日记，点书案看作品。 |
| [上游渡槽](https://natume.party/?view=aqueduct) | 把视角转向山谷，看看三道闸门下的水流。 |

[![茶亭、月门和荷池](public/content/views/backyard.webp)](https://natume.party/?view=backyard)

### 制作手记

- [为什么把书斋往后移了五步](https://natume.party/#/diary/2026-12-12-five-steps) 记录书斋、菜地和石径的布局调整。
- [院子里多了七个邻居](https://natume.party/#/diary/2026-12-12-seven-neighbours) 介绍小黄狗、三花猫、两只鸡和三只鸭子。
- [NatuStack 里的一次查询](https://natume.party/#/diary/2026-12-12-natustack) 通过[公开项目 NatuStack](https://github.com/Natume-party/NatuStack) 的本地示例，解释三种查询结果。

## 浏览与操作

- 拖动旋转，滚轮缩放。在河边、全院与后院视角下，按住右键拖动可平移，手机可用双指平移或缩放。“探索与设置”中有“复位视角”和“减少动态效果”。
- 从书斋正门或后窗入内，点画轴切换四时。按 Esc 逐层返回。
- 点小狗、三花猫、两只鸡或河里的鸭子可以看它们的动作。点枣树摇枣，落地后点选拾取。点信箱打开留言簿，连续点两次纸船读最新日记。
- 点水渠阀门可前往菜园。点鱼竿进入垂钓，鱼漂下沉时提竿。菜园、拾枣和垂钓进度保存在当前浏览器中。
- 默认显示秋日 08:30。可调整季节、晴雨、时间或启用当地时间。冬季雨变雪，河面结冰。环境音默认关闭。“静赏与拍照”可以保存不带界面的 PNG。

## 内容与链接

`public/content/about.md` 和 `works.md` 分别对应个人介绍和作品。日记放在 `public/content/diary/` 下，新文章使用 `YYYY-MM-DD-标题.md` 文件名，在同目录的 `index.json` 开头添加含 `slug`、`title`、`date` 的条目。`slug` 为去掉扩展名的文件名。纸船打开最新日记。作品页通过站内文字和直达链接介绍 GitHub 上的公开项目。直接打开文章链接时，退出阅读后再加载三维场景。

- 页面支持 `#/about`、`#/works`、`#/diary`、`#/diary/文章的slug` 和 `#/guestbook`。
- 参数 `view` 可选 `river`、`courtyard`、`backyard`、`aqueduct`、`room`、`garden` 或 `fishing`。例如 `/?view=courtyard&season=autumn&hour=8.5`。
- `season` 可选 `spring`、`summer`、`autumn` 或 `winter`。`weather=rain` 启用降水。`hour` 接受小数小时或 `local`。
- 画质默认自动调整。`quality=low` 和 `quality=high` 可指定画质，`ui=0` 隐藏界面。

## 开发与预览

Three.js 在浏览器中实时绘制场景。[场景布局](public/js/layout.js) 定义主要地标和河岸的位置。[植物几何](public/js/flora.js) 由野花、竹林、水生植物和菜园作物共用，山坡上的草丛和树木采用实例化绘制。前端源文件在 `public/`，Wrangler 在启动或部署时通过 esbuild 生成 `dist/`。场景对照图放在 `docs/`，独立于网站构建。

留言簿通过 Cloudflare Worker 访问 D1。请使用本地数据库做开发验证，并将密钥保存在版本控制之外。推送到本站仓库的 `main` 会触发生产部署。

## 本地核验

使用 Node.js 24 和 Bun，在仓库根目录执行以下命令。留言测试使用独立的本地 D1，访客的新留言默认等待审核。

```sh
bun install --frozen-lockfile
bun run test
bun run build
bun run wrangler d1 migrations apply GUESTBOOK_DB --local
bun run dev
```

1. 打开本地预览，分别检查桌面和手机尺寸。水平转至屋后应保留俯仰角，点“全院”应看见院墙、月门与河岸。点“后院”，确认茶亭和荷池可见，点茶亭可进入静赏。回到河边后视角应恢复。
2. 逐只点选动物，检查鸭群在冬季停留、回春游动。通过“作品”进入渡槽，返回后进书斋打开日记，再点信箱查看留言簿。
3. 在测试存档中播种、浇水，刷新后确认进度仍在，成熟后收菜并核对菜篮。抛竿后在提示时提竿，检查计数。保存一张静赏画面，确认图片中没有操作控件。
4. 从“作品”打开后院或菜园，浏览器后退两次应依次回到作品、首页，再前进两次并刷新，场景应与网址一致。手机上可从书架和“日记”按钮进入文章列表。
5. 在本地留言簿填写昵称和正文，切换栏目、关闭再打开以及投递失败时草稿应保留。成功投递和整页刷新后应清空。此流程仅在独立本地存档执行。
6. 打开“减少动态效果”，检查静置时停止重绘，拖动、切换时令和浇水倒计时仍然生效。
