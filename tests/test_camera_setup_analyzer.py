
from engine.pose.pose_frame import AIFrame, Landmark, PoseData
from engine.tracking.camera_setup_analyzer import CameraSetupAnalyzer


def create_frame():
    names = [
        "nose", "left_shoulder", "right_shoulder",
        "left_hip", "right_hip",
        "left_knee", "right_knee",
        "left_ankle", "right_ankle",
    ]

    landmarks = [
        Landmark(
            name=name,
            x=0.4 + index * 0.02,
            y=0.2 + index * 0.07,
            z=0.0,
            visibility=0.95,
        )
        for index, name in enumerate(names)
    ]

    return AIFrame(
        exercise="squat",
        timestamp_ms=1000,
        frame_id=1,
        pose=PoseData(landmarks, 0.95),
    )


def test_camera_analyzer_returns_assessment():
    result = CameraSetupAnalyzer().analyze(create_frame())

    assert "ready" in result
    assert "quality" in result
    assert "feedback" in result
    assert "evidence" in result


def test_no_pose_returns_not_ready():
    frame = AIFrame(
        exercise="squat",
        timestamp_ms=1000,
        frame_id=1,
        pose=PoseData(),
    )

    result = CameraSetupAnalyzer().analyze(frame)

    assert result["ready"] is False
    assert result["quality"] == 0.0


def test_camera_quality_stays_in_range():
    result = CameraSetupAnalyzer().analyze(create_frame())

    assert 0.0 <= result["quality"] <= 1.0
