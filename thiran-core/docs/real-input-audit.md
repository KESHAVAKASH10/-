# Actual model negative-input audit

2026-12-19T20:44:12.173Z

Actual MediaPipe inference through simulated camera streams, using a permitted local static photo, its darkened version and a blank scene. No physical camera, real exercise action, or accuracy percentage is established. Expected: zero valid/invalid reps; darkness must block readiness; blank scenes must have no landmarks; tracks must end on stop.

| Exercise | Input | Frames | Max landmarks | Valid | Invalid | Dark gate | Tracks released |
|---|---|---:|---:|---:|---:|---|---|
| squat | static-person | 4 | 33 | 0 | 0 | false | true |
| squat | severe-darkness | 4 | 0 | 0 | 0 | true | true |
| squat | no-person | 4 | 0 | 0 | 0 | false | true |
| pushup | static-person | 4 | 33 | 0 | 0 | false | true |
| pushup | severe-darkness | 4 | 0 | 0 | 0 | true | true |
| pushup | no-person | 4 | 0 | 0 | 0 | false | true |
| pullup | static-person | 4 | 33 | 0 | 0 | false | true |
| pullup | severe-darkness | 4 | 0 | 0 | 0 | true | true |
| pullup | no-person | 4 | 0 | 0 | 0 | false | true |
| verticaljump | static-person | 4 | 33 | 0 | 0 | false | true |
| verticaljump | severe-darkness | 4 | 0 | 0 | 0 | true | true |
| verticaljump | no-person | 4 | 0 | 0 | 0 | false | true |
| running | static-person | 4 | 33 | 0 | 0 | false | true |
| running | severe-darkness | 4 | 0 | 0 | 0 | true | true |
| running | no-person | 4 | 0 | 0 | 0 | false | true |
