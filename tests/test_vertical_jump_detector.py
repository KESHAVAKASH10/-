
from engine.analyzers.vertical_jump_detector import VerticalJumpDetector


def simulate(detector, hip_positions):
    for hip_y in hip_positions:
        detector.update(hip_y)


def test_starts_with_zero_jumps():
    detector = VerticalJumpDetector()
    assert detector.total_jumps == 0


def test_initial_position_establishes_baseline():
    detector = VerticalJumpDetector()
    detector.update(0.5)

    assert detector.baseline_hip_y == 0.5
    assert detector.total_jumps == 0


def test_one_complete_vertical_jump_counts_one():
    detector = VerticalJumpDetector()

    simulate(detector, [
        0.50,
        0.49,
        0.46,
        0.40,
        0.35,
        0.38,
        0.44,
        0.48,
        0.50
    ])

    assert detector.total_jumps == 1


def test_two_complete_jumps_count_two():
    detector = VerticalJumpDetector()

    simulate(detector, [
        0.50,
        0.46,
        0.40,
        0.35,
        0.40,
        0.46,
        0.50,
        0.46,
        0.39,
        0.34,
        0.40,
        0.46,
        0.50
    ])

    assert detector.total_jumps == 2


def test_small_hip_movement_does_not_count():
    detector = VerticalJumpDetector()

    simulate(detector, [
        0.50,
        0.49,
        0.48,
        0.49,
        0.50
    ])

    assert detector.total_jumps == 0


def test_incomplete_jump_does_not_count():
    detector = VerticalJumpDetector()

    simulate(detector, [
        0.50,
        0.46,
        0.40,
        0.35
    ])

    assert detector.total_jumps == 0


def test_jump_details_are_recorded():
    detector = VerticalJumpDetector()

    simulate(detector, [
        0.50,
        0.46,
        0.40,
        0.35,
        0.40,
        0.46,
        0.50
    ])

    assert len(detector.rep_details) == 1
    assert detector.rep_details[0]["jump"] == 1
    assert "maximum_hip_rise_normalized" in detector.rep_details[0]


def test_missing_hip_position_is_skipped():
    detector = VerticalJumpDetector()

    simulate(detector, [
        0.50,
        0.46,
        0.40,
        None,
        0.35,
        0.40,
        0.46,
        0.50
    ])

    assert detector.total_jumps == 1
    assert detector.frames_skipped == 1


def test_low_visibility_is_skipped():
    detector = VerticalJumpDetector()

    detector.update(0.50)
    detector.update(0.40, visibility=0.2)

    assert detector.total_jumps == 0
    assert detector.frames_skipped == 1


def test_assessment_contains_exercise_name():
    detector = VerticalJumpDetector()

    assessment = detector.get_assessment()

    assert assessment["exercise"] == "vertical_jump"


def test_jump_height_is_positive():
    detector = VerticalJumpDetector()

    simulate(detector, [
        0.50,
        0.46,
        0.40,
        0.35,
        0.40,
        0.46,
        0.50
    ])

    assert detector.rep_details[0]["maximum_hip_rise_normalized"] > 0


def test_extreme_hip_position_jump_is_ignored():
    detector = VerticalJumpDetector()

    detector.update(0.50)
    detector.update(0.20)

    assert detector.total_jumps == 0
    assert detector.frames_skipped == 1


def test_reliable_jump_count_is_reported():
    detector = VerticalJumpDetector()

    simulate(detector, [
        0.50,
        0.46,
        0.40,
        0.35,
        0.40,
        0.46,
        0.50
    ])

    assessment = detector.get_assessment()

    assert assessment["reliable_jumps"] == 1
