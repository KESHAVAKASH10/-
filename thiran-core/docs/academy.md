# Sports workspace integration

The existing observation engines (concepts 2–12, 35–37) remain in place. New independent modules cover learning (13–23), exploration (24–33), and session experience (34, 38–44). The DOM adapter is `src/academy/index.ts`; it accepts callbacks rather than owning a camera or requiring a framework. Import individual engine folders or the public `src/index.ts` barrel in another UI. Detailed contracts and limits: [learning](learning.md), [exploration](exploration.md), [experience](experience.md).

## Using the website

- **Observe exercises:** existing camera, recorded-video and labeled synthetic examples. A separate button captures up to eight seconds / 120 selected-person pose frames in memory. Start observation first, capture, then open Movement & practice to inspect. Leaving observation stops the source, releases capture resources, and retains completed event summaries.
- **Discover & learn:** choose interests and available resources, enter real standardized observations, inspect comparable change and delayed independent retention, choose goals and maintain learning loops. Saving is an explicit action. Delete removes the saved observation too. Remove saved device copy preserves only the current open workspace.
- **Movement & practice:** rotate a neutral skeleton, inspect an estimated pose snapshot, play/scrub the opt-in timeline, enter room dimensions, select illustrated targets, and explore the knowledge map. Pointer activities are explicitly separate from athletic assessments.
- **Private movement library:** explicitly consent and select video files to store locally. Playback, individual deletion and delete-all are available. No automatic recording, cloud upload or cross-device synchronization.
- **Guidance & voice:** remains within the visible observer. Choose English/Tamil, flow and feedback preferences. Quick/guided/pro modes collapse or expand guidance/advanced details; Explore prioritizes discovery navigation. All routes remain manually accessible. Speech and microphone use require separate opt-in. Recognition is bounded and displays recognized text; AutoPilot can prompt and pause unreliable observation.

## Evidence and limits

These are functional configurable engines, not a claim of perfect accuracy, certified coaching or universal sport recognition. The five exercise assessments remain provisional 2D protocols. Sport catalogue entries are exploration resources; they do not add ball detectors or validated basketball/football technique assessments. The equipment fusion API uses actual supplied observations; the bundled object demonstration detects a colored marker, not arbitrary equipment.

Learning analysis requires matching sport, skill, protocol, version, conditions, metric, direction and units. A delayed independent check must be at least one day after recorded practice. Manual declarations are not verified camera evidence. Immediate performance change is not proof of lasting learning; trends do not predict potential. Missing observations stay missing.

The movement twin is an estimate, and planar calibration does not establish exact 3D dimensions. Camera field-of-view diagrams depend on entered geometry and do not certify a safe room. Severe darkness, obstruction and inadequate cadence can prevent assessment. Tamil speech depends on installed browser voices. No prerecorded audio assets were supplied; speech output is labeled browser text-to-speech. Browser recognition services may process audio externally, as disclosed beside the microphone control.

Profiles are private browser-local records. HTML passports contain readable observations plus an inert validated payload for reimport; no JSON viewer is exposed. Exported files are private copies under the user's control. Browser storage can be cleared or evicted. No automatic account creation, ranking, identity recognition or talent prediction is used.

## Verification

`npm test` and `npm run build` check engine behavior and strict typing. `node scripts/academy-smoke.mjs` starts a temporary preview and uses installed Edge to verify discovery, real manual observation entry, storage reload/deletion, HTML passport round trip, target hit testing, IndexedDB reload/deletion, generated local WebM playback, observer sample counts and page errors. Generated media are test fixtures, not real athlete evidence. This does not validate real-world exercise accuracy or open a physical camera/microphone.
