# Architecture and data flow

`capture` sources produce `FrameInput` with media timestamps (files) or a monotonic runtime clock (camera). Live processing has one in-flight inference, no accumulation. Offline seeking waits for each selected frame. Frames go through `workers`/`pose` for actual model inference, then the `core` orchestrator:

1. Read a small 160px-wide image for luminance/Laplacian quality.
2. Keep raw pose and smooth observed coordinates with `temporal`.
3. Check raw coordinates and per-frame segment consistency with `physics`.
4. Apply visibility, light, clarity, subject count and explicit viewpoint gates.
5. Validate planar calibration and optionally timestamp-associate red marker observations.
6. Resolve aspect-correct angle/registered metrics on both raw and filtered coordinates.
7. Evaluate `confidence` hard requirements, including sampling.
8. Advance a configured `protocol` only on supported raw and filtered evidence.
9. Emit detached UI data and accepted/incomplete `Receipt` objects.

Failed initial readiness waits without counting. Failure during a partially observed cycle invalidates its evidence and suspends transitions until explicit readiness/resume. Observation updates continue when a protocol is suspended so the operator can inspect conditions. Explicit capture pause stops source scheduling; resume recreates the model/filters and starts a new valid protocol sequence. Previously completed receipts survive. Each receipt carries phase timestamps; no predicted or interpolated point supplies an action phase.

`adaptive-inference` measures inference latency and source-time processing cadence. Modes set nominal live intervals; slow inference increases the interval. Runtime also checks actual timestamp gaps independently. Offline files preserve configured sampling regardless of wall-clock throughput. Latency currently includes bitmap transfer and image sampling; it is not a sensor-to-display latency measurement.

`recovery` exposes a standalone checkpoint helper for future persistent storage; MonoFusion uses in-memory protocol preservation. Optional IndexedDB checkpoints are enabled only by an explicit user preference; they store completed receipts and counters, never frames or landmark histories. Saves use detached snapshots to survive disposal and partial phases are never restored. The latest raw pose and filter state are bounded; replay cache holds 2048 IDs and receipts hold 100 events. Raw video is never retained. `clear` removes the session; `dispose` additionally terminates workers/closes model resources. Camera tracks and file object URLs are released by source disposal.

Lightweight background patch tracking detects supported coherent translations and reports uncertainty when background evidence is insufficient. Call `calibration.invalidate()` when the camera/reference moves. Calibration APIs are usable for registered reference-plane metrics; built-in elbow angles do not require calibration. Object RGB segmentation does not establish object identity or physical contact.

Public modules live under `src/`; no engine imports DOM UI code from `main.ts`. The browser capture and model adapters need browser APIs, while geometry, protocol, confidence, temporal, calibration and synthetic tests can execute under Node. The UI is intentionally a developer harness, with no backend or final athlete application.


Exercise integration selects the current torso track from all actual pose candidates before filtering, geometry and counting. Default user snapshots contain only that selected pose, not bystander skeletons. The standalone generic protocol remains available; exercise modes use their own bounded state runtime and event summaries. Input metadata must match the inference result. An in-flight generation token prevents old inference from being counted after pause/resume or source changes.

Before inference, original pixels are assessed and moderate-light tone mapping may be applied to a separate inference frame. Camera quality and stability still use original pixels; selected-body exposure regions avoid treating a dark background as proof the person is unmeasurable. Severe exposure loss always blocks acceptance. The event receipt records whether enhancement was applied and which subject track was used, without storing raw images or identity templates.

Exercise checkpoints preserve bounded events and receipts only after opt-in. A new uploaded video is a fresh analysis, preventing accidental duplication of an already analyzed clip. Pause/resume within an active file preserves the source cursor. A restored camera session can continue its saved counter after fresh capture/selection prerequisites are checked.
