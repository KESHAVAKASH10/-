
from engine.tracking.movement_consistency import analyze_movement


class ConsistencyAnalyzer:
    """
    Integrates existing movement consistency metrics into
    a reusable analyzer interface.

    Currently supports knee-angle sequence analysis.
    """

    def analyze_angles(self, angles):
        result = analyze_movement(angles)

        if not result.get("valid"):
            return {
                "valid": False,
                "reliable": False,
                "warnings": result.get("feedback", []),
                "metrics": {},
            }

        metrics = {
            "movement_range": result["movement_range"],
            "maximum_angle_jump": result["maximum_angle_jump"],
            "direction_consistency_percent": (
                result["direction_consistency_percent"]
            ),
            "sudden_angle_jump_count": (
                result["sudden_angle_jump_count"]
            ),
        }

        warnings = []

        if result["sudden_angle_jump_count"] > 0:
            warnings.append("sudden_angle_jumps")

        if result["direction_consistency_percent"] < 70:
            warnings.append("irregular_movement_direction")

        if not result["reliable"]:
            warnings.append("movement_consistency_unreliable")

        return {
            "valid": True,
            "reliable": result["reliable"],
            "warnings": warnings,
            "metrics": metrics,
            "feedback": result["feedback"],
            "details": result,
        }

    def apply_to_frame(self, frame, angles):
        """
        Attach sequence-level consistency evidence to an AIFrame.

        Note: This is sequence-level evidence. It should not be
        interpreted as an independently calculated per-frame score.
        """

        result = self.analyze_angles(angles)

        frame.trust.evidence["movement_consistency"] = result

        if result["valid"]:
            frame.metrics.update(result["metrics"])

            if not result["reliable"]:
                frame.trust.warnings.append(
                    "movement_consistency_unreliable"
                )

        return frame
