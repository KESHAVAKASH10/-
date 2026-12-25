# Body angle parameters

**Angles are supporting parameters only.** They never replace full movement sequence, timing, visibility and reliable tracking. This is the [shared policy across engines](assessment-policy.md).

The engine already checked knee flexion/extension for squat, elbow flexion/extension for push-up and pull-up, and shoulder–hip–ankle alignment for push-up. Those defaults remain. Running and jump also depend on timing and observed foot/knee/hip motion; angles alone cannot establish steps, floor contact or flight.

Version `1.2.0-provisional` adds a shared visibility-aware measurement layer for 12 bilateral projected angles: elbow, shoulder (elbow–shoulder–hip), hip (shoulder–hip–knee), knee, ankle (knee–ankle–forefoot), and body line (shoulder–hip–ankle). Pixel aspect ratio is respected. Missing, hidden, off-frame and collapsed joint geometry returns null. Measurements are withheld from assessment UI when evidence checks fail. These are 2D projected angles, not verified anatomical 3D angles.

Open **Body angles and optional assessment rules** below the observer. Current angles appear there. Add optional minimum/maximum ranges for the starting/returning position, movement excursion, or active movement. Apply explicitly to a new session; the button labels that counts will clear. Ranges are chosen protocol constraints, not validated universal form standards. No arbitrary shoulder/hip/ankle limits are imposed by default. Keep the chosen joints visible in the movement plane. For running, selected ranges gate each candidate alternating step; they do not turn incomplete running evidence into an invalid repetition.

Additional constraints actually affect acceptance. Start rules gate the observed start/return, excursion rules add conditions to the depth qualification dwell, and sustained active-movement violations prevent acceptance at return. Missing configured angle evidence interrupts an active attempt as unassessable. Rules use raw observed angles; throughout violations need both raw and smoothed measurements outside the range for the existing dwell. A range is never satisfied by interpolating missing evidence. Phase movement, original exercise checks and confidence gates are still required.

Event metrics retain joint measurements and observed angle extrema during active movement. Receipts include the selected angle rules and projected-degree units. Checkpoint signatures include angle configuration so counts cannot silently resume under a different set of rules.

For integration:

```ts
const engine = new MonoFusion(video, exerciseProtocol('pullup'), {
  exercise: 'pullup',
  exerciseOptions: {
    angleRules: [
      // Example configuration only; validate your chosen protocol and camera view.
      { angle: 'leftShoulder', phase: 'start', min: 140 },
      { angle: 'leftShoulder', phase: 'excursion', max: 120 },
    ],
  },
});
// engine.getStatus().measurements; engine.getExerciseResults()[0]?.metrics
```

`measureJointAngles`, `BODY_ANGLE_LABELS`, `AngleConstraint` and `describeAngleReason` are separately exported. Tests cover geometry, visibility, configuration validation, shoulder/hip constraints changing outcomes, sustained violations, missing-evidence abstention and configuration-specific checkpoints. The browser check `scripts/angle-ui-smoke.mjs` verifies display, applying/removing a rule and named rejection feedback. These tests do not establish real exercise accuracy.
