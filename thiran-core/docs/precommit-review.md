# Pre-commit review

The performed checks pass after the fixes below. This is suitable for committing as the current development prototype; it is not certification of all-engine accuracy or a guarantee of no bugs. No commit or push was performed by this review. Current branch: `santhosh`.

## Verified

- 229 automated tests across 33 files pass.
- Strict TypeScript and Vite production build pass.
- npm production and complete dependency audits report zero known vulnerabilities at review time.
- All five exercise modes pass the browser valid/invalid sample matrix; missing observations and interruptions do not become valid reps.
- 15 actual-model negative-input cases pass: visible static person, severe darkness and empty scene for each exercise. These are simulated streams, not physical camera or real exercise accuracy tests.
- Actual MediaPipe upload decoding/inference, explicit pause/reference/resume and source release pass.
- Browser angle display, application/removal of constraints, named rejection reasons and angle-as-supporting-parameter checks pass.
- Custom-angle checkpoints save/restore through real IndexedDB, reject mismatched rule configurations and do not persist camera references.
- Guest profile entry, reload/deletion, HTML passport round trip, local video upload/playback/reload/delete, consent withdrawal and route-change playback pause pass with no browser page errors.
- Startup control locking and cancellation of a pending simulated camera pass; no physical camera or microphone was opened.
- Synthetic benchmark: 4,500 frames / 30 cycles; 10 expected valid cycles accepted, zero false accept/reject/recovery failures in this fixture. This is not real-world accuracy.
- Git whitespace checks pass. The targeted credential-pattern scan found no matches. Generated model/WASM/vendor assets, node_modules, local test photo and dist remain ignored; they are not part of the commit. This is not an exhaustive secrets audit.

## Fixed during review

1. Exercise/model controls could change during source startup while the old engine remained active. Startup now locks conflicting controls, keeps Stop available, and reports rejected angle changes accurately.
2. Custom-angle checkpoint saving validated against default rules. It now stores/validates the chosen assessment configuration, captures it with the queued snapshot, and preserves rule compatibility checks. Applying angle rules explicitly starts a fresh session and disables/removes the previous saved count copy.
3. Retention loops could use a later observation from different protocol conditions. Completion and imported completion now require comparable practice/retention evidence.
4. Passport import constructed an HTML document unnecessarily. It now extracts only the single expected inert data block, with size/ambiguity checks and normal record validation.
5. Local media playback now respects current library consent and pauses when leaving the movement workspace; pending refresh results cannot redisplay clips after consent withdrawal.

## Remaining limits

No annotated real exercise videos are available in this workspace. Rep-count accuracy, incorrect-form accuracy, false-rep rates, crowded-scene tracking and low-light performance on real athletes remain unmeasured. Physical-camera/microphone permissions, other browsers/codecs, mobile performance and long thermal/battery sessions need device testing. Angle thresholds and five exercise rules remain provisional 2D observations; angles are supporting parameters only. Arbitrary sport-equipment recognition, certified coaching, exact 3D and physical jump height are not supplied. Tamil speech depends on browser voices; prerecorded cues were not provided.

Counts saved under incompatible old rule versions are intentionally rejected, rather than silently migrated. Clear the old saved session or restore matching settings. A fresh checkout needs `npm ci` and `npm run setup:models` before actual model inference; generated model assets are excluded from Git.

Include the new untracked source modules, tests, scripts and documentation when committing. Do not commit only the modified tracked files: the app imports the new modules. See [the detailed audit](verification-audit.md), [angle contract](body-angles.md), and [shared assessment policy](assessment-policy.md).
