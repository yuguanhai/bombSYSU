# bombSYSU · 拆除现场

[在线试玩](https://yuguanhai.github.io/bombSYSU/) · [下载离线版](https://github.com/yuguanhai/bombSYSU/releases/latest/download/index.html) · [榆关海](https://github.com/yuguanhai)

一款以中山大学广州校区东校园为场景参考的第一人称物理拆除游戏。用支持 WebGL 2 的 Chrome 或 Edge 打开。离线版只需下载一个 `index.html`，双击即可玩。

![游戏封面](docs/cover.jpg)

**自由模式**可以无限使用工具。按 B 打开地图，点击地名传送。想先试试桩基施工现场，可以按 B 再按字母 O，炸开围挡后骑车进场。

**任务模式**有六关。控制拆除高度和损毁率，保护邻楼，尽量节省弹药和维修费。每关最高分保存在当前浏览器。

| 操作 | 按键 |
| --- | --- |
| 移动、奔跑、跳跃 | WASD、Shift、空格 |
| 火箭炮、切换普通弹和高爆弹 | 1、Q |
| 小锤、引力钩、猛锤 | 2、3、4 |
| 挥锤、下砸、调整力度 | 左键、右键、滚轮 |
| 召唤导弹（自由模式） | 5 |
| 电动车、直升机 | X、6 |
| 地图、任务、返回封面 | B、Tab、Home |
| 重建、画质、全屏 | R、G、F |

## 本地构建

使用 Node.js 22 和 npm。在项目根目录执行以下命令即可生成离线版。

```sh
npm ci
npm run build
```

`npm test` 检查封面、地图、任务与离线运行。`npm run site` 检查山体和工地。`npm run fracture` 检查结构破坏和碎片回收。浏览器测试需要在本机安装 Chrome。

## 场景和素材

由 [榆关海](https://github.com/yuguanhai) 制作，使用 Three.js 和 Rapier。校园道路和建筑轮廓参考 [OpenStreetMap](https://www.openstreetmap.org/relation/13970366)，地图数据 © OpenStreetMap contributors，按 ODbL 1.0 提供。场景高度、外观、室内布局和物理行为经过游戏化处理。详见[素材来源和第三方许可](THIRD_PARTY.txt)。
