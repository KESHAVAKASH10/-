
from typing import Optional

from engine.pose.pose_frame import AIFrame


class TemporalAnalyzer:
    """
    Tracks movement phase transitions, repetition progress,
    phase duration, and timestamped events across AI frames.

    Exercise-specific detectors can supply their observed phases.
    This class provides shared temporal tracking.
    """

    def __init__(self):
        self.previous_phase = "unknown"
        self.current_rep = 0
        self.phase_start_ms: Optional[int] = None
        self.last_timestamp_ms: Optional[int] = None
        self.last_event = None

    def update(
        self,
        frame: AIFrame,
        observed_phase: Optional[str] = None,
        repetition: Optional[int] = None,
        rep_completed: bool = False,
    ) -> AIFrame:

        timestamp = frame.timestamp_ms
        events = []

        # Use supplied phase, otherwise preserve current phase.
        phase = observed_phase or self.previous_phase

        # Detect phase transitions.
        if phase != self.previous_phase:

            if self.previous_phase != "unknown":
                events.append(
                    f"phase_ended:{self.previous_phase}"
                )

            events.append(f"phase_started:{phase}")

            self.phase_start_ms = timestamp
            self.previous_phase = phase

        # Track repetition count.
        if repetition is not None:
            self.current_rep = max(
                self.current_rep,
                repetition,
            )

        if rep_completed:
            self.current_rep += 1
            events.append("rep_completed")

        # Calculate duration of current phase.
        phase_duration_ms = 0

        if self.phase_start_ms is not None:
            phase_duration_ms = max(
                0,
                timestamp - self.phase_start_ms,
            )

        # Detect timestamp gaps.
        if self.last_timestamp_ms is not None:
            frame_gap_ms = timestamp - self.last_timestamp_ms

            if frame_gap_ms > 250:
                events.append("large_frame_gap")

            if frame_gap_ms < 0:
                events.append("timestamp_reversed")

        self.last_timestamp_ms = timestamp

        frame.movement.phase = phase
        frame.movement.repetition = self.current_rep
        frame.movement.rep_status = (
            "completed" if rep_completed else "in_progress"
        )
        frame.movement.events.extend(events)

        frame.metrics["phase_duration_ms"] = float(
            phase_duration_ms
        )

        frame.metrics["rep_count"] = float(
            self.current_rep
        )

        return frame

    def reset(self):
        """Reset temporal state before a new video or session."""
        self.previous_phase = "unknown"
        self.current_rep = 0
        self.phase_start_ms = None
        self.last_timestamp_ms = None
        self.last_event = None
