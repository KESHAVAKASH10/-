# Third-party notices

Exact installed dependency and transitive versions are recorded in `package-lock.json`. License copies are distributed in `public/licenses/`; run `node scripts/collect-licenses.mjs` after changing dependencies. This project installs packages rather than copying upstream applications. No upstream demonstration UI is included.

| Project / source | Pinned version | License / reused functionality |
| --- | --- | --- |
| [MediaPipe](https://github.com/google-ai-edge/mediapipe) | `@mediapipe/tasks-vision` 0.10.32 | Apache-2.0; actual PoseLandmarker inference and connection mapping, local WASM runtime. Copyright Google LLC. Preserve license/notices when distributing SDK/WASM. |
| [MediaPipe models](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker) | lite float16 version 1 | Apache-2.0 identified in official BlazePose GHUM 3D model card p2. Model URL/hash in `docs/models.md` and generated manifest. Local model file downloaded unchanged. |
| [MediaPipe samples](https://github.com/google-ai-edge/mediapipe-samples) | documentation inspected; no source copied | Apache-2.0 repository. API/capture patterns reviewed; sample application not imported. Official `pose.jpg` used only as an untracked local inference test fixture; its separate photo redistribution rights were not established, so it is excluded from Git. |
| [OneEuroFilter](https://github.com/casiez/OneEuroFilter) / [algorithm paper](https://gery.casiez.net/1euro/) | original TS implementation of 2012 algorithm | No upstream code copied or package installed because repository-level reuse permissions were not relied on. Algorithm: Casiez, Roussel, Vogel, CHI 2012. Uses elapsed-time low-pass and raw-signal derivative; original implementation tested here. |
| [OpenCV](https://github.com/opencv/opencv) | evaluated, not installed | Apache-2.0 for current upstream. Luminance, Laplacian variance and small homography solve implemented originally using typed arrays; OpenCV binary overhead unnecessary here. |
| [XState](https://github.com/statelyai/xstate) | evaluated, not installed | MIT. Small configuration interpreter is original, deterministic TypeScript; no state-machine source copied. |
| [ONNX Runtime](https://github.com/microsoft/onnxruntime) | evaluated, not installed | MIT. No heavyweight object model required for the optional red test marker. Future ONNX models need independent license checks. |
| [Vitest](https://github.com/vitest-dev/vitest) | 4.1.12 | MIT; deterministic unit/integration test runner. Copyright Vitest contributors. |
| [Vite](https://github.com/vitejs/vite) | 7.3.8 | MIT; developer server and production bundling. Copyright Vite contributors. |
| [Rollup WASM](https://github.com/rollup/rollup) | `@rollup/wasm-node` 4.71.1 via override | MIT; WASM parser/build path avoids blocked Windows native binary. Upstream bundled notices retained. |
| [TypeScript](https://github.com/microsoft/TypeScript) | 5.9.3 | Apache-2.0; strict type checking. Copyright Microsoft Corporation. |
| [tsx](https://github.com/privatenumber/tsx) | 4.23.16 | MIT; synthetic benchmark execution. |
| [Playwright](https://github.com/microsoft/playwright) | 1.66.1 | Apache-2.0; local headless browser smoke tests. Uses already installed Edge; no browser binary is bundled. |
| [Node type definitions](https://github.com/DefinitelyTyped/DefinitelyTyped) | `@types/node` 24.10.1 | MIT; development types. |

No model weights are modified. No warranties or accuracy guarantees are supplied by these notices. The public model and SDK must retain their Apache-2.0 license on deployment. Included dependency license files retain their upstream copyright statements. See `public/licenses/dependencies.json` for the installed tree's license metadata.
