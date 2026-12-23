# Cubelab 主题接入

Cubelab 采用逐科 / whzhuke 设计系统 **2.0.0** 的 shadcn/ui 主题，基准提交为 `61fd0d5ea357e0eb92de954eb28b44afd18f597c`。[来源清单](source-manifest.json)记录上游文件路径与哈希。安装、运行和构建只需要当前仓库和 npm 依赖。

页面布局、Provider 和共享组件的分工参考逐科用户中心 Web。Cubelab 保留自己的名称、立方体标志、单页入口和 Three.js 渲染器。整体架构见[工程结构](../../README.md#工程结构)。

## 主题如何生效

1. [index.html](../index.html) 在 `<html>` 上设置 `shadcn-scope`。[应用入口](../src/main.tsx)加载 [global.css](../src/global.css)，经 [colors.css](../src/theme/colors.css) 引入 [tokens.css](tokens.css)。
2. `tokens.css` 是上游 `preview/shadcn/tokens.css` 的完整快照。`colors.css` 用 `@theme inline` 映射 Tailwind CSS 4 语义变量，并定义 `dark` 变体。主色在浅色主题下为 `#007957`，深色主题下为 `#4fbc95`。前景、悬停、按下与焦点使用对应的语义变量。
3. [练习设置](../src/components/Preferences.tsx)提供浅色、深色和跟随系统三个选项。[useAppearance](../src/theme/useAppearance.ts) 将解析后的 `light` 或 `dark` 写入根元素的 `data-shadcn-theme`，正文和通过 Portal 挂载的弹窗继承同一套变量。
4. [舞台](../src/pages/practice/stage.css)使用 `global.css` 中的 `--canvas-wash`。浅色值 `#e6f7f8` 来自上游 `theme/cohesion-theme.json` 的 `brand.productAccents.light.cyan.wash`，深色使用 `var(--accent)`。舞台阴影、坐标轴和转层图解由项目维护。[魔方六面颜色](../src/render/puzzles/NxNCubeRenderer.ts)表示朝向，独立于界面主题。

## 组件与许可

[基础组件](../src/components/shadcn/)由上游 New York / Neutral 的 Button、Dialog、DropdownMenu 和 Textarea 适配而来，使用 React 19、全局 Tailwind 样式与独立的 Radix Dialog 和 DropdownMenu 包。「公式示例」使用操作菜单，选中后将公式填入编辑器并聚焦，取消时保留草稿。[LICENSE.md](LICENSE.md) 保留 shadcn/ui 的 MIT 许可。逐科设计系统本身未声明独立分发许可，对外分发时需核实适用授权。

## 更新上游版本

- 在目标提交核对来源清单中的所有文件。按 UTF-8 读取文本，将 CRLF 转为 LF，保留原有末尾换行后计算 SHA-256，并同步清单中的版本、提交号和哈希。
- 同步 `tokens.css` 和组件许可原文。清单中的组件哈希对应上游源码。本地组件包含适配逻辑，需逐项核对接口与样式差异。
- 检查 Tailwind 变量映射、舞台背景色与组件交互状态。浅色舞台的色值单独维护，替换快照后需对照上游主题文件复核。
- 运行[构建与预览](../../README.md#构建与预览)，在浅色、深色和跟随系统下检查正文、弹窗和键盘焦点，并确认魔方朝向仍可辨认。
