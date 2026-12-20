
import json

from engine.pose.pose_frame import (
    AIFrame,
    Landmark,
    PoseData,
)

from engine.unified_pipeline import UnifiedAIPipeline


def create_frame(timestamp, phase="unknown"):
    landmarks = [
        Landmark(
            name=f"landmark_{i}",
            x=0.5,
            y=0.5,
            z=0.0,
            visibility=0.95,
        )
        for i in range(33)
    ]

    frame = AIFrame(
        exercise="squat",
        timestamp_ms=timestamp,
        frame_id=timestamp,
        pose=PoseData(landmarks, 0.95),
    )

    frame.movement.phase = phase

    return frame


def test_pipeline_processes_frames():
    pipeline = UnifiedAIPipeline()

    frames = [
        create_frame(100),
        create_frame(200),
        create_frame(300),
    ]

    results = list(pipeline.process_frames(frames))

    assert len(results) == 3
    assert results[0].trust.reliability > 0.9
    assert results[1].frame_id == 200


def test_pipeline_applies_temporal_analysis():
    pipeline = UnifiedAIPipeline()

    frames = [
        create_frame(100),
        create_frame(200),
    ]

    def phase_provider(frame):
        if frame.timestamp_ms == 100:
            return {"phase": "descending"}

        return {"phase": "ascending"}

    results = list(
        pipeline.process_frames(
            frames,
            phase_provider=phase_provider,
        )
    )

    assert results[0].movement.phase == "descending"
    assert results[1].movement.phase == "ascending"

    assert "phase_ended:descending" in (
        results[1].movement.events
    )


def test_pipeline_applies_trust_analysis():
    pipeline = UnifiedAIPipeline()

    results = list(
        pipeline.process_frames([create_frame(100)])
    )

    frame = results[0]

    assert frame.trust.reliability > 0.9
    assert frame.trust.evidence["landmark_count"] == 33


def test_pipeline_tracks_completed_repetitions():
    pipeline = UnifiedAIPipeline()

    frames = [
        create_frame(100),
        create_frame(200),
    ]

    def phase_provider(frame):
        if frame.timestamp_ms == 100:
            return {"phase": "ascending"}

        return {
            "phase": "top",
            "rep_completed": True,
        }

    results = list(
        pipeline.process_frames(
            frames,
            phase_provider=phase_provider,
        )
    )

    assert results[1].movement.repetition == 1
    assert "rep_completed" in results[1].movement.events


def test_pipeline_saves_jsonl(tmp_path):
    pipeline = UnifiedAIPipeline()

    frames = [
        create_frame(100),
        create_frame(200),
    ]

    output_path = tmp_path / "assessment.jsonl"

    count = pipeline.save_jsonl(
        pipeline.process_frames(frames),
        str(output_path),
    )

    assert count == 2

    lines = output_path.read_text(
        encoding="utf-8"
    ).splitlines()

    assert len(lines) == 2

    first_frame = json.loads(lines[0])

    assert first_frame["exercise"] == "squat"
    assert first_frame["frame_id"] == 100
    assert "trust" in first_frame
    assert "movement" in first_frame
    assert "pose" in first_frame
