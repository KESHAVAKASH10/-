# Seven separate review and organization modules

All files live in `src/collaboration/`. They are framework-independent TypeScript engines. The optional `ui.ts` adapter is mounted in the website's **Review & connections** tab. No new dependencies were added.

| File | Public class | Implemented behavior |
|---|---|---|
| `coach-verification-portal.ts` | `CoachVerificationPortal` | Assigned review requests, evidence references, timestamped annotations, qualified-reviewer checks, immutable completed reviews, consent-aware listing and subject deletion |
| `coach-to-ai-knowledge-transfer.ts` | `CoachToAIKnowledgeTransfer` | Connects completed annotations to protocol drafts, replays supplied pose/evidence validation cases, records expected/observed counts and limitations, requires a second qualified reviewer for approval |
| `visual-protocol-builder.ts` | `VisualProtocolBuilder` | Builds validated configuration for the five existing exercise sequences, dwell/duration settings and optional supporting angle ranges; no vision-code rewrite |
| `assessment-reliability-report.ts` | `AssessmentReliabilityReport` | Readable evidence summaries, sample/model source separation, protocol/model versions, decision and reason counts, calibration availability and limitations; no fabricated accuracy rate |
| `unified-activity-timeline.ts` | `UnifiedActivityTimeline` | Assessment, manual learning and qualified-review history, wall-clock timestamps, session-aware deduplication, filters, private deletion and clear |
| `community-sports-bridge.ts` | `CommunitySportsBridge` | Filters currently verified directory opportunities by sport, region, accessibility, age band and cost; expires verification and restricts outbound links to HTTPS |
| `institutional-sports-workspace.ts` | `InstitutionalSportsWorkspace` | Verified organization administrators, private groups, scoped/guardian-approved enrollment, consent-aware roster access, removal and deletion |

`shared.ts` supplies the shared `ConsentRegistry`, `TrustProvider`, actor and organization interfaces. `index.ts` exports the engines and `createCollaborationWorkspace()` factory. `ui.ts` exports `mountCollaboration()`.

## Easy integration

```ts
import {createCollaborationWorkspace} from './collaboration';
import {mountCollaboration} from './collaboration/ui';
import type {TrustProvider} from './collaboration';

// Implement from the host application's authenticated server/session and directory.
const trustedProvider: TrustProvider = yourAuthenticatedProvider;
const workspace = createCollaborationWorkspace(trustedProvider);
const view = mountCollaboration(document.querySelector('#review-tools')!, {
  workspace,
  getReceipts: () => movementEngine.getResult(),
});

// On authentication, consent or directory changes:
view.refresh();
// On unmount / sign-out:
view.dispose();
```

The core classes can be used without mounting the UI. Current identity always comes from `TrustProvider.currentActor()`, rather than a caller-supplied acting-user ID. Dispose/remount per host account/session as appropriate. The adapter clears private form drafts and displayed outputs when its refreshed identity changes.

## Consent and guardian flow

The subject grants a named recipient explicit scopes (`review`, `protocol`, `report`, `timeline`, `institution`) with an expiry no more than 90 days away. For a minor, access remains blocked until the linked adult guardian approves. The subject or linked guardian can revoke consent. Every subsequent operation checks current scope, expiry, revocation and guardian authority. Coach qualification and organization verification also expire independently.

A review request may be prepared before approval; the coach cannot list/read/review it without active review consent. The module does not send messages or upload the referenced evidence. Completed reviews are immutable; request a new review for revisions. Recipient consent does not grant access to other scopes automatically.

## Protocol workflow

1. Choose an existing exercise sequence and configuration in the builder. Camera-specific floor/bar coordinates are removed from reusable drafts and must be established for the actual view.
2. A currently qualified coach reviews real supplied evidence and records observations. Annotations are available for human configuration; no model is automatically retrained and no threshold is claimed to be learned automatically.
3. `transfer.validate(reviewId, draft, cases)` replays supplied timestamped poses and evidence decisions through `ExerciseRuntime`. Each case records expected/observed valid and invalid counts, source and declared holdout status. This does not rerun the vision model or establish event-level correctness. The host must bind cases to actual source recordings and independently verify labels.
4. Sample cases can exercise the draft but cannot approve it. Approval requires all supplied cases to match, recorded independent holdout cases with observed valid and invalid events, active protocol consent and a different currently qualified coach. Approval applies to supplied evidence; it is not broad sports certification. The module never automatically changes the live engine.

The builder returns `{definition, exercise, options}`. To use a reviewed configuration in an engine integration, pass the complete exercise/options combination to `MonoFusion`; its separate `exercise` option selects the exercise-specific sequence. Passing only the generic protocol definition is not equivalent. Angles remain supporting parameters.

## Private timeline and reports

Use `timeline.fromReceipt(receipt, uniqueSessionId)` so two recordings with identical source-relative timestamps do not collide. Saving the same event in the same session is idempotent. Timeline dates use wall-clock ingestion time; video-relative timestamps remain evidence references. Sample events are labeled samples and are never automatically promoted to real assessments. Manual learning notes are explicitly manual.

Reports describe supplied receipts, not every attempt that occurred. They do not calculate an accuracy percentage without independently matched ground truth. The UI can download a readable text report; no raw JSON viewer is exposed.

## What is local and what requires host services

The shipped guest website supports working in-memory drafts, sample previews, current-assessment reports and private timeline operations. It supplies **no fabricated coaches or organizations**. There is no coach credential-verification service, real organization directory, hosted authentication, database synchronization, evidence upload, remote messaging or school account backend bundled here. These are explicit host integration points.

Use a trusted provider backed by real authentication and qualification/directory checks for coach/guardian/institution workflows. **Browser role checks are not a production security boundary.** A deployed multi-user service must enforce these permissions and evidence ownership on its server and use appropriate storage/access controls. Do not populate production verification fields from an editable browser form. The host must also establish guardian relationships, applicable consent requirements, evidence ownership and clip bounds. This module does not offer a legal/compliance certification.

All new records default to memory only and disappear on reload. No raw video is duplicated or shared automatically. If persistence or remote sharing is added, it requires explicit product controls and server enforcement. A user can inspect and delete their local timeline/review records; authorized administrators can remove groups and memberships. No athlete ranking or selection prediction is introduced.

## Verification

Latest verification: 239 tests across 34 files pass; production build passes. The new collaboration browser flow and the existing academy/private-video regression both pass with no page errors. Identity-change form defaults were corrected during browser testing. The academy recording fixture now uses the shared independently decoded recorder.

`tests/collaboration.test.ts` checks guardian/scoped consent, expiry and revocation, qualification loss, assigned review access, protocol configuration and sample-only approval rejection, replayed count comparisons, timeline isolation/deduplication, report uncertainty, verified directory filtering and institutional roster restrictions. Tests use clearly identified injected identity/directory fixtures; they do not verify actual people.

`scripts/collaboration-ui-smoke.mjs` checks draft building and sample preview, current exercise receipt reports, timeline deduplication, rejection of unverified organizations, and a test-provider guardian/coach annotation flow in Edge. No real person is contacted and no physical camera/microphone is used.
