
import cv2
import mediapipe as mp

from typing import Iterator, Optional

from engine.pose.pose_frame import (
    AIFrame,
    Landmark,
    PoseData,
    MovementData,
    TrustData,
)

from engine.pose.adaptive_inference import AdaptiveInference


class MediaPipePosePipeline:
    """
    Shared MediaPipe pose extraction pipeline with adaptive
    resolution and frame sampling.
    """

    def __init__(
        self,
        model_complexity=1,
        adaptive_inference=None,
    ):
        self.model_complexity = model_complexity
        self.adaptive_inference = (
            adaptive_inference or AdaptiveInference()
        )

        self.last_inference_config = {}

    def convert_pose_result(
        self,
        result,
        exercise,
        timestamp_ms,
        frame_id,
    ):
        landmarks = []
        visibility_scores = []

        if result.pose_landmarks:
            for index, point in enumerate(
                result.pose_landmarks.landmark
            ):
                name = mp.solutions.pose.PoseLandmark(
                    index
                ).name.lower()

                visibility = float(point.visibility)

                landmarks.append(
                    Landmark(
                        name=name,
                        x=float(point.x),
                        y=float(point.y),
                        z=float(point.z),
                        visibility=visibility,
                    )
                )

                visibility_scores.append(visibility)

        tracking_confidence = (
            sum(visibility_scores) / len(visibility_scores)
            if visibility_scores
            else 0.0
        )

        warnings = []

        if not landmarks:
            warnings.append("pose_not_detected")
        elif tracking_confidence < 0.5:
            warnings.append("low_pose_visibility")

        pose = PoseData(
            landmarks=landmarks,
            tracking_confidence=tracking_confidence,
        )

        trust = TrustData(
            reliability=tracking_confidence,
            warnings=warnings,
            evidence={
                "landmark_count": len(landmarks),
                "tracking_confidence": tracking_confidence,
            },
        )

        return AIFrame(
            exercise=exercise,
            timestamp_ms=timestamp_ms,
            frame_id=frame_id,
            pose=pose,
            movement=MovementData(),
            metrics={},
            trust=trust,
        )

    def process_video(
        self,
        video_path,
        exercise,
        max_frames: Optional[int] = None,
    ) -> Iterator[AIFrame]:

        capture = cv2.VideoCapture(video_path)

        if not capture.isOpened():
            raise ValueError(
                f"Unable to open video: {video_path}"
            )

        source_fps = capture.get(cv2.CAP_PROP_FPS) or 30.0
        source_width = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH))
        source_height = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT))

        config = self.adaptive_inference.recommend(
            width=source_width,
            height=source_height,
            source_fps=source_fps,
        )

        self.last_inference_config = config

        frame_id = 0
        processed_count = 0

        try:
            with mp.solutions.pose.Pose(
                static_image_mode=False,
                model_complexity=config["model_complexity"],
                smooth_landmarks=True,
                enable_segmentation=False,
                min_detection_confidence=0.5,
                min_tracking_confidence=0.5,
            ) as pose_detector:

                while capture.isOpened():

                    if (
                        max_frames is not None
                        and processed_count >= max_frames
                    ):
                        break

                    success, frame = capture.read()

                    if not success:
                        break

                    original_frame_id = frame_id
                    frame_id += 1

                    if original_frame_id % config["frame_stride"] != 0:
                        continue

                    timestamp_ms = int(
                        capture.get(cv2.CAP_PROP_POS_MSEC)
                    )

                    if timestamp_ms <= 0:
                        timestamp_ms = int(
                            original_frame_id * 1000 / source_fps
                        )

                    resized_frame = cv2.resize(
                        frame,
                        (
                            config["processing_width"],
                            config["processing_height"],
                        ),
                    )

                    rgb_frame = cv2.cvtColor(
                        resized_frame,
                        cv2.COLOR_BGR2RGB,
                    )

                    result = pose_detector.process(rgb_frame)

                    ai_frame = self.convert_pose_result(
                        result=result,
                        exercise=exercise,
                        timestamp_ms=timestamp_ms,
                        frame_id=original_frame_id,
                    )

                    processed_count += 1
                    yield ai_frame

        finally:
            capture.release()
