# Session experience engines

`src/experience/index.ts` supplies independent controls for engines 34 and 38–44. Existing capture, recovery, adaptive processing and checkpoints remain the owners of engines 35–37.

`ModeController` validates Quick, Guided, Explore and Pro choices and suggests tools. `IntentController` adjusts suggestions to intent and capture readiness; `allTools()` retains manual access. `AcademyWorkspace` validates local preferences, routes and bounded navigation history. It contains no identity, talent score or biometric record. `GuestOnboarding` requires neither an account nor storage, and writes preferences only after `setLocalConsent(true)`. Withdrawal deletes its stored preferences.

`CameraSetupAssistant.evaluate(quality, pose, exercise)` orders observation, lighting, blur, visibility and viewpoint guidance. Guidance does not certify a camera angle or measurement accuracy. `explain(code, locale)` provides handwritten English/Tamil guidance, with an uncertainty-aware fallback. `selectExplanation` falls back to text when the requested modality is unavailable. Animation/playback are capabilities supplied by the host, never fabricated evidence.

`AutoPilot` must be explicitly armed. It produces start/resume prompts after a stable dwell, and pause prompts when observation deteriorates. It never opens a camera or starts a recording. Leaving an active session or hiding the page disarms it. The host must apply pause actions to its session and call `VoiceController.setSessionActive(false)` when the session ends or the page hides.

`VoiceController` feature-detects speech synthesis and optional speech recognition. Recognition requires microphone opt-in, a current user gesture, and an active session. Listening is one-shot, capped at 30 seconds, and stops on result, error, end, session exit or disposal. The host must bind it to an explicit button; browser microphone permission remains authoritative. Voice availability varies by browser, language and installed voices. `speak` returns `tts` for actual browser speech synthesis. There are no bundled prerecorded audio assets. Applications can supply licensed real cue URLs and a playback adapter; only those cues return `recording`. Speech features may use browser/vendor services; keep text available and disclose the browser permission flow.

Tests exercise consent gates, idempotent cleanup, time bounds, Tamil text, setup priorities, preference consent and stable-dwell prompts. They use injected browser adapters and never request a microphone.
