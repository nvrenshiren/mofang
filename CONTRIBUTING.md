# 贡献指南

[English](#contributing-english)

## 本地开发

使用 pnpm 和支持 WebGL 2 的浏览器。Node.js 版本要求见[快速开始](README.md#快速开始)。以下命令从主仓库创建本地副本，使用个人 Fork 时请替换仓库地址。

```bash
git clone https://github.com/nvrenshiren/mofang.git
cd mofang
pnpm install --frozen-lockfile
pnpm dev
```

## 反馈与提交流程

- [报告问题](.github/ISSUE_TEMPLATE/bug_report.yml)时提供阶数、模式、复现步骤、预期和实际表现、浏览器版本与操作系统。交互问题请注明使用鼠标、键盘还是触屏。可以附上控制台错误、截图或录屏。
- [建议功能](.github/ISSUE_TEMPLATE/feature_request.yml)时说明使用场景、遇到的困难与期望方案，也可以描述现有替代方案。

1. 从最新的 `master` 建短期分支，例如 `feat/turn-history`、`fix/touch-cancel`、`ci/pages`。紧急修复从同一基线建 `hotfix/…`，走相同检查。外部贡献者在 Fork 中创建分支。
2. 按行为变化补充用例，运行 `pnpm db:generate`、`pnpm typecheck`、`pnpm test`。涉及界面、交互或发布时，按[测试说明](README.md#测试)验证浏览器和 Pages 产物。不要提交本机环境文件、凭据、浏览器数据或构建目录。
3. 提交消息遵循 [Conventional Commits](https://www.conventionalcommits.org/)。向 `master` 提交 PR，按 [PR 模板](.github/pull_request_template.md)记录变更、已测范围和风险。触屏验证注明设备或模拟方式。等待最新提交的 `Build and test` 通过并完成评审后合并。

### 发布与回退

- 合并后核对 `master` 上的提交和 `Deploy to GitHub Pages` 结果。打开[已发布的练习站](https://nvrenshiren.github.io/mofang/)，检查资源、转层、刷新后阶数与成绩，并确认设置里没有账号入口。后台、API 和数据库不随 Pages 发布。
- 检查失败时先修复失败项。已发布版本出现回归时，从最新 `master` 创建修复分支。对普通提交使用 `git revert <sha>`。若是合并提交，确认第一父提交为合并前的 `master` 后再用 `git revert -m 1 <sha>`。通过 PR 重新验证、合并并复查站点。涉及存储格式的回退需验证新版数据仍可读取。

## 代码组织

- 使用严格模式 TypeScript，禁止使用 `any`。类型和标识符使用英文，可用中文注释解释原因。
- 谜题规则和历史计算放在 [domain](web/src/domain/)，保持状态不可变。由[会话](web/src/store/session.ts)协调应用状态、音效和持久化。页面通过 [StoreProvider](web/src/store/StoreProvider.tsx) 订阅状态并派发动作。
- 页面布局与练习工具放在 [practice](web/src/pages/practice/)，通用组件放在 [components](web/src/components/)。主题和上游组件适配见[主题接入说明](web/design-system/README.md)。

### 扩展谜题

增加立方体阶数时，按下列路径检查相互依赖的实现。

1. 在 [Puzzle.ts](web/src/domain/puzzles/Puzzle.ts) 扩展 `PuzzleId`，在 [NxNCube.ts](web/src/domain/puzzles/nxn/NxNCube.ts) 补齐 ID 和打乱长度，在[注册表](web/src/domain/puzzles/registry.ts)加入阶数。同步检查 [NxNScramble.ts](web/src/domain/puzzles/nxn/NxNScramble.ts) 中的默认步数和层宽。
2. 核对[公式解析](web/src/domain/puzzles/nxn/NxNParser.ts)、[示例](web/src/pages/practice/examples.ts)、[键盘](web/src/input/Keyboard.ts)、[转动面板](web/src/pages/practice/MovePanel.tsx)、[触屏按键](web/src/pages/practice/TouchKeys.tsx)和[拖动选层](web/src/render/puzzles/CubeDrag.ts)。现有宽层快捷键和面板最多支持三层。
3. [谜题契约测试](web/src/domain/puzzles/puzzle.contract.test.ts)和[浏览器切换用例](e2e/puzzles.spec.ts)读取注册表。检查 [NxN](web/src/domain/puzzles/nxn/NxN.test.ts)、[键盘](web/src/input/Keyboard.test.ts)和[拖动](web/src/render/puzzles/CubeDrag.test.ts)中显式列出的阶数，按实际风险补充覆盖。

新增其他类型的谜题时，需要实现 `Puzzle<S, M>` 和 [PuzzleRenderer](web/src/render/PuzzleRenderer.ts)，并调整注册表的阶数假设。[渲染器工厂](web/src/render/createRenderer.ts)目前直接创建 `NxNCubeRenderer`，[手势处理](web/src/input/CubeGestures.ts)也检查该类型。还需核对键位、面板、[偏好恢复](web/src/store/persistence.ts)和[成绩存储](web/src/challenge/Times.ts)是否适配新谜题。

## 协作与许可

请遵守 [Contributor Covenant 2.1](https://www.contributor-covenant.org/version/2/1/code_of_conduct/)，讨论时聚焦问题本身。提交贡献即表示同意按项目的 [MIT 许可](LICENSE)授权该贡献。

---

# Contributing (English)

## Local development

Use pnpm and a browser with WebGL 2. Check the [quick start](README.en.md#quick-start) for Node.js requirements. Substitute your fork's URL when working from a fork.

```bash
git clone https://github.com/nvrenshiren/mofang.git
cd mofang
pnpm install --frozen-lockfile
pnpm dev
```

## Issues and pull requests

- [Report a bug](.github/ISSUE_TEMPLATE/bug_report.yml) with the size, mode, steps, expected and actual behavior, browser version and OS. Specify the input device for interaction issues. Console errors, screenshots and recordings are welcome.
- [Request a feature](.github/ISSUE_TEMPLATE/feature_request.yml) by describing your use case, the problem and a proposed solution. Mention workarounds if relevant.

1. Start a short-lived branch from the latest `master`, for example `feat/turn-history`, `fix/touch-cancel` or `ci/pages`. Urgent fixes use `hotfix/…` from the same base with the same checks. External contributors work on a fork.
2. Cover changed behavior and run `pnpm db:generate`, `pnpm typecheck` and `pnpm test`. For UI, input or delivery changes, follow the [browser and Pages checks](README.en.md#testing). Keep local environment files, credentials, browser data and build output out of commits.
3. Follow [Conventional Commits](https://www.conventionalcommits.org/). Open a PR against `master` using the [PR template](.github/pull_request_template.md). Document changes, coverage and risks. Identify the device or emulator used for touch checks. Merge after review and a successful `Build and test` check on the latest revision.

### Deployment and rollback

- After merging, check the commit on `master` and the `Deploy to GitHub Pages` result. Verify assets, turns, puzzle size and saved results after reload on the [live site](https://nvrenshiren.github.io/mofang/). Confirm that settings contain no account controls. Admin, API and database deployments are separate.
- Fix failing checks before merging. For a live regression, start a fix branch from the latest `master`. Use `git revert <sha>` for a regular commit. For a merge, verify that the first parent is the pre-merge `master` before using `git revert -m 1 <sha>`. Validate the revert in a PR, merge and verify the site again. Check that a rollback can read results saved by the newer version.

## Code organization

- Use strict TypeScript without `any`. Write types and identifiers in English. Chinese comments are welcome.
- Keep puzzle rules and history operations in [domain](web/src/domain/) with immutable state. The [session](web/src/store/session.ts) coordinates state, audio and persistence. Pages subscribe and dispatch actions through [StoreProvider](web/src/store/StoreProvider.tsx).
- Keep layout and practice tools in [practice](web/src/pages/practice/) and reusable UI in [components](web/src/components/). See [theme integration](web/design-system/README.md) for upstream component adaptations.

### Extending puzzles

For a new cube size, check the following dependencies.

1. Extend `PuzzleId` in [Puzzle.ts](web/src/domain/puzzles/Puzzle.ts), add the ID and scramble length in [NxNCube.ts](web/src/domain/puzzles/nxn/NxNCube.ts), then add the size to the [registry](web/src/domain/puzzles/registry.ts). Check default lengths and widths in [NxNScramble.ts](web/src/domain/puzzles/nxn/NxNScramble.ts).
2. Review the [parser](web/src/domain/puzzles/nxn/NxNParser.ts), [examples](web/src/pages/practice/examples.ts), [keyboard](web/src/input/Keyboard.ts), [move panel](web/src/pages/practice/MovePanel.tsx), [touch keys](web/src/pages/practice/TouchKeys.tsx) and [drag selection](web/src/render/puzzles/CubeDrag.ts). Wide-turn shortcuts and panel tabs currently support up to three layers.
3. [Contract tests](web/src/domain/puzzles/puzzle.contract.test.ts) and [browser switching tests](e2e/puzzles.spec.ts) read the registry. Review explicit sizes in the [NxN](web/src/domain/puzzles/nxn/NxN.test.ts), [keyboard](web/src/input/Keyboard.test.ts) and [drag](web/src/render/puzzles/CubeDrag.test.ts) tests and cover any new behavior.

For another puzzle family, implement `Puzzle<S, M>` and [PuzzleRenderer](web/src/render/PuzzleRenderer.ts) and revisit the registry's cube-size assumptions. The [renderer factory](web/src/render/createRenderer.ts) constructs `NxNCubeRenderer` directly and [gestures](web/src/input/CubeGestures.ts) check that type. Review key bindings, panels, [preference loading](web/src/store/persistence.ts) and [result storage](web/src/challenge/Times.ts) for compatibility.

## Conduct and license

Follow the [Contributor Covenant 2.1](https://www.contributor-covenant.org/version/2/1/code_of_conduct/). Keep feedback focused on the work. By contributing, you agree to license your contribution under the project's [MIT license](LICENSE).
