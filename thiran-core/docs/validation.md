# Verification and limits

Local checks use Node 24.19.0 / Windows x64. See `benchmarks/results/synthetic.json` for CPU, dependency versions and measured algorithm results. `npm test` runs deterministic geometry, filtering, missing evidence, metadata/replay, protocol, confidence, calibration, cleanup, worker lifecycle, and integrated pipeline tests. These fixtures establish code behavior, not sports measurement accuracy.

Browser checks use installed Edge 159 headless:

| Check | Actual evidence |
| --- | --- |
| Real model image inference | `browser-smoke-result.json`: official pose test image yields 33 landmarks. |
| Recorded-video decoding/inference | Same report: locally generated static WebM sampled sequentially. The decoded timestamp and first-frame fixes now support actual full-pipeline video inference; see engine-video-smoke-result.json. This does not validate real sports action counting. |
| Live capture integration | `live-smoke-result.json`: canvas-backed simulated camera stream through actual engine inference. Tracks end on stop. Physical camera was not used. |
| UI end-to-end fixtures | `ui-smoke-result.json`: complete valid cycle counts one, missing wrist and frame gap count zero, no page errors. |
| Worker compatibility | Classic worker initialization and real lite/full inference succeeded. The earlier module-worker failure was fixed; main-thread fallback remains available. See `full-model-smoke-result.json`. |

Browser scripts require a local server on `http://127.0.0.1:5174`, a locally downloaded `/models/pose-test.jpg`, and installed Edge at the path configured in each script. The local test photo is excluded from Git because separate redistribution rights were not verified. The standard UI samples need no photo, model or camera. Their generated observations are explicitly labeled. Test scripts never open the user's physical camera; the live smoke script supplies a simulated stream.

```powershell
npm run dev -- --port 5174
# separate terminal, with local test photo present:
node scripts/browser-smoke.mjs
node scripts/live-smoke.mjs
node scripts/ui-smoke.mjs
```

The demo runtime automatically returns to READY after each accepted cycle. Continued straight-arm observations can begin evidence for the next cycle; stopping then records that next partial sequence as INCOMPLETE while retaining the completed count. Receipts distinguish these events.

Not verified: physical live camera/device permissions, real annotated sports recordings, mobile battery/thermal endurance, other browsers/codecs, general camera-motion or automatic viewpoint classification, independently calibrated numerical accuracy, ball speed/contact, or absolute 3D. Capture FPS is an estimate from presented-frame metadata when supported. Offline frames use decoded presentation timestamps through video-frame callbacks where supported. Repeated decoded frames are discarded. Without verified timing, timing-sensitive results abstain. This is not extraction of every encoded frame; see low-fps-smoke-result.json and vfr-smoke-result.json.

Remaining work before athlete deployment includes permitted annotated recordings, reference instrumentation and qualified protocol review, multi-device tests, validated thresholds, and endurance checks on target devices. No benchmark on synthetic data substitutes for these steps.

Opt-in IndexedDB save/restore/delete and queued-save survival after disposal are browser-tested in `persistence-smoke-result.json`. New background stability and calibration quality checks have deterministic tests. These do not establish field accuracy.


## Exercise, selection and lighting validation

- `exercise-ui-smoke-result.json`: browser UI matrix across all five modes, valid and observed-invalid fixtures, missing visibility and gaps. Generated 2D trajectories only; not athlete accuracy.
- `subject-inference-smoke-result.json`: actual model detects one then two copies of the official static test photo, maintaining the original track. This is not a live identity guarantee.
- `lighting-smoke-result.json`: actual inference on original, moderately dimmed and severely darkened imagery. High-confidence landmarks can persist in darkness, which is why original exposure must gate acceptance.
- `gpu-smoke-result.json`: actual CPU/GPU worker inference. Warm headless throughput did not establish 15 FPS on this device; required cadence is not lowered to claim working fast-motion assessment.
- `exercise-persistence-smoke-result.json`: actual IndexedDB save/dispose/restore/delete with deterministic exercise events. Partial phases and references are not restored.
- `exercise-video-reference-smoke-result.json`: actual model/upload advancement without a forced reference pause, explicit manual pause, reference setup and resume to completion. Static imagery does not validate jump counting.
- `endurance-smoke-result.json`: 40 actual worker frames with measured timing and zero pending requests after disposal. Main-heap readings do not prove worker/GPU/WASM memory is leak-free and this is not mobile thermal endurance validation.

Current scripts target localhost port 5176 unless a script documents its own `THIRAN_URL` override. Physical cameras and permitted annotated real exercise recordings remain necessary for field accuracy and coach review. There is no fabricated accuracy percentage.

The exercise pipeline tests additionally cover smoothing lag without invented phase evidence, source/inference metadata consistency, resuming while an older inference is pending, lost-subject nonreplacement, per-subject exposure regions, counter reset/deletion and rule-signature mismatch. Generated fixtures are not a real athlete dataset.

Video-startup regressions cover browsers that omit seeked events and frame callbacks. Decode/metadata waits are bounded and canceled on disposal. When decoded timing callbacks are unavailable, preview/analysis can continue but timing-sensitive counts remain unavailable.
