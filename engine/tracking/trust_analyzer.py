
from engine.pose.pose_frame import AIFrame


class TrustAnalyzer:
    """
    Estimates frame-level tracking reliability using pose visibility,
    landmark coverage, temporal events, and available movement evidence.

    This is a heuristic reliability estimate, not a calibrated
    probability or medically validated assessment.
    """

    MIN_LANDMARKS = 25
    LOW_VISIBILITY_THRESHOLD = 0.5
    LARGE_FRAME_GAP_EVENT = "large_frame_gap"
    REVERSED_TIMESTAMP_EVENT = "timestamp_reversed"

    def analyze(self, frame: AIFrame) -> AIFrame:
        warnings = []
        evidence = {}

        landmarks = frame.pose.landmarks
        landmark_count = len(landmarks)

        visibility_values = [
            max(0.0, min(1.0, landmark.visibility))
            for landmark in landmarks
        ]

        visible_count = sum(
            value >= self.LOW_VISIBILITY_THRESHOLD
            for value in visibility_values
        )

        average_visibility = (
            sum(visibility_values) / landmark_count
            if landmark_count
            else 0.0
        )

        coverage = min(
            1.0,
            landmark_count / 33.0,
        )

        visible_ratio = (
            visible_count / landmark_count
            if landmark_count
            else 0.0
        )

        evidence["landmark_count"] = landmark_count
        evidence["visible_landmark_count"] = visible_count
        evidence["landmark_coverage"] = coverage
        evidence["average_visibility"] = average_visibility
        evidence["visible_landmark_ratio"] = visible_ratio

        if landmark_count == 0:
            warnings.append("pose_not_detected")

        elif landmark_count < self.MIN_LANDMARKS:
            warnings.append("insufficient_landmark_coverage")

        if average_visibility < self.LOW_VISIBILITY_THRESHOLD:
            warnings.append("low_average_visibility")

        if visible_ratio < 0.7:
            warnings.append("many_landmarks_low_visibility")

        events = frame.movement.events

        if self.LARGE_FRAME_GAP_EVENT in events:
            warnings.append("temporal_frame_gap")

        if self.REVERSED_TIMESTAMP_EVENT in events:
            warnings.append("invalid_timestamp_order")

        # Combine pose quality and landmark coverage.
        reliability = (
            average_visibility * 0.7
            + coverage * 0.3
        )

        # No detected pose means no reliable movement evidence.
        if landmark_count == 0:
            reliability = 0.0

        # Temporal discontinuities reduce confidence.
        if self.LARGE_FRAME_GAP_EVENT in events:
            reliability *= 0.8

        if self.REVERSED_TIMESTAMP_EVENT in events:
            reliability *= 0.5

        reliability = max(
            0.0,
            min(1.0, reliability),
        )

        frame.trust.reliability = reliability
        frame.trust.warnings = list(
            dict.fromkeys(warnings)
        )
        frame.trust.evidence = evidence

        return frame
