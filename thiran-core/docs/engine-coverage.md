# Engine coverage and evidence

This is implementation coverage, not a claim of independently calibrated sports accuracy.

All engines and integrations follow the [shared assessment policy](assessment-policy.md): joint angles are supporting parameters. Matching angles alone cannot establish repetitions, learning or athletic performance; exercise sequence, reliable timing, visibility and subject continuity remain required.

| Engine | Concrete implementation | Verification |
| --- | --- | --- |
| MonoFusion | Browser source orchestration, single in-flight frame, frozen exposure shared by pose/quality, metadata validation, source-specific timing, events, disposal | Integrated tests; actual loadVideo model smoke |
| Frame acquisition | Camera video-frame callbacks, sequential uploaded decoding, cancellation, pause/resume, decoded timestamp deduplication | Unit tests, simulated live, low-FPS and variable-FPS browser tests |
| MonoVision | Actual MediaPipe lite/full inference, four candidates, separate normalized/world coordinates, CPU/GPU settings | Actual model and delegate browser tests |
| MonoMotion | One Euro filter, raw/filtered evidence, continuity, velocities, bounded replay handling | Deterministic motion and pipeline tests |
| Subject association | Explicit click selection, torso center/scale/shape temporal matching, bounded motion, ambiguity/loss abstention | Newcomer-first, crossing/occlusion tests; actual two-photo model candidate association |
| Geometry | Pixel-correct projected angles/distances, explicit depth requirements for 3D math | Geometry and exercise fixtures |
| MonoPhysics | Finite/missing coordinates, abrupt changes, per-frame segment consistency | Sensor consistency tests |
| MonoScale | Four-point homography, quality checks, plane-only distance, invalidation | Calibration and stability tests |
| Camera intelligence | Original exposure, Laplacian detail, essential visibility, operator viewpoint, coherent background translation | Image/quality/stability tests |
| Low-light assistance | Selected-body original-pixel assessment and bounded tone mapping before inference | Lighting unit tests and actual dimmed-image model tests; no invented improvement result |
| MonoObject | Optional connected-component red test marker, ambiguity rejection, local track continuity/lost state, timestamp synchronization | Pixel segmentation and integrated marker protocol tests |
| Generic protocol | Configured graph, dwell, branch transitions, timeouts, required evidence, actual phase rule trace | Protocol/schema/evidence tests |
| Exercise runtime | Five configurable projected movement paths, raw/filtered threshold agreement, valid/invalid/unassessable events | Valid/invalid matrix and actual smoothed pipeline tests; browser UI matrix |
| MonoTrust | Hard measurement gates, configurable confidence thresholds, no averaging away missing essentials | Confidence and interruption tests |
| Rejection intelligence | Categorized reason/message IDs, timestamps, separate observed failure vs missing evidence | Validation and exercise feedback tests |
| Decision receipts | Model/protocol provenance, rule/evidence metadata, counts, calibration/reference limits, bounded histories | Receipt integrity and context-detachment tests |
| Integrity | Invalid metadata/time, duplicate IDs/timestamps/optional image fingerprints, event deduplication | Standalone integrity and temporal tests |
| Adaptive inference | Mode/model settings, bounded adaptive resolution and latency feedback, minimum-cadence abstention | Adaptive and offline-vs-live cadence regressions |
| Performance | Bounded wall-clock throughput, source sampling rate, latency mean/p95/min/max | Performance unit tests and measured worker endurance |
| Recovery | Explicit readiness, discard partial phases, preserve completed events, opt-in IndexedDB snapshots/receipts | Unit and actual browser save/restore/delete tests |
| Privacy/resources | No cloud frames or microphone; ephemeral selection; bounded state; tracks/URLs/bitmaps/workers/models released | Cleanup/cancellation and browser track-release checks |

Not established by these tests: physical camera permissions on all devices, real-athlete counting accuracy, validated exercise thresholds, live crowd identity through complete occlusion, physiological correctness, guaranteed facing direction, absolute 3D, jump height, forces, injury or talent predictions. These require external evidence or are outside the capability of the declared measurements.
