# Model configuration

- SDK: `@mediapipe/tasks-vision` 0.10.32, CPU delegate, VIDEO mode, maximum two detected poses.
- Model: official pose_landmarker_lite float16, immutable numbered version **1**.
- URL: https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task
- SHA256: `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a` (checked during setup).
- Source repository: https://github.com/google-ai-edge/mediapipe
- API documentation: https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker/web_js
- Model card: https://storage.googleapis.com/mediapipe-assets/Model%20Card%20BlazePose%20GHUM%203D.pdf

The model card identifies Apache License 2.0 on page 2. Retain upstream copyright/license notices with redistributed model/SDK assets. The card describes approximate pose coordinates and limitations including lighting, occlusion, distance and orientation sensitivity. Its published device benchmarks are not this project's benchmark.

The normalized image array and model-estimated world array stay separate. Pixels are derived from decoded source width/height. Preview mirroring never changes assessment coordinates. Image angles use pixels to correct aspect ratio. Estimated world coordinates must not be treated as independently measured 3D depth. The SDK may omit independent presence; visibility is then used as a conservative availability proxy, disclosed in receipts' limitations. No probability is presented as measurement accuracy.

The optional full float16 v1 model is also downloaded and checksum verified by setup; its actual image inference is tested. Heavy and ONNX object models are not included. Full SHA256: `5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1`. Future model choices require their own compatibility, version/hash and license checks. Model download is the only external step; assessment frames are never uploaded.
