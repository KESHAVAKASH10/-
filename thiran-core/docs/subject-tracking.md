# Subject continuity

SubjectTracker associates visible shoulders and hips using normalized torso center, scale and shape. It ignores face landmarks and never identifies a person. One initial candidate can be acquired; multiple candidates require selectAt(normalizedX,normalizedY). The initial position has no biometric meaning. Once acquired, other model slots can be ignored when one candidate clearly matches the anchor.

Ambiguous matches and occlusion abstain with empty output landmarks. No prediction becomes counting evidence. The anchor survives up to 1000ms; longer loss requires explicit ready or selectAt. Similar people crossing can remain indistinguishable, so this heuristic cannot guarantee identity. Large subject displacement can cause safe abstention. The subject must restart readiness after a long loss.

stable-torso means projected torso position is stable, not proven standing. torso-lowered is projected center lowering, not a certified squat/hip posture. moving-away requires five matched observations whose torso scale is at least 15% below the acquisition scale; zoom and posture can cause the same effect. None of these infer gaze or facing away. Facing-camera orientation and anatomical standing require separately validated protocol evidence.

Association also limits absolute center displacement by elapsed source time, preventing a large-torso pose from admitting a distant replacement solely because displacement normalized by torso length appeared small. Current-body original pixel regions can be used for exposure assessment; other people’s landmarks are not retained in the user snapshot.
