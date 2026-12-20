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

Use a browser with **WebGL 2**. For development, use npm and a Node.js version supported by the Vite release in the lockfile. Use Node.js 20.x from 20.19.0 onward, or 22.12.0 or later.

Run these commands from the repository root.

```bash
npm ci
npm run dev
```

Open the URL printed in the terminal. Vite defaults to [http://localhost:5173](http://localhost:5173) and picks another port if necessary.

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

Cubelab uses React 19, strict TypeScript, Vite 7, Tailwind CSS 4 and Three.js. See [package.json](package.json) for version ranges and [package-lock.json](package-lock.json) for resolved versions.

| Entry point | Responsibility |
| --- | --- |
| [main.tsx](src/main.tsx) · [Practice page](src/pages/practice/index.tsx) | Mount the app and compose the stage, move panel, editor, history and results |
| [Shared components](src/components/) · [Theme integration](design-system/README.md) | Settings, shortcuts, Radix dialogs and whzhuke theme mapping |
| [Input](src/input/) · [ActionBus](src/input/ActionBus.ts) | Route keyboard, gesture and UI actions |
| [StoreProvider](src/store/StoreProvider.tsx) · [Session](src/store/session.ts) · [AppStore](src/store/AppStore.ts) | Subscribe to snapshots with `useSyncExternalStore` and coordinate state, queued moves, history, preferences and [sound](src/audio/Sfx.ts) |
| [Puzzle interface](src/domain/puzzles/Puzzle.ts) · [Domain](src/domain/) | Moves, parsing, scrambles, solved checks and history, independent of the DOM and Three.js |
| [Renderer interface](src/render/PuzzleRenderer.ts) · [Stage](src/render/Stage.ts) | Render the main and rear views on demand using one scene and WebGL context |
| [Challenge controller](src/challenge/ChallengeController.ts) · [Results](src/challenge/Times.ts) | Manage inspection, timing, completion, statistics and result storage |

The renderer previews a drag before release commits a turn through `ActionBus`. The editor submits an algorithm as one action. `AppStore` records the individual moves in the history and queues them for rendering. When a turn completes, the renderer notifies `AppStore` to update the logical state. The session checks for a completed challenge and saves the result.

## Build and preview

```bash
npm run build
npm run preview
```

The build runs `tsc --noEmit` and then writes the Vite bundle to `dist/`. Run `npm run typecheck` for type checking alone. Set the base path when deploying under a subdirectory, for example `npm run build -- --base=/mofang/`.

## Testing

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Vitest unit suite |
| `npm run test:watch` | Rerun tests on changes |
| `npm run test:coverage` | Check coverage thresholds and produce a terminal summary and HTML report under `coverage/` |
| `npm run test:e2e` | Run Chromium tests. Install the browser first with `npx playwright install chromium` |

[Playwright](playwright.config.ts) starts or reuses a development server at `http://localhost:5188`. Make sure the port is free or serving this project. Only failed tests produce screenshots in `test-results/`.

[CI](.github/workflows/ci.yml) runs unit tests and the build on pushes and pull requests targeting `master` or `main`, and on manual dispatch. Run coverage and browser tests separately. Only a successful push build on `master` triggers a second build with the repository name as the base path and a deployment to GitHub Pages.

## Contributing and license

See the [contribution guide](CONTRIBUTING.md#contributing-english) for development and puzzle extensions. Cubelab uses the [MIT license](LICENSE). See the [component license](design-system/LICENSE.md) for shadcn/ui and the [theme notes](design-system/README.md) for whzhuke sources.

## References

[Three.js](https://threejs.org) · [WCA notation](https://www.worldcubeassociation.org/regulations/) · [Speedsolving Wiki](https://www.speedsolving.com/wiki/) · [csTimer](https://cstimer.net)
