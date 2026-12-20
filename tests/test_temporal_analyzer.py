
from engine.pose.pose_frame import AIFrame, PoseData
from engine.tracking.temporal_analyzer import TemporalAnalyzer


def create_frame(timestamp):
    return AIFrame(
        exercise="squat",
        timestamp_ms=timestamp,
        frame_id=timestamp,
        pose=PoseData(),
    )


def test_initial_phase_transition():
    analyzer = TemporalAnalyzer()

    frame = analyzer.update(
        create_frame(100),
        observed_phase="descending",
    )

    assert frame.movement.phase == "descending"
    assert "phase_started:descending" in frame.movement.events


def test_phase_transition_generates_events():
    analyzer = TemporalAnalyzer()

    analyzer.update(create_frame(100), "descending")

    frame = analyzer.update(
        create_frame(200),
        observed_phase="ascending",
    )

    assert "phase_ended:descending" in frame.movement.events
    assert "phase_started:ascending" in frame.movement.events


def test_phase_duration_is_tracked():
    analyzer = TemporalAnalyzer()

    analyzer.update(create_frame(100), "descending")

    frame = analyzer.update(
        create_frame(350),
        observed_phase="descending",
    )

    assert frame.metrics["phase_duration_ms"] == 250


def test_repetition_count_is_tracked():
    analyzer = TemporalAnalyzer()

    frame = analyzer.update(
        create_frame(100),
        observed_phase="ascending",
        rep_completed=True,
    )

    assert frame.movement.repetition == 1
    assert frame.metrics["rep_count"] == 1
    assert "rep_completed" in frame.movement.events


def test_external_rep_count_is_supported():
    analyzer = TemporalAnalyzer()

    frame = analyzer.update(
        create_frame(100),
        observed_phase="top",
        repetition=5,
    )

    assert frame.movement.repetition == 5


def test_large_frame_gap_generates_warning_event():
    analyzer = TemporalAnalyzer()

    analyzer.update(create_frame(100), "top")

    frame = analyzer.update(
        create_frame(500),
        observed_phase="descending",
    )

    assert "large_frame_gap" in frame.movement.events


def test_reset_clears_temporal_state():
    analyzer = TemporalAnalyzer()

    analyzer.update(
        create_frame(100),
        observed_phase="descending",
        rep_completed=True,
    )

    analyzer.reset()

    frame = analyzer.update(create_frame(200))

    assert analyzer.current_rep == 0
    assert frame.movement.phase == "unknown"
