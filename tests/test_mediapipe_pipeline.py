
import pytest

from engine.pose.mediapipe_pipeline import (
    MediaPipePosePipeline,
)


def test_pipeline_converts_empty_pose_result():
    pipeline = MediaPipePosePipeline()

    class EmptyResult:
        pose_landmarks = None

    frame = pipeline.convert_pose_result(
        result=EmptyResult(),
        exercise="squat",
        timestamp_ms=1000,
        frame_id=10,
    )

    data = frame.to_dict()

    assert data["exercise"] == "squat"
    assert data["timestamp_ms"] == 1000
    assert data["frame_id"] == 10
    assert data["pose"]["landmarks"] == []
    assert data["trust"]["reliability"] == 0.0
    assert "pose_not_detected" in data["trust"]["warnings"]


def test_pipeline_returns_common_ai_frame():
    pipeline = MediaPipePosePipeline()

    class Point:
        x = 0.5
        y = 0.6
        z = -0.1
        visibility = 0.95

    class PoseLandmarks:
        landmark = [Point() for _ in range(33)]

    class Result:
        pose_landmarks = PoseLandmarks()

    frame = pipeline.convert_pose_result(
        result=Result(),
        exercise="pushup",
        timestamp_ms=2000,
        frame_id=20,
    )

    data = frame.to_dict()

    assert len(data["pose"]["landmarks"]) == 33
    assert data["pose"]["tracking_confidence"] == pytest.approx(0.95)
    assert data["trust"]["reliability"] == pytest.approx(0.95)
    assert data["pose"]["landmarks"][0]["name"] == "nose"


def test_pipeline_preserves_frame_metadata():
    pipeline = MediaPipePosePipeline()

    class EmptyResult:
        pose_landmarks = None

    frame = pipeline.convert_pose_result(
        EmptyResult(),
        "vertical_jump",
        3450,
        103,
    )

    assert frame.exercise == "vertical_jump"
    assert frame.timestamp_ms == 3450
    assert frame.frame_id == 103
