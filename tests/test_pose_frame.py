
import json

from engine.pose.pose_frame import (
    AIFrame,
    Landmark,
    PoseData,
    MovementData,
    TrustData,
)


def create_sample_frame():
    landmark = Landmark(
        name="left_hip",
        x=0.45,
        y=0.52,
        z=-0.03,
        visibility=0.98,
    )

    pose = PoseData(
        landmarks=[landmark],
        tracking_confidence=0.96,
    )

    movement = MovementData(
        phase="descending",
        repetition=2,
        rep_status="in_progress",
        events=["rep_started"],
    )

    trust = TrustData(
        reliability=0.91,
        warnings=[],
        evidence={"visibility": 0.98},
    )

    return AIFrame(
        exercise="squat",
        timestamp_ms=1250,
        frame_id=38,
        pose=pose,
        movement=movement,
        metrics={"knee_angle": 92.5},
        trust=trust,
    )


def test_frame_contains_exercise():
    frame = create_sample_frame()
    assert frame.to_dict()["exercise"] == "squat"


def test_frame_contains_timestamp_and_id():
    frame = create_sample_frame()
    data = frame.to_dict()

    assert data["timestamp_ms"] == 1250
    assert data["frame_id"] == 38


def test_landmark_fields_are_serialized():
    frame = create_sample_frame()

    landmark = frame.to_dict()["pose"]["landmarks"][0]

    assert landmark["name"] == "left_hip"
    assert landmark["x"] == 0.45
    assert landmark["visibility"] == 0.98


def test_movement_data_is_serialized():
    frame = create_sample_frame()
    movement = frame.to_dict()["movement"]

    assert movement["phase"] == "descending"
    assert movement["repetition"] == 2
    assert movement["rep_status"] == "in_progress"


def test_metrics_are_serialized():
    frame = create_sample_frame()

    assert frame.to_dict()["metrics"]["knee_angle"] == 92.5


def test_trust_data_is_serialized():
    frame = create_sample_frame()
    trust = frame.to_dict()["trust"]

    assert trust["reliability"] == 0.91
    assert trust["warnings"] == []


def test_frame_can_be_serialized_to_json():
    frame = create_sample_frame()

    serialized = frame.to_json()
    parsed = json.loads(serialized)

    assert parsed["exercise"] == "squat"
    assert parsed["frame_id"] == 38


def test_empty_frame_has_default_movement_and_trust():
    frame = AIFrame(
        exercise="squat",
        timestamp_ms=0,
        frame_id=0,
        pose=PoseData(),
    )

    data = frame.to_dict()

    assert data["movement"]["phase"] == "unknown"
    assert data["movement"]["rep_status"] == "idle"
    assert data["trust"]["reliability"] == 0.0
