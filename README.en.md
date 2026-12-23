<div align="center">

# Cubelab · 魔方实验室

Practise on 2×2 through 7×7 cubes in your browser. Use a mouse, touchscreen or keyboard, watch an algorithm from two angles and time your solves.

[![CI](https://github.com/nvrenshiren/mofang/actions/workflows/ci.yml/badge.svg)](https://github.com/nvrenshiren/mofang/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

[中文](./README.md) · **English**

**[Try Cubelab online](https://nvrenshiren.github.io/mofang/)** · [Run locally](#quick-start)

</div>

Maintained by **Cubelab Contributors** under the [MIT license](LICENSE). The online app requires WebGL 2 and saves your times in the current browser.

<p align="center">
  <img src="./screenshot.jpg" alt="3×3 training mode with the cube and history on the left and the move panel and algorithm editor on the right" width="900">
</p>

## Quick start

Use a browser with **WebGL 2**. Use Node.js 24+ and pnpm 11.6.

Run these commands from the repository root.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

`pnpm dev` runs the [practice site](http://127.0.0.1:4179) alone. For static practice, set `WEB_ACCOUNT=false`. To enable account access in Settings, [configure the API and admin app](docs/architecture/README.md) and use `pnpm start:local`.

The interface is in Chinese. On your first visit, Cubelab opens a 3×3 in training mode. Drag the rightmost column of the front face upward, then click **撤销** (Undo). Or paste `(R U R' U')6` into **公式输入** and click **执行公式** to watch the cube return to its starting position after 24 moves.

## Practice modes

| Mode | Camera | Controls |
| --- | --- | --- |
| Training (训练模式) | Fixed, initially white on top and green in front | Drag, use the keyboard or move panel, run algorithms, undo, redo, scramble and reset |
| Free (自由模式) | Drag empty space to orbit. Use the wheel or pinch to zoom | Same controls as training. Focus the stage to orbit with the arrow keys |
| Timed challenge (计时挑战) | Fixed, with the rear view temporarily hidden | Drag or press keys once the timer starts. The regular move panel, editor, undo, redo and reset are unavailable |

### Dragging and touch

- Drag along a row or column of stickers. Release for a quarter turn. A short drag or a return to the starting point cancels the turn. The middle slice on an odd cube turns alone. Other inner layers turn together with the layers up to the nearest outer face.
- In training mode, swipe outside the cube to scroll. On landscape screens at least 560 px wide and at most 520 px tall, the stage stays on the left while the tools and history scroll on the right.
- Click **专注模式** in the lower right of the stage to enlarge the cube. Press `Esc` or click **退出专注模式** to leave without losing your position. Focus mode provides on-screen keys on portrait screens up to 760 px wide and at least 560 px tall.
- In a challenge, on-screen keys appear only while the timer is running. The regular challenge panel shows them on devices with a coarse pointer or a viewport up to 760 px wide. The selected layer width stays active. Inverse and half-turn modifiers apply to the next on-screen move only.

### Keyboard

| Keys | Action |
| --- | --- |
| `R` `U` `F` | Right, upper and front faces on every size |
| `L` `D` `B` | Left, lower and back faces from 3×3 upward |
| `M` `E` `S` | Middle slices on 3×3, 5×5 and 7×7 |
| `;` `[` `-` | Rotate the whole cube around `y`, `x` and `z`, respectively |
| `Shift` or `Alt` with a move key | Inverse or half turn, respectively |
| Hold `2` or `3` on the number row and press a face key | Two layers from 4×4 upward, three from 6×6 upward. Combine with `Shift` or `Alt` |
| `Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y` | Undo / redo / redo. `Cmd` also works in place of `Ctrl` |
| `Ctrl+Enter` or `Cmd+Enter` | Run a valid algorithm in the editor |
| `Space` | Scramble in training or free mode. Start a new challenge when idle or finished, or end inspection early |
| `Esc` | Close a dialog or exit focus mode. Otherwise, reset the cube in training or free mode |

Text fields, dropdowns and dialogs take priority over game shortcuts. Space activates a focused button. The 2×2 keyboard layout has three face keys. All six faces are available in the regular move panel. Pressing the `r` key turns the right face. Typing `r` in the editor specifies a two-layer turn.

## Algorithm editor

Looking directly at the right face, `R` means a clockwise quarter turn, `R'` a counterclockwise turn and `R2` a half turn. Notation is case-sensitive. Lowercase `r` is shorthand for `Rw`, a turn of the two rightmost layers. `3Rw` turns three layers. Use `x`, `y` and `z` for whole-cube rotations.

Paste any one of these lines into the editor on a compatible cube.

```text
R U R' U'        // Any size, four moves
(R U R' U')6     // Any size, returns to the starting position
M E S            // 3×3, 5×5 and 7×7, three middle slices
Rw U2 Rw'        // 3×3 and up, two-layer turns
3Rw U 3Rw'       // 4×4 and up, three-layer turns
```

- Separate moves with spaces, newlines or commas. The parser accepts `//` line comments and `/* … */` block comments. A group can repeat 1–999 times. Algorithms can nest up to 32 levels and expand to at most 4,096 moves.
- A wide turn in the editor must use fewer layers than the size of the cube. The panel and keyboard limit wide turns to half the size rounded down. For example, a 3×3 accepts `Rw` in the editor and has no two-layer key.
- Undo works one move at a time. Clearing the visible move log (**操作记录**) preserves undo history and the solution for the current attempt. Resetting, scrambling or changing size clears the history.

## Scrambles

Cubelab generates random move sequences. Consecutive moves cannot use the same face, and three successive moves cannot share an axis. The defaults below are for practice only.

| Size | Visible cubies | Faces | Layers per move | Moves |
| --- | ---: | --- | --- | ---: |
| 2×2 | 8 | R U F | 1 | 11 |
| 3×3 | 26 | R L U D F B | 1 | 20 |
| 4×4 | 56 | R L U D F B | 1, 2 | 45 |
| 5×5 | 98 | R L U D F B | 1, 2 | 60 |
| 6×6 | 152 | R L U D F B | 1, 2, 3 | 80 |
| 7×7 | 218 | R L U D F B | 1, 2, 3 | 100 |

Each scramble starts from a solved cube. Cubelab applies the first part in a batch and animates the last 10 moves. The system's reduced motion setting skips turn animations. The full sequence is kept separately from the move log. Copy it from **当前打乱**. In a challenge, it appears only after the solve.

## Timing and results

1. Choose a size in **计时挑战** and click **开始挑战**. A **15-second inspection** starts after the scramble finishes. Turns are locked during inspection.
2. The timer starts when inspection ends. Click **开始计时** to start early with the same scramble.
3. After each completed move, Cubelab checks whether every face has a single color. The first solved position stops the timer, cancels pending moves and saves the result.
4. Restarting during a solve (**重新开始**) requires confirmation. Leaving challenge mode ends the attempt. Unfinished attempts produce no result. Change size when the challenge is idle or finished.

Results are grouped by size. You can apply `+2` or `DNF`, delete one result or clear the current size. `+2` adds two seconds. A `DNF` cannot be a personal best. Ao5 and Ao12 use the latest 5 or 12 results, dropping the fastest and slowest before averaging. One `DNF` counts as the slowest. Two or more DNFs or too few results produce `—`.

### Local storage

- `cubelab.v1` stores the mode, size, mute setting, rear view and theme. The theme follows the system by default. Open **练习设置** to select light, dark or system.
- `cubelab.times.<puzzleId>.v1` holds the last 100 results per size, including elapsed time, start timestamp, scramble, solution moves and penalty. For example, 3×3 results use `cubelab.times.3x3.v1`.
- Data lives in the current browser's `localStorage`. Reloading starts with a solved cube and discards the running timer, editor draft and undo history. Clearing site data removes preferences and results.

## Architecture

Cubelab uses React 19, strict TypeScript, Vite 7, Tailwind CSS 4 and Three.js. See [package.json](web/package.json) for version ranges and [pnpm-lock.yaml](pnpm-lock.yaml) for resolved versions.

| Entry point | Responsibility |
| --- | --- |
| [main.tsx](web/src/main.tsx) · [Practice page](web/src/pages/practice/index.tsx) | Mount the app and compose the stage, move panel, editor, history and results |
| [Shared components](web/src/components/) · [Theme integration](web/design-system/README.md) | Settings, shortcuts, Radix dialogs and whzhuke theme mapping |
| [Input](web/src/input/) · [ActionBus](web/src/input/ActionBus.ts) | Route keyboard, gesture and UI actions |
| [StoreProvider](web/src/store/StoreProvider.tsx) · [Session](web/src/store/session.ts) · [AppStore](web/src/store/AppStore.ts) | Subscribe to snapshots with `useSyncExternalStore` and coordinate state, queued moves, history, preferences and [sound](web/src/audio/Sfx.ts) |
| [Puzzle interface](web/src/domain/puzzles/Puzzle.ts) · [Domain](web/src/domain/) | Moves, parsing, scrambles, solved checks and history, independent of the DOM and Three.js |
| [Renderer interface](web/src/render/PuzzleRenderer.ts) · [Stage](web/src/render/Stage.ts) | Render the main and rear views on demand using one scene and WebGL context |
| [Challenge controller](web/src/challenge/ChallengeController.ts) · [Results](web/src/challenge/Times.ts) | Manage inspection, timing, completion, statistics and result storage |

The renderer previews a drag before release commits a turn through `ActionBus`. The editor submits an algorithm as one action. `AppStore` records the individual moves in the history and queues them for rendering. When a turn completes, the renderer notifies `AppStore` to update the logical state. The session checks for a completed challenge and saves the result.

## Build and preview

```bash
pnpm db:generate
pnpm typecheck
pnpm build:local
pnpm preview
```

The root build includes Web, admin and the API. `pnpm preview` rebuilds only Web and connects directly to the configured API.

`pnpm build:pages` builds the standalone site for `/mofang/` with `WEB_ACCOUNT=false` in production mode. It replaces only `out/pages/` and leaves the local preview in `web/dist/` intact.

## Testing

| Command | Purpose |
| --- | --- |
| `pnpm test` | Run the Web and service tests |
| `pnpm test:watch` | Rerun tests on changes |
| `pnpm test:coverage` | Check Web coverage thresholds and produce a terminal summary and HTML report under `web/coverage/` |
| `pnpm test:e2e` | Run Chromium tests. Install the browser first with `pnpm exec playwright install chromium` |

[Playwright](playwright.config.ts) requires a free port at `127.0.0.1:5189`. It starts the dev server by default. To preview the built site, run `pnpm build:pages` followed by `PLAYWRIGHT_PAGES=1 pnpm test:e2e`. In PowerShell, set `$env:PLAYWRIGHT_PAGES = '1'` before the test and run `Remove-Item Env:PLAYWRIGHT_PAGES` afterward. Failure screenshots are stored in `test-results/`.

### GitHub Actions and Pages

[CI](.github/workflows/ci.yml) runs on branch pushes, pull requests targeting `master` and manual dispatch. It checks types, Web coverage, service tests and production builds for Web, admin and service. Chromium tests the static site under `/mofang/`, including gestures, layout, existing results and account isolation. Live sign-in testing requires a separate [isolated environment](docs/architecture/README.md).

Only a successful push to `master` in `nvrenshiren/mofang` uploads `out/pages/` and deploys that same artifact through the `github-pages` environment. PRs, other branches and manual runs only validate. See the [contribution guide](CONTRIBUTING.md#issues-and-pull-requests) for branches, verification and rollback.

## Contributing and license

See the [contribution guide](CONTRIBUTING.md#contributing-english) for development and puzzle extensions. Cubelab uses the [MIT license](LICENSE). See the [component license](web/design-system/LICENSE.md) for shadcn/ui and the [theme notes](web/design-system/README.md) for whzhuke sources.

## References

[Three.js](https://threejs.org) · [WCA notation](https://www.worldcubeassociation.org/regulations/) · [Speedsolving Wiki](https://www.speedsolving.com/wiki/) · [csTimer](https://cstimer.net)
