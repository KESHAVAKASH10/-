
"""
Adaptive video inference policy.

Recommends frame sampling and input resolution based on
source video dimensions and frame rate.
"""


class AdaptiveInference:
    def __init__(
        self,
        target_fps=15,
        max_dimension=640,
    ):
        self.target_fps = target_fps
        self.max_dimension = max_dimension

    def recommend(self, width, height, source_fps):
        if width <= 0 or height <= 0:
            raise ValueError("Video dimensions must be positive.")

        if source_fps <= 0:
            source_fps = 30.0

        scale = min(
            1.0,
            self.max_dimension / max(width, height),
        )

        processing_width = max(1, int(width * scale))
        processing_height = max(1, int(height * scale))

        frame_stride = max(
            1,
            round(source_fps / self.target_fps),
        )

        return {
            "source_width": width,
            "source_height": height,
            "source_fps": source_fps,
            "processing_width": processing_width,
            "processing_height": processing_height,
            "frame_stride": frame_stride,
            "processing_fps_estimate": round(
                source_fps / frame_stride, 2
            ),
            "model_complexity": 0 if max(width, height) >= 1280 else 1,
        }
