<div align="center">

# Cubelab · 魔方实验室

在浏览器里练习二至七阶魔方。用鼠标、触屏或键盘转动魔方，从两个角度观察同一条公式，再用计时挑战记录还原成绩。

[![CI](https://github.com/nvrenshiren/mofang/actions/workflows/ci.yml/badge.svg)](https://github.com/nvrenshiren/mofang/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

**中文** · [English](./README.en.md)

**[打开魔方实验室](https://nvrenshiren.github.io/mofang/)** · [我想在本机运行](#快速开始)

</div>

由 **Cubelab Contributors** 维护，采用 [MIT 许可](LICENSE)。在线练习需要支持 WebGL 2 的浏览器，计时成绩保存在当前浏览器中。

<p align="center">
  <img src="./screenshot.jpg" alt="三阶训练模式，左侧是魔方和操作记录，右侧是转动面板和公式输入框" width="900">
</p>

## 快速开始

使用支持 **WebGL 2** 的浏览器。开发环境使用 npm。根据锁文件中的 Vite 版本，Node.js 可选 20.19.0 起的 20.x，或 22.12.0 及以上版本。

在仓库根目录运行以下命令。

```bash
npm ci
npm run dev
```

打开终端显示的地址。默认地址为 [http://localhost:5173](http://localhost:5173)，端口占用时 Vite 会另选端口。

首次打开默认为三阶训练模式。试着将正面最右一列向上拖动，再点「撤销」。也可以在「公式输入」中粘贴 `(R U R' U')6`，点「执行公式」观看 24 步后魔方回到执行前的局面。

## 练习模式

| 模式 | 视角 | 操作 |
| --- | --- | --- |
| 训练模式 | 固定视角，初始白顶绿前 | 拖动、按键、转动面板和公式输入，支持撤销、重做、打乱、重置 |
| 自由模式 | 拖动空白处环绕观察，滚轮或双指缩放 | 与训练模式相同。舞台获得焦点后可用方向键调整视角 |
| 计时挑战 | 固定视角，暂时隐藏反向视角 | 计时开始后可拖动或按键转层。普通转动面板、公式输入、撤销、重做和重置不可用 |

### 拖动与触屏

- 沿色块所在行或列拖动。松手确认 90° 转动，短距离滑动或拖回起点可取消。奇数阶的正中层单独转动，其他内层连同靠近的外层一起转动。
- 训练模式下从魔方轮廓外起滑可滚动页面。横屏宽度至少 560px、高度不超过 520px 时，左侧舞台保持可见，右侧可滚动查看工具和记录。
- 点击舞台右下角的「专注模式」放大魔方。按 `Esc` 或点击「退出专注模式」保留当前局面。宽度不超过 760px、高度至少 560px 的竖屏可在专注模式下使用屏幕转动键。
- 计时挑战仅在正式计时期间提供屏幕转动键。常规挑战面板在触摸为主的设备或宽度不超过 760px 的窗口中显示这些按键。可用层宽随阶数变化，所选层宽保持到再次切换。「逆时针」和「180°」只作用于下一次屏幕转动键。

### 键盘

| 按键 | 作用 |
| --- | --- |
| `R` `U` `F` | 所有阶数的右面、顶面、前面 |
| `L` `D` `B` | 三阶及以上的左面、底面、后面 |
| `M` `E` `S` | 三、五、七阶的正中层 |
| `;` `[` `-` | 分别绕 `y`、`x`、`z` 轴旋转整个魔方 |
| `Shift` 或 `Alt` 加转动键 | 分别反转或转 180° |
| 按住主键区的 `2` 或 `3` 再按面转键 | 四阶起可转双层，六阶起可转三层。可叠加 `Shift` 或 `Alt` |
| `Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y` | 撤销 / 重做 / 重做，支持用 `Cmd` 替代 `Ctrl` |
| `Ctrl+Enter` 或 `Cmd+Enter` | 在公式输入框中执行有效公式 |
| `Space` | 训练和自由模式打乱。挑战准备或结束时开启新一局，观察时提前计时 |
| `Esc` | 关闭弹窗或退出专注模式。普通训练和自由模式下重置魔方 |

输入框、下拉框和弹窗优先处理按键。按钮获得焦点时，空格用于激活该按钮。二阶的实体键盘只绑定三个面，普通转动面板仍可操作六个面。直接按字母键 `r` 转动右面，公式中的小写 `r` 则表示双层转动。

## 公式输入

正对所转的面看，`R` 表示右面顺时针转 90°，`R'` 为逆时针，`R2` 为半圈。公式区分大小写，`r` 等同于 `Rw`。`Rw` 从右侧同时转两层，`3Rw` 同时转三层。`x`、`y`、`z` 表示整体旋转。

下列各行可单独粘贴到对应阶数的公式框中。

```text
R U R' U'        // 所有阶数，四步转动
(R U R' U')6     // 所有阶数，回到执行前的局面
M E S            // 三、五、七阶，分别转动三个中层
Rw U2 Rw'        // 三阶及以上，双层转动
3Rw U 3Rw'       // 四阶及以上，三层转动
```

- 公式可用空格、换行或逗号分隔，支持 `//` 行注释和 `/* … */` 块注释。每组可重复 1 至 999 次，最多嵌套 32 层，展开后每条公式最多 4096 步。
- 公式中的宽层深度须小于阶数。转动面板和键盘的宽层上限是阶数的一半向下取整，因此三阶可以输入 `Rw`，但没有双层按键。
- 执行后可逐步撤销。清空「操作记录」只清除显示，保留撤销历史和本局解法。重置、重新打乱或换阶会清空当前历史。

## 打乱规则

Cubelab 按阶数随机生成练习用的转动序列。相邻两步不能同面，连续三步不能同轴。下表列出项目的默认参数，仅用于日常练习。

| 阶数 | 可见块数 | 可用面 | 每步可转层数 | 打乱步数 |
| --- | ---: | --- | --- | ---: |
| 2×2 | 8 | R U F | 1 | 11 |
| 3×3 | 26 | R L U D F B | 1 | 20 |
| 4×4 | 56 | R L U D F B | 1、2 | 45 |
| 5×5 | 98 | R L U D F B | 1、2 | 60 |
| 6×6 | 152 | R L U D F B | 1、2、3 | 80 |
| 7×7 | 218 | R L U D F B | 1、2、3 | 100 |

每次打乱都从还原状态开始。前段批量应用，只播放最后 10 步的转动动画。系统开启「减少动态效果」时跳过转动动画。完整打乱序列独立于操作记录，可从「当前打乱」复制。计时挑战中要等还原后才显示该序列。

## 计时与成绩

1. 在「计时挑战」中选择阶数，点「开始挑战」。打乱结束后进入 **15 秒观察期**，此时不能转动。
2. 倒计时结束自动开始计时，也可点「开始计时」提前结束观察。此时保留同一个打乱局面。
3. 每步转动完成后检查六个面。首次达到每面同色时自动停表，取消尚未执行的步骤，并保存本局成绩。
4. 计时中点「重新开始」需确认放弃本局。切换到其他模式会结束当前挑战，未完成的局不会记分。挑战准备或结束时可换阶。

成绩按阶数分别统计，可手动标记 `+2` 或 `DNF`、删除单局或清空本阶成绩。`+2` 给该局加两秒，`DNF` 不参与最佳成绩评选。Ao5 和 Ao12 分别取最近 5 局和 12 局，去掉最快和最慢各一局后求平均。一个 `DNF` 作为最慢成绩剔除，出现两个及以上 `DNF` 或局数不足时，平均值显示为 `—`。

### 本地保存

- `cubelab.v1` 保存模式、阶数、静音、反向视角和主题偏好。主题默认跟随系统，可在「练习设置」中切换浅色、深色与跟随系统。
- `cubelab.times.<puzzleId>.v1` 保存该阶最近 100 局的用时、开始时间、打乱、实际解法和罚时标记，例如 `cubelab.times.3x3.v1`。
- 数据存放在当前浏览器的 `localStorage` 中。刷新后魔方从还原状态开始，进行中的计时、公式草稿和撤销栈不会恢复。清除站点数据会移除偏好与成绩。

## 工程结构

项目使用 React 19、严格模式 TypeScript、Vite 7、Tailwind CSS 4 和 Three.js。版本范围见 [package.json](package.json)，具体版本见 [package-lock.json](package-lock.json)。

| 入口 | 职责 |
| --- | --- |
| [main.tsx](src/main.tsx) · [练习页](src/pages/practice/index.tsx) | 挂载应用，组织舞台、转动与公式面板、历史和成绩 |
| [共享组件](src/components/) · [主题接入](design-system/README.md) | 设置、快捷键、Radix 弹窗和逐科主题映射 |
| [输入](src/input/) · [动作总线](src/input/ActionBus.ts) | 将键盘、手势和界面动作交给应用处理 |
| [StoreProvider](src/store/StoreProvider.tsx) · [会话](src/store/session.ts) · [AppStore](src/store/AppStore.ts) | 通过 `useSyncExternalStore` 订阅快照，管理状态、队列、历史、偏好和[音效](src/audio/Sfx.ts) |
| [谜题接口](src/domain/puzzles/Puzzle.ts) · [领域逻辑](src/domain/) | 处理转动、解析、打乱、还原判断和历史栈，独立于 DOM 和 Three.js |
| [渲染器接口](src/render/PuzzleRenderer.ts) · [舞台](src/render/Stage.ts) | 主视角和反向视角共用场景与 WebGL 上下文，按需绘制 |
| [挑战控制器](src/challenge/ChallengeController.ts) · [成绩](src/challenge/Times.ts) | 控制观察、计时和完成状态，计算及保存成绩 |

拖动时渲染器先预览转角，松手确认后才向 `ActionBus` 提交动作。公式通过一个动作提交，各步分别加入渲染队列和历史记录。渲染器完成转动时通知 `AppStore` 更新逻辑状态。会话据此检测挑战是否完成，并在完成时写入成绩。

## 构建与预览

```bash
npm run build:local
npm run preview
```

构建先运行 `tsc --noEmit`，再由 Vite 输出到 `dist/`。仅检查类型可运行 `npm run typecheck`。部署到子路径时需指定对应的 `base`，例如 `npm run build -- --base=/mofang/`。

构建档案由 `APP_ENV=local|dev|prod` 选择，对应 `npm run build:local`、`npm run build:dev`、`npm run build:prod`。默认 `npm run build` 选择 dev，Vite 构建均生成静态产物。魔方是纯前端项目，无业务 API 地址。

## 测试

| 命令 | 用途 |
| --- | --- |
| `npm test` | 运行 Vitest 单元测试 |
| `npm run test:watch` | 开发时监听变更 |
| `npm run test:coverage` | 检查覆盖率门槛，并生成终端摘要和 `coverage/` 下的 HTML 报告 |
| `npm run test:e2e` | 运行 Chromium 浏览器测试，首次运行前执行 `npx playwright install chromium` |

[Playwright](playwright.config.ts) 会启动或复用 `http://localhost:5188` 的开发服务器，仅在失败时保存截图到 `test-results/`。运行前请确认该端口未被其他项目占用。

[CI](.github/workflows/ci.yml) 对指向 `master` 或 `main` 的推送和拉取请求运行单元测试与构建，也支持手动触发。覆盖率和浏览器测试需单独运行。只有推送到 `master` 并通过构建后，工作流才会按仓库名设置子路径，重新构建并部署到 GitHub Pages。

## 贡献与许可

开发流程和谜题扩展见[贡献指南](CONTRIBUTING.md)。项目采用 [MIT 许可](LICENSE)。shadcn/ui 组件的许可和逐科主题来源分别见[组件许可](design-system/LICENSE.md)和[主题接入说明](design-system/README.md)。

## 参考

[Three.js](https://threejs.org) · [WCA 记谱规则](https://www.worldcubeassociation.org/regulations/) · [Speedsolving Wiki](https://www.speedsolving.com/wiki/) · [csTimer](https://cstimer.net)
