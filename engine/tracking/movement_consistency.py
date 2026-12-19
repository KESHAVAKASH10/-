
"""
Temporal movement analysis using a sequence of joint angles.

This module provides heuristic movement consistency metrics.
It is not a medically validated movement-quality assessment.
"""


def analyze_movement(
    knee_angles,
    min_samples=5,
    jump_threshold=25,
    min_movement_range=20,
    direction_tolerance=3,
):
    """
    Analyze knee-angle changes over one movement repetition.

    Args:
        knee_angles: Time-ordered knee angles in degrees.
        min_samples: Minimum samples for analysis.
        jump_threshold: Angle change above this is a possible tracking jump.
        min_movement_range: Minimum angle range needed to identify movement.
        direction_tolerance: Ignore tiny changes within this tolerance.

    Returns:
        Dictionary containing movement metrics and reliability warnings.
    """

    angles = [
        float(angle)
        for angle in knee_angles
        if angle is not None
    ]

    if len(angles) < min_samples:
        return {
            "valid": False,
            "frames_analyzed": len(angles),
            "feedback": [
                "Insufficient angle samples for movement analysis."
            ],
        }

    minimum_angle = min(angles)
    maximum_angle = max(angles)
    movement_range = maximum_angle - minimum_angle

    # Angle changes between consecutive frames
    angle_changes = [
        angles[i] - angles[i - 1]
        for i in range(1, len(angles))
    ]

    # Detect unusually large changes that may be tracking noise
    sudden_jumps = [
        change
        for change in angle_changes
        if abs(change) > jump_threshold
    ]

    # The deepest measured position separates descent and ascent
    bottom_index = angles.index(minimum_angle)

    descent_angles = angles[:bottom_index + 1]
    ascent_angles = angles[bottom_index:]

    # During descent, knee angle should generally decrease
    descent_changes = [
        descent_angles[i] - descent_angles[i - 1]
        for i in range(1, len(descent_angles))
    ]

    # During ascent, knee angle should generally increase
    ascent_changes = [
        ascent_angles[i] - ascent_angles[i - 1]
        for i in range(1, len(ascent_angles))
    ]

    expected_changes = (
        sum(
            1 for change in descent_changes
            if change < -direction_tolerance
        )
        +
        sum(
            1 for change in ascent_changes
            if change > direction_tolerance
        )
    )

    significant_changes = sum(
        1 for change in angle_changes
        if abs(change) > direction_tolerance
    )

    direction_consistency = (
        round(
            expected_changes / significant_changes * 100,
            1,
        )
        if significant_changes
        else 0.0
    )

    feedback = []

    if movement_range < min_movement_range:
        feedback.append(
            "The measured angle range was small. "
            "A complete movement may not have been captured."
        )

    if sudden_jumps:
        feedback.append(
            "Sudden angle changes detected. "
            "Possible pose-tracking noise or rapid movement."
        )

    if direction_consistency < 70:
        feedback.append(
            "Movement direction was irregular. "
            "Review the angle sequence and tracking quality."
        )

    # Calculate the largest frame-to-frame angle change
    maximum_jump = (
        max(abs(change) for change in angle_changes)
        if angle_changes
        else 0.0
    )

    # Flag excessive tracking jumps
    too_many_jumps = len(sudden_jumps) > max(
        1,
        int(len(angle_changes) * 0.2),
    )

    # Heuristic threshold, not a validated clinical limit
    large_jump_detected = maximum_jump > 45

    reliable = (
        movement_range >= min_movement_range
        and not too_many_jumps
        and not large_jump_detected
    )

    if large_jump_detected:
        feedback.append(
            "A very large angle jump was detected. "
            "Movement metrics may be unreliable due to tracking noise "
            "or rapid movement."
        )
    elif too_many_jumps:
        feedback.append(
            "Frequent sudden angle changes detected. "
            "Review pose tracking quality."
        )

    if not feedback:
        feedback.append(
            "Movement angle sequence showed a generally consistent "
            "descent and ascent pattern."
        )

    return {
        "valid": True,
        "frames_analyzed": len(angles),
        "minimum_knee_angle": round(minimum_angle, 1),
        "maximum_knee_angle": round(maximum_angle, 1),
        "movement_range": round(movement_range, 1),
        "bottom_frame_index": bottom_index,
        "descent_frames": len(descent_angles),
        "ascent_frames": len(ascent_angles),
        "sudden_angle_jump_count": len(sudden_jumps),
        "maximum_angle_jump": round(maximum_jump, 1),
        "direction_consistency_percent": direction_consistency,
        "reliable": reliable,
        "feedback": feedback,
    }
