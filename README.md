# 大扫除

第一人称 3D 打扫房间游戏。模型、贴图、音效和音乐全部由代码生成，没有外部素材。

## 玩

在线玩：https://liyucheng1997.github.io/504_lab-tidy-room/ （需要电脑和鼠标）

本地运行：

```powershell
npm install
npm run dev
```

打开 http://localhost:5504 。也可以 `npm run build`，然后直接双击 `dist/index.html`，不需要服务器。

## 操作

| 按键 | 作用 |
| --- | --- |
| W A S D / Shift / 空格 / C | 走 / 快走 / 跳 / 蹲（太空关里空格上浮、C 下沉） |
| 鼠标左键 | 使用手里的工具 |
| 1–6、滚轮 | 换工具 |
| Q 或右键 | 自动换成适合眼前脏污的工具 |
| E | 互动 |
| R | 在水桶边涮拖把和海绵 |
| Tab | 标出剩下的脏处 |
| Enter | 达标后验收 |

## 目录

- `src/core`：渲染管线、材质与脏污着色、程序化贴图、建模工具（`builder.js`）、有机造型（`sdf.js`）、清洁遮罩（`dirt.js`）
- `src/models`：全部模型
- `src/levels`：八个关卡，每关一个文件
- `src/game`：玩家、工具、奇遇（`events.js`）、音效、存档、关卡世界（`world.js`）
- `tests`：检视台和无头测试。先 `npm run dev`，再跑 `node tests/play.mjs 输出前缀 "<js>"`；模型单独看用 `node tests/zoo.mjs 输出.jpg 列数 "cat('orange','sit').obj"`
