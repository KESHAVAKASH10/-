# Verification audit

This audit distinguishes functional checks from accuracy on real exercise actions. **No annotated real exercise videos are present in the workspace, so real-world rep accuracy, form accuracy and a “maximum correct” percentage cannot be established.**

## Completed checks

| Area | Result | What this establishes |
|---|---|---|
| Engine tests | 203 passing after expanded robustness checks | Deterministic rule, geometry, recovery, learning, storage and interface contracts |
| Five-exercise browser matrix | 12 cases pass, no page errors | Valid/invalid samples, missing-person and interrupted-sequence behavior |
| Automatic references | Tests pass for pull-up and jump, including brief starting holds | References and first-cycle counts on generated observed trajectories; not physical bar detection |
| Actual model negative inputs | 15/15 cases pass across five exercises | Static people, blank scenes and severe darkness produce zero valid/invalid reps; darkness blocks readiness; stop releases streams |
| Uploaded video | Actual model processes 24 decoded frames; resources released | Working video decode/inference pipeline, independent fixture-decode check |
| Pause/reference/resume | Actual-model video completes; pause holds; no forced reference pause | Playback continuity, not jump accuracy |
| Subject association | One then two detected candidates; original track retained | Static two-person test only; not a crossing/identity guarantee |
| Lighting | Normal/enhance/insufficient states observed on actual model inputs | Exposure gating, not recovery of missing detail or a measured low-light accuracy gain |
| Lite/full, CPU/GPU | Actual inference returns 33 landmarks | Model initialization and execution, not correctness of each landmark |
| Simulated live capture | Actual inference; tracks released | Live stream integration without physical-camera permission testing |
| Academy browser checks | Pass | Manual records, persistence reload/deletion, passport round trip, virtual target hit testing and actual local WebM playback |
| Production build | Pass | Strict typing and packaging |

The expanded deterministic tests translate/scale sample poses, vary timing by 15%, and run three consecutive cycles. They found a push-up undercount at the faster timing: filtered elbow angles failed to reach the depth threshold despite sustained raw observations. Rule version `1.1.1-provisional` now witnesses bottom position from raw observations across the existing dwell requirement, while keeping filtered movement phases, raw visibility, alignment, quality and interruption checks. No evidence is generated across gaps, and no threshold was relaxed to claim real-world accuracy. Repeated valid/invalid regression tests pass. Zero-completion UI feedback was also corrected to avoid claiming successful evidence when no complete movement was established.

An older generated WebM smoke fixture failed to decode. It was replaced with a shared recorder that waits for start, requests changing frames, checks size and independently decodes the fixture before submitting it to the engine. The corrected upload and pause/resume tests pass. This was a test-fixture defect; it is not evidence that arbitrary user videos always decode.

## Measured limits

The short static-image worker check measured approximately **11.1 warm FPS on CPU** and **19.8 warm FPS on GPU**, with about **6.9 seconds for the first GPU inference** in headless Edge. These are short device-specific observations, not sustained real-time guarantees. Some actual simulated camera inputs were rejected for inadequate cadence or missing required joints. Zero counts in such cases are abstentions, not proof of excellent movement classification. Offline processing may take longer than the clip while preserving verified media timestamps.

## Capability boundaries by concept

| Concepts | Implemented behavior | Still requires validation or supplied capability |
|---|---|---|
| 2–3, 9–12 | Timestamping, smoothing, consistency checks, confidence, reasons, receipts, review flags | Real annotated motion, error rates and reviewer calibration |
| 4–5 | Optional known rectangle and projected geometry; task-specific visibility and user-confirmed viewpoint | Instrumented measurement accuracy; automatic general viewpoint inference |
| 6, 35–37 | Processing adaptation, recovery and local continuity | Physical devices, long sessions, thermal/battery behavior |
| 7–8, 20 | Configurable protocols and object-pose fusion; colored-marker demonstration | Arbitrary equipment detectors and validated rules for each new sport |
| 13–19, 21–23 | Interest discovery, private evidence, comparable observations, delayed independent retention, goals and loops | Longitudinal records; manual declarations are not independently verified evidence |
| 24–26 | Interactive illustration, estimated twin, opt-in bounded timeline | Exact physical 3D reconstruction is not supplied |
| 27–30, 32–33 | Illustrated targets, entered space geometry, knowledge graph/explanations | These activities do not assess athletic ability or certify room safety |
| 31 | Explicit-consent local media storage, playback and deletion | Other browser quotas/codecs, cross-device behavior; no cloud library |
| 34, 38–43 | Active-session prompts/pause, modes, guest UI and guidance | Physical hands-free usability and device coverage |
| 44 | English/Tamil text, browser TTS and explicit bounded recognition | Tamil voice availability, physical microphone tests; no prerecorded assets were supplied |

Before using scores as trusted assessments, supply permitted real recordings for all five exercises with reviewer-labeled valid/invalid/unassessable events, expected counts and camera/lighting context. Measure missed reps, false reps, reason agreement and abstention separately across held-out recordings and devices. Thresholds must not be tuned and evaluated on the same clips. Until then the honest status is **functional prototype with verified paths and explicit abstention, not validated all-engine accuracy**.

