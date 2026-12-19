# Measurement engines

Geometry operates in explicitly supplied coordinate units. Convert normalized image landmarks to pixels before computing angles. Degenerate angles return null; nonfinite distances return NaN. Model-relative world coordinates remain estimates.

TemporalEngine retains raw and filtered observations and only a bounded 2048-ID replay cache. One Euro filtering uses actual timestamp intervals and the previous raw signal for derivatives. Visibility/presence below 0.5 resets a landmark filter. Duplicate, invalid, gap and resolution transitions suspend continuity. Velocities are normalized image coordinate units per second, never physical speed; unavailable endpoints yield null. The replay cache is technical protection, not tamper proofing.

PhysicsEngine checks finite coordinates, missing requirements, displacement and temporal changes in observed segment lengths using aspect-correct pixels. Thresholds are provisional sensor consistency heuristics; perspective and occlusion can trigger them. They do not assess human proportions or athletic quality.

Camera intelligence computes mean luminance and Laplacian variance. Blur is content dependent; thresholds are provisional. It gates required visibility, subject ambiguity and an explicitly operator-verified viewpoint. BackgroundStability provides the optional conservative translation indicator described below. Operator camera movement must also invalidate calibration; stable matching is not independently verified camera pose.

PlanarCalibration solves four point correspondences by pivoted elimination. A failed recalibration immediately removes previous calibration. Resolution changes or an explicit camera-motion signal invalidate it. Only supplied reference plane and units are supported. Moving the reference/camera requires recalibration; no hidden depth reconstruction is provided.

ColorObjectProvider is an optional red reference marker demonstration. A red RGB threshold plus minimum area and bounding-box density rejects sparse red noise. It cannot distinguish multiple red objects in a compact cluster. No sport object identity, contact or physical speed is inferred. Timestamp association uses a configurable 50ms tolerance.

## Background stability and calibration additions

BackgroundStability samples textured 7x7 patches outside an expanded visible subject bounding box, matches translation within a five pixel search window and requires at least four unambiguous patches plus 70% displacement agreement. It tracks cumulative integer translation until reset. Warmup, timestamp discontinuities, insufficient texture and ambiguous motion abstain. Uniform backgrounds, repeating patterns, scene motion, subpixel drift, rotation and zoom can defeat this heuristic; stable output is not proof of unchanged 3D camera pose. It is an original lightweight implementation, not optical flow or a calibrated accuracy guarantee. Calibration-dependent measurements should abstain on uncertain stability and invalidate on movement. Operator confirmation remains necessary to assert the reference plane.

Calibration now provides fit residuals, independent check-point RMS error (null if absent), reference image area fraction and independent check count. Four fitting points alone cannot establish accuracy; independent check points and reference measurement uncertainty remain necessary for validation. A configurable independent residual threshold is in the supplied reference units (default 0.5). References smaller than 0.1% image area or outside the image are rejected. Point order must follow the polygon perimeter. The distanceOnPlane API requires explicit same-plane assertion and reports ESTIMATED with caller-supplied units; it does not project arbitrary movement into metric 3D.


## Integrity, object association and viewpoint observability

IntegrityEngine independently inspects frame metadata, replays, discontinuities and optional exact image fingerprints. It emits timestamped technical reasons, retains bounded replay sets and supports event-ID deduplication. Identical image fingerprints flag recording review, not cheating; a stationary scene can repeat. The capture caller may supply a fingerprint, but no image is retained by this engine. TemporalEngine invokes the same integrity engine and exposes lastIntegrityReasons; nonfinite or out-of-range confidence fields break continuity. No prediction fills missing evidence.

Red marker detection now uses four-connected components. It requires exactly one dense component of sufficient area and emits lost when evidence disappears or becomes ambiguous. Nearby observations within 250ms retain a visual track ID; larger jumps or reacquisition create a new ID. These are local visual associations, not equipment or person identity. A lost event carries the final known bounding box for diagnostics only and is excluded by timestamp synchronization.

evaluateViewpoint checks required projected geometry visibility and size, and rejects absolute 3D measurement outright. It requires explicit operator viewpoint confirmation because landmarks from a single unknown camera cannot independently prove anatomical plane alignment. This is an honest abstention rather than inferred camera geometry from body appearance.

Image conversion helpers intentionally drop z: normalized model depth is never mixed into pixel-space points. distance3D and calculateAngle3D require explicit finite depth for every endpoint, returning NaN/null if unavailable. They remain pure coordinate operations and do not certify model-relative depth as measured real-world geometry.
