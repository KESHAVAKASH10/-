
from engine.pose.pose_frame import AIFrame, PoseData
from engine.tracking.consistency_analyzer import ConsistencyAnalyzer


def create_frame():
    return AIFrame(
        exercise="squat",
        timestamp_ms=1000,
        frame_id=10,
        pose=PoseData(),
    )


def test_consistent_angles_are_reliable():
    analyzer = ConsistencyAnalyzer()

    angles = [170, 160, 145, 125, 105, 90, 105, 125, 145, 160, 170]

    result = analyzer.analyze_angles(angles)

    assert result["valid"] is True
    assert result["reliable"] is True
    assert result["metrics"]["movement_range"] == 80


def test_insufficient_angles_are_invalid():
    analyzer = ConsistencyAnalyzer()

    result = analyzer.analyze_angles([170, 160, 150])

    assert result["valid"] is False
    assert result["reliable"] is False


def test_sudden_angle_jumps_generate_warning():
    analyzer = ConsistencyAnalyzer()

    angles = [170, 160, 140, 100, 150, 120, 90, 110, 150, 170]

    result = analyzer.analyze_angles(angles)

    assert result["valid"] is True
    assert "sudden_angle_jumps" in result["warnings"]


def test_consistency_result_is_attached_to_frame():
    analyzer = ConsistencyAnalyzer()
    frame = create_frame()

    angles = [170, 160, 145, 125, 105, 90, 105, 125, 145, 160, 170]

    analyzer.apply_to_frame(frame, angles)

    assert "movement_consistency" in frame.trust.evidence
    assert frame.trust.evidence["movement_consistency"]["valid"] is True
    assert "movement_range" in frame.metrics


def test_unreliable_result_adds_frame_warning():
    analyzer = ConsistencyAnalyzer()
    frame = create_frame()

    angles = [170, 160, 140, 100, 150, 120, 90, 110, 150, 170]

    analyzer.apply_to_frame(frame, angles)

    result = frame.trust.evidence["movement_consistency"]

    if not result["reliable"]:
        assert "movement_consistency_unreliable" in (
            frame.trust.warnings
        )
