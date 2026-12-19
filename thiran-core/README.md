# Thiran AI · MonoFusion exercise studio

Browser-local computer vision for squat, push-up, pull-up, vertical-jump and running-step observation, from live camera, recorded video or explicitly labeled synthetic samples. The interface exposes useful counts and guidance; raw JSON and landmark dumps stay out of the user flow.

## Start

```powershell
cd thiran-core
npm ci
npm run setup:models
npm run dev
```

Open the URL printed by Vite. Camera access needs localhost/HTTPS and browser permission. Setup downloads checksum-pinned lite/full MediaPipe models and copies the pinned SDK WASM/classic-worker assets locally. Assessment frames are never uploaded. Node 24.19.0 and Edge 159 on Windows x64 were tested; other devices are not certified.

## Use

1. Select **Squat, Push-up, Pull-up, Vertical jump, or Running**. Legacy arm/marker demonstrations remain available.
2. Start the camera or upload a video. Keep the full body and required joints visible. Confirm a clear view in the movement plane.
3. The first unambiguous person is acquired automatically. Once locked, additional people are not used as replacement subjects. If several people are present initially, click **Select person**, then click yourself. Overlaps or lost association stop acceptance instead of silently changing the selected pose. When hidden, the app asks the person to stand in front of the camera.
4. Pull-ups require a marked horizontal **bar line at the hands**. Jumps require a marked **floor line at the feet**. Uploaded videos advance automatically. Pause at a suitable frame to mark the line, then select **Ready / resume**. Counting remains unavailable until the required reference is marked. Camera movement or a changed view requires new references.
5. Read **rule-valid reps / observed steps**, **invalid attempts**, and **not assessable** separately. Invalid attempts mean a visibly observed rule was not completed. Occlusion, darkness, insufficient cadence and uncertain tracking are not blamed on exercise technique.
6. Try the sample scenarios to see valid, invalid, hidden-landmark and interrupted behavior. All samples are generated joint trajectories, not model predictions or real athlete accuracy evidence.
7. **Remember this session** opts into local IndexedDB summaries and bounded receipts. It never saves video or landmark histories. Partial movements and camera references are not restored. Uploading a video starts a fresh analysis rather than adding an already analyzed clip to restored counts; pause/resume within an active video retains its position and counts. **Delete session** removes the current mode's session and disables saving in the interface.

## Observation rules and limits

| Mode | Observed cycle | Example feedback |
| --- | --- | --- |
| Squat | Extended knees, sustained bend with hip/knee image alignment, return | Observed depth not reached |
| Push-up | Extended arms, sustained bend with shoulder–hip–ankle alignment, return | Hip alignment left the rule; elbow depth not reached |
| Pull-up | Extended arms below marked bar, bilateral bend with face reference above bar, return; hands near bar reference | Face reference not above bar; bar/reference alignment unavailable |
| Vertical jump | Both feet at floor reference, bilateral projected clearance with hip rise, return | Bilateral clearance not observed |
| Running | Sustained alternating projected knee positions | Alternating step observed; no complete alternation observed |

These are configurable **provisional 2D observation rules**, not universal or independently validated exercise-form judgments. Running counts projected alternating steps, not verified foot contacts, speed, distance, or proof of running rather than marching. Pull-ups check bilateral arm movement and visible hand alignment with the marked bar; mouth landmarks are an approximate face-height proxy and do not establish true chin clearance or bodyweight support. Jump counts do not establish absolute height or certified ground contact. No medical, injury, muscle-force, talent, appearance, percentile, or athlete-ranking scores are produced. Real sports validation needs permitted annotated recordings and qualified review.

Projected posture hints include standing, hips lowered, horizontal, and transitioning. Sustained torso scale contraction is labeled as appearing to move away. The engine does not identify gaze or reliably establish facing-away orientation. It uses torso geometry for session association, not facial recognition or biometric identity verification; identity through complete occlusion cannot be guaranteed.

## Lighting and performance

Bounded gamma/contrast tone mapping before actual inference can assist moderately dim input. Exposure/clarity gates inspect **original pixels**, using the visible selected-body region when available so a dark background alone does not disqualify a lit person. Severe darkness still abstains even if MediaPipe emits high-confidence points. Brightening never reconstructs missing detail. Thresholds are provisional and configurable in the engine.

Lite/full models and CPU/GPU are available in technical settings. Worker inference, adaptive input size, manual power modes and measured processing cadence are implemented. GPU startup can be slow and device support varies. Actual headless tests did not establish sufficient live cadence for every mode on this machine; running/jump require 15 Hz and other exercise paths 10 Hz. The engine abstains when cadence is inadequate. Recorded video can run slower in wall time while retaining sufficient source-frame cadence.

Uploaded video uses decoded presentation timestamps from video-frame callbacks when supported, discarding repeated decoded frames rather than inventing extra evidence from repeated seeks. When timing cannot be verified, timing-sensitive measurements are unavailable. Variable- and low-frame-rate smoke tests verify this behavior. This is sequential selected-frame analysis, not extraction of every encoded frame.

Optional four-corner planar calibration supports only the asserted reference plane. It cannot recover arbitrary 3D motion. Background translation checks can invalidate calibration; rotation, parallax, textureless backgrounds and moving scenery remain limitations. Keep the camera stationary and references visible.

## Developer API

```typescript
import { MonoFusion } from './src';
import { exerciseProtocol } from './src/core/protocols';
const engine = new MonoFusion(videoElement, exerciseProtocol('squat'), { exercise: 'squat' });
engine.setViewpointConfirmed(true); // operator has checked the requested view
engine.addEventListener('update', event => {
  const state = (event as CustomEvent).detail;
  // state.exercise: validCount, invalidCount, unassessableCount, phase, lastEvent
  // state.subject, state.lighting, state.posture and structured reason codes
});
await engine.startCamera();
// Or await engine.loadVideo(file); analysis continues asynchronously.
engine.selectSubject(0.4, 0.5); // explicit normalized click selection
engine.pause();
await engine.resume();
const receipts = engine.getResult();
const eventSummaries = engine.getExerciseResults();
engine.dispose();
```

Use `setExerciseReference('barLine'|'floorLine', normalizedY)` after observing the actual view. Custom generic protocols and metrics remain available through `ProtocolRuntime`, `registerMetric`, and `src/index.ts`. Pose/object providers can be injected through constructor options. `getStatus` and results are detached copies. `setDiagnosticsEnabled(true)` optionally retains one raw/filtered pair; stop/clear/dispose removes diagnostics. Default operation does not keep detailed histories.

## Verify

Seven review/organization engines are separately available under `src/collaboration/` and in **Review & connections**. See [file names, APIs and host integration requirements](docs/collaboration.md). Guest drafts, reports and timeline run locally; real coach/guardian/organization workflows require an authenticated trusted provider. Current full suite: 239 tests / 34 files, production build passes.

Before committing, see the [latest pre-commit review](docs/precommit-review.md): 229 tests, production build, dependency audits and browser regressions pass after startup, custom-rule persistence, retention and media-lifecycle fixes. Real annotated exercise accuracy remains external validation.

Body-angle measurements and optional phase-specific angle constraints are available in the observer: [angle parameters and integration](docs/body-angles.md). Existing knee/elbow/alignment rules remain active. The UI exposes 12 bilateral projected angles and lets selected extra ranges affect rep acceptance, with missing-angle abstention and named feedback.

Latest [verification audit](docs/verification-audit.md): 203 deterministic tests pass, 15 actual-model negative-input cases pass, and browser upload/live-stream/storage checks pass. Real exercise accuracy remains unmeasured without annotated recordings. The audit records a corrected push-up smoothing undercount and exact capability boundaries.

The integrated sports workspace adds discovery, private learning records, a movement explorer, timeline, space planning, virtual targets, local video library and optional English/Tamil guidance. Start with the [workspace guide and integration contracts](docs/academy.md). Each engine group is separately importable; no registration is required.

```powershell
npm test
npm run build
npm run benchmark
```

The Rollup override uses the pinned WASM build because Windows application control blocked the native Rollup binary on this machine. Dependencies and model hashes are pinned. Browser scripts in `scripts/` exercise actual model inference, decoded timestamps, simulated live streams, storage and the UI. They use a local, untracked official test photo; its redistribution rights were not established, so it is not committed. Browser tests do not open the physical camera.

See [engine coverage](docs/engine-coverage.md), [exercise rules](docs/exercises.md), [subject tracking](docs/subject-tracking.md), [validation](docs/validation.md), [architecture](docs/architecture.md), and [third-party notices](THIRD_PARTY_NOTICES.md). Internal JSON configuration, lockfiles, manifests and test reports are necessary project assets and are not exposed as the user interface.
