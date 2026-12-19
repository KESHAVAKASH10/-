
"""
Thiran AI - Squat Form Analyzer

Analyzes MediaPipe pose landmarks to provide basic squat form feedback.
This is a heuristic movement assessment, not medical advice or a validated
biomechanical assessment.

Input:
    MediaPipe Pose landmarks for a single frame.

Output:
    Knee angles, torso lean, visibility confidence and feedback.
"""

import math
from typing import Dict, List, Optional


# MediaPipe Pose landmark indices
LANDMARKS = {
    "left_shoulder": 11,
    "right_shoulder": 12,
    "left_hip": 23,
    "right_hip": 24,
    "left_knee": 25,
    "right_knee": 26,
    "left_ankle": 27,
    "right_ankle": 28,
}


def calculate_angle(a, b, c) -> Optional[float]:
    """
    Calculate angle ABC in degrees.
    Returns None if points are invalid.
    """

    try:
        ba = (a[0] - b[0], a[1] - b[1])
        bc = (c[0] - b[0], c[1] - b[1])

        dot = ba[0] * bc[0] + ba[1] * bc[1]

        mag_ba = math.sqrt(ba[0] ** 2 + ba[1] ** 2)
        mag_bc = math.sqrt(bc[0] ** 2 + bc[1] ** 2)

        if mag_ba == 0 or mag_bc == 0:
            return None

        cosine = dot / (mag_ba * mag_bc)
        cosine = max(-1.0, min(1.0, cosine))

        return round(math.degrees(math.acos(cosine)), 1)

    except (TypeError, ValueError, IndexError):
        return None


def get_landmark(landmarks, index):
    """
    Return normalized x, y, z, visibility for a landmark.
    """

    point = landmarks[index]

    return (
        float(point.x),
        float(point.y),
        float(point.z),
        float(getattr(point, "visibility", 1.0)),
    )


def midpoint(a, b):
    return (
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
    )


class SquatFormAnalyzer:

    def __init__(self):
        self.feedback_history = []

    def analyze(self, landmarks) -> Dict:
        """
        Analyze a single pose frame.

        landmarks:
            MediaPipe pose_landmarks.landmark

        Returns:
            Dictionary containing metrics and feedback.
        """

        feedback = []

        try:
            points = {
                name: get_landmark(landmarks, index)
                for name, index in LANDMARKS.items()
            }

            # Check if the required landmarks are visible
            visibility_values = [
                point[3] for point in points.values()
            ]

            average_visibility = round(
                sum(visibility_values) / len(visibility_values), 2
            )

            if average_visibility < 0.5:
                return {
                    "valid": False,
                    "confidence": average_visibility,
                    "feedback": [
                        "Body landmarks are not clearly visible. "
                        "Adjust your camera position."
                    ],
                }

            # Remove visibility and z for 2D angle calculations
            p = {
                name: (value[0], value[1])
                for name, value in points.items()
            }

            left_knee_angle = calculate_angle(
                p["left_hip"],
                p["left_knee"],
                p["left_ankle"],
            )

            right_knee_angle = calculate_angle(
                p["right_hip"],
                p["right_knee"],
                p["right_ankle"],
            )

            # Choose the side with better landmark visibility
            left_visibility = min(
                points["left_hip"][3],
                points["left_knee"][3],
                points["left_ankle"][3],
            )

            right_visibility = min(
                points["right_hip"][3],
                points["right_knee"][3],
                points["right_ankle"][3],
            )

            if left_visibility >= right_visibility:
                selected_side = "left"
                knee_angle = left_knee_angle
                hip = p["left_hip"]
                knee = p["left_knee"]
                ankle = p["left_ankle"]
            else:
                selected_side = "right"
                knee_angle = right_knee_angle
                hip = p["right_hip"]
                knee = p["right_knee"]
                ankle = p["right_ankle"]

            # Torso inclination relative to vertical
            shoulder_center = midpoint(
                p["left_shoulder"],
                p["right_shoulder"],
            )

            hip_center = midpoint(
                p["left_hip"],
                p["right_hip"],
            )

            dx = shoulder_center[0] - hip_center[0]
            dy = shoulder_center[1] - hip_center[1]

            torso_lean = round(
                math.degrees(math.atan2(abs(dx), abs(dy))), 1
            )

            # Basic depth proxy using knee angle
            if knee_angle is None:
                depth_status = "unavailable"
            elif knee_angle > 120:
                depth_status = "standing_or_shallow"
            elif knee_angle > 100:
                depth_status = "shallow"
            elif knee_angle > 80:
                depth_status = "moderate"
            else:
                depth_status = "deep"

            # Feedback rules
            if knee_angle is not None:
                if knee_angle > 120:
                    feedback.append(
                        "You appear to be standing or beginning the squat."
                    )

                elif knee_angle > 100:
                    feedback.append(
                        "Try reaching a more consistent squat depth "
                        "if it is comfortable for you."
                    )

            if torso_lean > 45 and knee_angle is not None and knee_angle < 120:
                feedback.append(
                    "Your torso appears to lean forward considerably. "
                    "Check your technique and camera angle."
                )

            # Approximate knee tracking check:
            # This is meaningful mainly in a front-facing view.
            # A side view cannot reliably assess inward/outward knee movement.
            left_hip = p["left_hip"]
            left_knee = p["left_knee"]
            left_ankle = p["left_ankle"]

            right_hip = p["right_hip"]
            right_knee = p["right_knee"]
            right_ankle = p["right_ankle"]

            left_offset = abs(left_knee[0] - left_ankle[0])
            right_offset = abs(right_knee[0] - right_ankle[0])

            alignment_difference = round(
                abs(left_offset - right_offset), 3
            )

            if alignment_difference > 0.08:
                feedback.append(
                    "Your left and right knee tracking looks asymmetric "
                    "in this camera view. Review from a front-facing angle."
                )

            if average_visibility < 0.7:
                feedback.append(
                    "Some landmarks are difficult to track. "
                    "Treat these measurements as less reliable."
                )

            if not feedback:
                feedback.append(
                    "No major movement concerns detected in this frame. "
                    "This does not guarantee correct squat form."
                )

            return {
                "valid": True,
                "confidence": average_visibility,
                "selected_side": selected_side,
                "left_knee_angle": left_knee_angle,
                "right_knee_angle": right_knee_angle,
                "knee_angle": knee_angle,
                "torso_lean_degrees": torso_lean,
                "depth_status": depth_status,
                "alignment_difference": alignment_difference,
                "feedback": feedback,
            }

        except (IndexError, AttributeError, TypeError, ValueError) as error:
            return {
                "valid": False,
                "confidence": 0.0,
                "feedback": [
                    f"Unable to analyze pose landmarks: {error}"
                ],
            }
