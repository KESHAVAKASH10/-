
from engine.analyzers.pushup_detector import PushupDetector


def simulate(detector, angles):
    for angle in angles:
        detector.update(angle)


def test_starts_with_zero_reps():
    detector = PushupDetector()
    assert detector.total_reps == 0


def test_one_complete_pushup_counts_one_rep():
    detector = PushupDetector()
    simulate(detector, [170, 140, 80, 100, 160])
    assert detector.total_reps == 1


def test_two_complete_pushups_count_two_reps():
    detector = PushupDetector()

    simulate(
        detector,
        [170, 140, 80, 100, 160,
         140, 80, 100, 160]
    )

    assert detector.total_reps == 2


def test_shallow_pushup_does_not_count():
    detector = PushupDetector()
    simulate(detector, [170, 140, 110, 130, 160])
    assert detector.total_reps == 0


def test_incomplete_pushup_does_not_count():
    detector = PushupDetector()
    simulate(detector, [170, 140, 80, 100])
    assert detector.total_reps == 0


def test_rep_details_are_recorded():
    detector = PushupDetector()
    simulate(detector, [170, 140, 80, 100, 160])

    assessment = detector.get_assessment()

    assert len(assessment["rep_details"]) == 1
    assert assessment["rep_details"][0]["valid_depth"] is True
    assert assessment["rep_details"][0]["valid_duration"] is True
    assert assessment["rep_details"][0]["movement_reliable"] is True


def test_missing_angle_does_not_count():
    detector = PushupDetector()
    simulate(detector, [170, None, 140, 80, 100, 160])
    assert detector.total_reps == 1


def test_assessment_contains_exercise_name():
    detector = PushupDetector()

    assessment = detector.get_assessment()

    assert assessment["exercise"] == "pushup"
    assert "rep_details" in assessment
    assert "reliable_reps" in assessment


def test_extremely_long_rep_is_reset():
    detector = PushupDetector()

    detector.update(140)

    for _ in range(181):
        detector.update(100)

    assert detector.total_reps == 0
    assert detector.current_rep_frames <= detector.MAX_REP_FRAMES


def test_extreme_angle_jump_is_ignored():
    detector = PushupDetector()

    detector.update(170)
    detector.update(140)
    detector.update(10)

    assert detector.frames_skipped == 1
    assert detector.total_reps == 0


def test_body_alignment_is_calculated():
    angle = PushupDetector.calculate_body_alignment(
        (0, 0),
        (1, 0),
        (2, 0)
    )

    assert angle == 180


def test_low_visibility_is_ignored():
    detector = PushupDetector()

    detector.update(170, visibility=0.2)

    assert detector.frames_skipped == 1
    assert detector.total_reps == 0


def test_bad_body_alignment_adds_warning():
    detector = PushupDetector()

    simulate(detector, [170, 140, 80, 100, 160])

    # Add poor alignment metrics to a separate rep.
    detector.reset_rep()

    for angle in [140, 80, 100, 160]:
        detector.update(angle, body_alignment=120)

    assessment = detector.get_assessment()

    assert assessment["rep_details"][-1]["body_alignment_valid"] is False
    assert assessment["rep_details"][-1]["form_warning"] is not None


def test_incomplete_attempt_then_valid_rep():
    detector = PushupDetector()

    simulate(detector, [170, 140, 80, 100])
    simulate(detector, [140, 80, 100, 160])

    assert detector.total_reps == 1


def test_multiple_reps_have_separate_details():
    detector = PushupDetector()

    simulate(
        detector,
        [170, 140, 80, 100, 160,
         140, 80, 100, 160]
    )

    assessment = detector.get_assessment()

    assert len(assessment["rep_details"]) == 2
    assert assessment["rep_details"][0]["rep"] == 1
    assert assessment["rep_details"][1]["rep"] == 2
