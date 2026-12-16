# 贡献指南

[English](#contributing-english)

## 本地开发

使用 npm 和支持 WebGL 2 的浏览器。Node.js 版本要求见[快速开始](README.md#快速开始)。以下命令从主仓库创建本地副本，使用个人 Fork 时请替换仓库地址。

```bash
git clone https://github.com/nvrenshiren/mofang.git
cd mofang
npm ci
npm run dev
```

## 反馈与提交流程

- [报告问题](.github/ISSUE_TEMPLATE/bug_report.yml)时提供阶数、模式、复现步骤、预期和实际表现、浏览器版本与操作系统。交互问题请注明使用鼠标、键盘还是触屏。可以附上控制台错误、截图或录屏。
- [建议功能](.github/ISSUE_TEMPLATE/feature_request.yml)时说明使用场景、遇到的困难与期望方案，也可以描述现有替代方案。

1. 从 Fork 创建分支，例如 `feat/your-feature` 或 `fix/bug-name`。每次改动聚焦一个目的。
2. 按行为变化补充回归用例，优先复用现有场景。运行 `npm test` 和 `npm run build`，构建已包含类型检查。涉及界面、渲染或交互时，再运行[浏览器测试](README.md#测试)。触屏改动请说明验证过的设备或模拟环境。
3. 提交消息遵循 [Conventional Commits](https://www.conventionalcommits.org/)，常用类型有 `feat`、`fix`、`docs`、`test`、`refactor`、`chore` 和 `ci`。
4. 推送分支并按 [PR 模板](.github/pull_request_template.md)说明改动原因、验证结果和未覆盖范围。若更改偏好或成绩格式，说明已有浏览器数据如何处理。

## 代码组织

- 使用严格模式 TypeScript，禁止使用 `any`。类型和标识符使用英文，可用中文注释解释原因。
- 谜题规则和历史计算放在 [domain](src/domain/)，保持状态不可变。由[会话](src/store/session.ts)协调应用状态、音效和持久化。页面通过 [StoreProvider](src/store/StoreProvider.tsx) 订阅状态并派发动作。
- 页面布局与练习工具放在 [practice](src/pages/practice/)，通用组件放在 [components](src/components/)。主题和上游组件适配见[主题接入说明](design-system/README.md)。

### 扩展谜题

增加立方体阶数时，按下列路径检查相互依赖的实现。

1. 在 [Puzzle.ts](src/domain/puzzles/Puzzle.ts) 扩展 `PuzzleId`，在 [NxNCube.ts](src/domain/puzzles/nxn/NxNCube.ts) 补齐 ID 和打乱长度，在[注册表](src/domain/puzzles/registry.ts)加入阶数。同步检查 [NxNScramble.ts](src/domain/puzzles/nxn/NxNScramble.ts) 中的默认步数和层宽。
2. 核对[公式解析](src/domain/puzzles/nxn/NxNParser.ts)、[示例](src/pages/practice/examples.ts)、[键盘](src/input/Keyboard.ts)、[转动面板](src/pages/practice/MovePanel.tsx)、[触屏按键](src/pages/practice/TouchKeys.tsx)和[拖动选层](src/render/puzzles/CubeDrag.ts)。现有宽层快捷键和面板最多支持三层。
3. [谜题契约测试](src/domain/puzzles/puzzle.contract.test.ts)和[浏览器切换用例](e2e/puzzles.spec.ts)读取注册表。检查 [NxN](src/domain/puzzles/nxn/NxN.test.ts)、[键盘](src/input/Keyboard.test.ts)和[拖动](src/render/puzzles/CubeDrag.test.ts)中显式列出的阶数，按实际风险补充覆盖。

新增其他类型的谜题时，需要实现 `Puzzle<S, M>` 和 [PuzzleRenderer](src/render/PuzzleRenderer.ts)，并调整注册表的阶数假设。[渲染器工厂](src/render/createRenderer.ts)目前直接创建 `NxNCubeRenderer`，[手势处理](src/input/CubeGestures.ts)也检查该类型。还需核对键位、面板、[偏好恢复](src/store/persistence.ts)和[成绩存储](src/challenge/Times.ts)是否适配新谜题。

## 协作与许可

请遵守 [Contributor Covenant 2.1](https://www.contributor-covenant.org/version/2/1/code_of_conduct/)，讨论时聚焦问题本身。提交贡献即表示同意按项目的 [MIT 许可](LICENSE)授权该贡献。

---

# Contributing (English)

## Local development

Use npm and a browser with WebGL 2. Check the [quick start](README.en.md#quick-start) for Node.js requirements. Substitute your fork's URL when working from a fork.

```bash
git clone https://github.com/nvrenshiren/mofang.git
cd mofang
npm ci
npm run dev
```

## Issues and pull requests

- [Report a bug](.github/ISSUE_TEMPLATE/bug_report.yml) with the size, mode, steps, expected and actual behavior, browser version and OS. Specify the input device for interaction issues. Console errors, screenshots and recordings are welcome.
- [Request a feature](.github/ISSUE_TEMPLATE/feature_request.yml) by describing your use case, the problem and a proposed solution. Mention workarounds if relevant.

1. Create a focused branch on your fork, such as `feat/your-feature` or `fix/bug-name`.
2. Cover changed behavior, reusing existing scenarios where possible. Run `npm test` and `npm run build`. The build includes type checking. For UI, rendering or input changes, run the [browser tests](README.en.md#testing) too. Identify the devices or emulators used for touch checks.
3. Follow [Conventional Commits](https://www.conventionalcommits.org/). Common types include `feat`, `fix`, `docs`, `test`, `refactor`, `chore` and `ci`.
4. Push the branch and use the [PR template](.github/pull_request_template.md) to explain the change, results and gaps. Describe how changes to preferences or results affect existing browser data.

## Code organization

- Use strict TypeScript without `any`. Write types and identifiers in English. Chinese comments are welcome.
- Keep puzzle rules and history operations in [domain](src/domain/) with immutable state. The [session](src/store/session.ts) coordinates state, audio and persistence. Pages subscribe and dispatch actions through [StoreProvider](src/store/StoreProvider.tsx).
- Keep layout and practice tools in [practice](src/pages/practice/) and reusable UI in [components](src/components/). See [theme integration](design-system/README.md) for upstream component adaptations.

### Extending puzzles

For a new cube size, check the following dependencies.

1. Extend `PuzzleId` in [Puzzle.ts](src/domain/puzzles/Puzzle.ts), add the ID and scramble length in [NxNCube.ts](src/domain/puzzles/nxn/NxNCube.ts), then add the size to the [registry](src/domain/puzzles/registry.ts). Check default lengths and widths in [NxNScramble.ts](src/domain/puzzles/nxn/NxNScramble.ts).
2. Review the [parser](src/domain/puzzles/nxn/NxNParser.ts), [examples](src/pages/practice/examples.ts), [keyboard](src/input/Keyboard.ts), [move panel](src/pages/practice/MovePanel.tsx), [touch keys](src/pages/practice/TouchKeys.tsx) and [drag selection](src/render/puzzles/CubeDrag.ts). Wide-turn shortcuts and panel tabs currently support up to three layers.
3. [Contract tests](src/domain/puzzles/puzzle.contract.test.ts) and [browser switching tests](e2e/puzzles.spec.ts) read the registry. Review explicit sizes in the [NxN](src/domain/puzzles/nxn/NxN.test.ts), [keyboard](src/input/Keyboard.test.ts) and [drag](src/render/puzzles/CubeDrag.test.ts) tests and cover any new behavior.

For another puzzle family, implement `Puzzle<S, M>` and [PuzzleRenderer](src/render/PuzzleRenderer.ts) and revisit the registry's cube-size assumptions. The [renderer factory](src/render/createRenderer.ts) constructs `NxNCubeRenderer` directly and [gestures](src/input/CubeGestures.ts) check that type. Review key bindings, panels, [preference loading](src/store/persistence.ts) and [result storage](src/challenge/Times.ts) for compatibility.

## Conduct and license

Follow the [Contributor Covenant 2.1](https://www.contributor-covenant.org/version/2/1/code_of_conduct/). Keep feedback focused on the work. By contributing, you agree to license your contribution under the project's [MIT license](LICENSE).
