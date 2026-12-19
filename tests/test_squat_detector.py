
import pytest

from engine.analyzers.squat_detector import SquatDetector


def make_features(angle, torso_lean=10):
    return {
        "knee_angle": angle,
        "torso_lean": torso_lean,
        "side": "right",
    }


def run_angles(detector, angles):
    for angle in angles:
        detector.update(make_features(angle))


def test_detector_starts_with_zero_reps():
    detector = SquatDetector()
    assert detector.reps == 0
    assert detector.state == "standing"


def test_detector_has_rep_details_collection():
    detector = SquatDetector()
    assert isinstance(detector.rep_details, list)


def test_detector_has_current_rep_samples():
    detector = SquatDetector()
    assert isinstance(detector.current_rep_samples, list)


def test_one_complete_squat_counts_one_rep():
    detector = SquatDetector()

    run_angles(detector, [170, 110, 90, 85, 110, 160])

    assert detector.reps == 1
    assert detector.state == "standing"
    assert detector.last_rep_depth == 85


def test_incomplete_squat_does_not_count():
    detector = SquatDetector()

    run_angles(detector, [170, 110, 90, 110, 120])

    assert detector.reps == 0


def test_two_complete_squats_count_two_reps():
    detector = SquatDetector()

    run_angles(
        detector,
        [
            170, 110, 90, 85, 110, 160,
            170, 110, 90, 85, 110, 160,
        ],
    )

    assert detector.reps == 2
    assert detector.state == "standing"


def test_missing_features_do_not_count_rep():
    detector = SquatDetector()

    detector.update(None)

    assert detector.reps == 0
    assert detector.state == "standing"


def test_rep_depth_is_tracked():
    detector = SquatDetector()

    run_angles(detector, [170, 115, 95, 75, 110, 165])

    assert detector.reps == 1
    assert detector.last_rep_depth == 75


def make_form_result(angle, torso=15, alignment=0.04, confidence=0.9):
    return {
        "valid": True,
        "knee_angle": angle,
        "torso_lean_degrees": torso,
        "alignment_difference": alignment,
        "confidence": confidence,
        "depth_status": "deep",
        "feedback": [],
    }


def test_rep_assessment_uses_deepest_sample():
    detector = SquatDetector()
    detector.reps = 1

    detector.record_form_sample(make_form_result(90))
    detector.record_form_sample(make_form_result(75))
    detector.record_form_sample(make_form_result(85))

    detector.finish_rep()

    rep = detector.rep_details[0]

    assert rep["valid"] is True
    assert rep["minimum_knee_angle"] == 75
    assert rep["frames_analyzed"] == 3


def test_rep_assessment_averages_tracking_confidence():
    detector = SquatDetector()
    detector.reps = 1

    detector.record_form_sample(make_form_result(80, confidence=0.8))
    detector.record_form_sample(make_form_result(75, confidence=1.0))

    detector.finish_rep()

    assert detector.rep_details[0]["average_tracking_confidence"] == 0.9


def test_finish_rep_clears_samples():
    detector = SquatDetector()
    detector.reps = 1

    detector.record_form_sample(make_form_result(75))
    detector.finish_rep()

    assert detector.current_rep_samples == []


def test_assessment_returns_expected_structure():
    detector = SquatDetector()

    assessment = detector.get_assessment()

    assert assessment["exercise"] == "squat"
    assert assessment["total_reps"] == 0
    assert assessment["rep_details"] == []
    assert isinstance(assessment["session_feedback"], list)

def test_shallow_movement_does_not_count_rep():
    detector = SquatDetector()

    run_angles(detector, [170, 140, 125, 135, 145, 170])

    assert detector.reps == 0
    assert detector.state == "standing"


def test_standing_angle_jitter_does_not_count_rep():
    detector = SquatDetector()

    run_angles(detector, [170, 178, 165, 172, 160, 175, 168, 170])

    assert detector.reps == 0
    assert detector.state == "standing"


def test_squat_without_returning_to_standing_does_not_count():
    detector = SquatDetector()

    run_angles(detector, [170, 110, 90, 85, 110])

    assert detector.reps == 0


def test_incomplete_attempt_followed_by_valid_squat_counts_once():
    detector = SquatDetector()

    run_angles(
        detector,
        [
            # Shallow attempt
            170, 140, 125, 140, 170,

            # One complete squat
            170, 110, 90, 85, 110, 160,
        ],
    )

    assert detector.reps == 1
    assert detector.last_rep_depth == 85
    assert detector.state == "standing"


def test_repeated_standing_movements_do_not_count_reps():
    detector = SquatDetector()

    run_angles(detector, [170, 160, 175, 165, 170, 178, 160, 170])

    assert detector.reps == 0
    assert detector.state == "standing"