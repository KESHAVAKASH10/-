
import pytest

from engine.pose.pose_frame import (
    AIFrame,
    Landmark,
    PoseData,
    MovementData,
    TrustData,
)

from engine.tracking.trust_analyzer import TrustAnalyzer


def create_frame(
    landmark_count=33,
    visibility=0.95,
    events=None,
):
    landmarks = [
        Landmark(
            name=f"landmark_{index}",
            x=0.5,
            y=0.5,
            z=0.0,
            visibility=visibility,
        )
        for index in range(landmark_count)
    ]

    return AIFrame(
        exercise="squat",
        timestamp_ms=1000,
        frame_id=10,
        pose=PoseData(landmarks, visibility),
        movement=MovementData(
            phase="descending",
            events=events or [],
        ),
        trust=TrustData(),
    )


def test_high_quality_pose_has_high_reliability():
    analyzer = TrustAnalyzer()

    frame = analyzer.analyze(create_frame())

    assert frame.trust.reliability > 0.9
    assert frame.trust.warnings == []


def test_missing_pose_has_zero_reliability():
    analyzer = TrustAnalyzer()

    frame = analyzer.analyze(create_frame(landmark_count=0))

    assert frame.trust.reliability == 0.0
    assert "pose_not_detected" in frame.trust.warnings


def test_insufficient_landmarks_generates_warning():
    analyzer = TrustAnalyzer()

    frame = analyzer.analyze(
        create_frame(landmark_count=10)
    )

    assert "insufficient_landmark_coverage" in (
        frame.trust.warnings
    )


def test_low_visibility_generates_warning():
    analyzer = TrustAnalyzer()

    frame = analyzer.analyze(
        create_frame(visibility=0.2)
    )

    assert "low_average_visibility" in frame.trust.warnings
    assert frame.trust.reliability < 0.5


def test_large_frame_gap_reduces_reliability():
    analyzer = TrustAnalyzer()

    normal_frame = analyzer.analyze(create_frame())

    gap_frame = analyzer.analyze(
        create_frame(events=["large_frame_gap"])
    )

    assert gap_frame.trust.reliability < (
        normal_frame.trust.reliability
    )

    assert "temporal_frame_gap" in gap_frame.trust.warnings


def test_evidence_is_populated():
    analyzer = TrustAnalyzer()

    frame = analyzer.analyze(create_frame())

    assert frame.trust.evidence["landmark_count"] == 33
    assert frame.trust.evidence["visible_landmark_count"] == 33
    assert frame.trust.evidence["landmark_coverage"] == 1.0


def test_reversed_timestamp_reduces_reliability():
    analyzer = TrustAnalyzer()

    frame = analyzer.analyze(
        create_frame(events=["timestamp_reversed"])
    )

    assert frame.trust.reliability < 0.95
    assert "invalid_timestamp_order" in frame.trust.warnings


def test_reliability_stays_in_valid_range():
    analyzer = TrustAnalyzer()

    frame = analyzer.analyze(
        create_frame(visibility=1.0)
    )

    assert 0.0 <= frame.trust.reliability <= 1.0
