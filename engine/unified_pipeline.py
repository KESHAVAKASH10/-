
import json

from typing import Callable, Dict, Iterable, Iterator, Optional

from engine.pose.pose_frame import AIFrame
from engine.pose.mediapipe_pipeline import MediaPipePosePipeline
from engine.tracking.temporal_analyzer import TemporalAnalyzer
from engine.tracking.trust_analyzer import TrustAnalyzer
from engine.tracking.camera_setup_analyzer import CameraSetupAnalyzer


class UnifiedAIPipeline:
    """
    Combines pose extraction, temporal analysis, trust analysis,
    and camera setup assessment into one processing pipeline.
    """

    def __init__(
        self,
        pose_pipeline=None,
        temporal_analyzer=None,
        trust_analyzer=None,
        camera_setup_analyzer=None,
    ):
        self.pose_pipeline = pose_pipeline or MediaPipePosePipeline()
        self.temporal_analyzer = temporal_analyzer or TemporalAnalyzer()
        self.trust_analyzer = trust_analyzer or TrustAnalyzer()
        self.camera_setup_analyzer = (
            camera_setup_analyzer or CameraSetupAnalyzer()
        )

    def process_frames(
        self,
        frames: Iterable[AIFrame],
        phase_provider: Optional[Callable[[AIFrame], Dict]] = None,
    ) -> Iterator[AIFrame]:

        self.temporal_analyzer.reset()

        for frame in frames:
            movement_data = {}

            if phase_provider is not None:
                movement_data = phase_provider(frame) or {}

            frame = self.temporal_analyzer.update(
                frame,
                observed_phase=movement_data.get("phase"),
                repetition=movement_data.get("repetition"),
                rep_completed=movement_data.get("rep_completed", False),
            )

            frame = self.trust_analyzer.analyze(frame)

            camera_result = self.camera_setup_analyzer.analyze(frame)

            frame.trust.evidence["camera_setup"] = camera_result

            if not camera_result["ready"]:
                frame.trust.warnings.append("camera_setup_not_ready")

            yield frame

    def process_video(
        self,
        video_path,
        exercise,
        phase_provider=None,
        max_frames=None,
    ) -> Iterator[AIFrame]:

        extracted_frames = self.pose_pipeline.process_video(
            video_path=video_path,
            exercise=exercise,
            max_frames=max_frames,
        )

        yield from self.process_frames(
            extracted_frames,
            phase_provider=phase_provider,
        )

    def save_jsonl(self, frames, output_path):
        """
        Save complete AIFrame data in JSON Lines format.
        """

        frame_count = 0

        with open(output_path, "w", encoding="utf-8") as output_file:
            for frame in frames:
                output_file.write(
                    json.dumps(frame.to_dict()) + "\n"
                )
                frame_count += 1

        return frame_count

    def save_skeleton_json(self, frames, output_path):
        """
        Export per-frame MediaPipe landmarks for 2D/3D skeleton playback.

        Each frame contains 33 landmarks in MediaPipe's original order.
        """

        skeleton_frames = []

        for frame in frames:
            landmarks = [
                {
                    "x": landmark.x,
                    "y": landmark.y,
                    "z": landmark.z,
                    "visibility": landmark.visibility,
                }
                for landmark in frame.pose.landmarks
            ]

            skeleton_frames.append({
                "frame_id": frame.frame_id,
                "timestamp_ms": frame.timestamp_ms,
                "exercise": frame.exercise,
                "landmarks": landmarks,
            })

        with open(output_path, "w", encoding="utf-8") as output_file:
            json.dump(
                skeleton_frames,
                output_file,
                indent=2,
            )

        return len(skeleton_frames)
