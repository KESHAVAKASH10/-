
from engine.tracking.movement_consistency import analyze_movement


def test_analyze_consistent_squat_movement():
    angles = [
        170, 155, 140, 120, 100, 85,
        90, 105, 125, 145, 160, 170,
    ]

    result = analyze_movement(angles)

    assert result["valid"] is True
    assert result["minimum_knee_angle"] == 85
    assert result["maximum_knee_angle"] == 170
    assert result["movement_range"] == 85
    assert result["sudden_angle_jump_count"] == 0
    assert result["reliable"] is True


def test_detects_sudden_angle_jumps():
    angles = [170, 150, 130, 90, 60, 110, 140, 165]

    result = analyze_movement(angles)

    assert result["valid"] is True
    assert result["sudden_angle_jump_count"] > 0
    assert result["maximum_angle_jump"] >= 25


def test_insufficient_samples_returns_invalid():
    result = analyze_movement([170, 140, 100])

    assert result["valid"] is False
    assert result["frames_analyzed"] == 3


def test_small_angle_range_warns():
    angles = [170, 168, 166, 165, 167, 169]

    result = analyze_movement(angles)

    assert result["valid"] is True
    assert result["reliable"] is False
    assert result["movement_range"] < 20


def test_reports_descent_and_ascent_frames():
    angles = [170, 150, 120, 90, 110, 140, 170]

    result = analyze_movement(angles)

    assert result["bottom_frame_index"] == 3
    assert result["descent_frames"] == 4
    assert result["ascent_frames"] == 4


def test_returns_feedback():
    result = analyze_movement([170, 155, 140, 120, 100, 85, 110, 145, 170])

    assert isinstance(result["feedback"], list)
    assert len(result["feedback"]) > 0


def test_large_angle_jump_marks_movement_unreliable():
    angles = [170, 150, 130, 90, 60, 120, 140, 165]

    result = analyze_movement(angles)

    assert result["valid"] is True
    assert result["maximum_angle_jump"] > 45
    assert result["reliable"] is False


def test_normal_movement_remains_reliable():
    angles = [
        170, 155, 140, 120, 100, 85,
        90, 105, 125, 145, 160, 170,
    ]

    result = analyze_movement(angles)

    assert result["reliable"] is True
    assert result["maximum_angle_jump"] <= 45


def test_large_jump_produces_reliability_feedback():
    angles = [170, 150, 130, 90, 60, 120, 140, 165]

    result = analyze_movement(angles)

    assert any(
        "unreliable" in message.lower()
        or "tracking noise" in message.lower()
        for message in result["feedback"]
    )

