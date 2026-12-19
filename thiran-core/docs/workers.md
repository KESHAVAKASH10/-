# Optional worker inference

ResilientPoseProvider uses a classic local worker loading the pinned SDK CommonJS bundle with importScripts when Worker, OffscreenCanvas and createImageBitmap exist. Each frame is copied to an ImageBitmap and transferred; worker closes it after inference, including failures. Queue depth is one at the public interface; concurrent calls are rejected. Requests time out after 60 seconds and disposal rejects pending requests and terminates the worker.

Initialization failure explicitly selects the original MediaPipe main-thread provider; executionPath and fallbackReason expose this decision. Runtime worker failures are propagated and never replaced by synthetic observations. Some browsers cannot initialize MediaPipe Tasks inside workers; capability checks alone do not guarantee success.

reset() disposes the graph. Call initialize() afterward before inference. Recreating the VIDEO graph avoids sending rewound source timestamps into an existing model session. Main-thread inference still blocks while model inference runs; the capture scheduler must bound work.

Tests exercise capability fallback and lifecycle using a mock inference provider. Actual Edge 159 lite image/video and full image inference succeeded in the classic worker. Other browsers/devices remain unverified. The earlier module-worker self.import failure is superseded by the classic worker implementation.
