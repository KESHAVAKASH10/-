
from engine.pose.pose_frame import AIFrame


class CameraSetupAnalyzer:
    """
    Heuristic camera setup assessment using normalized pose landmarks.

    Provides framing, visibility, and centering feedback.
    This is not a calibrated camera or biomechanical assessment.
    """

    IMPORTANT_LANDMARKS = {
        "left_shoulder",
        "right_shoulder",
        "left_hip",
        "right_hip",
        "left_knee",
        "right_knee",
        "left_ankle",
        "right_ankle",
    }

    def analyze(self, frame: AIFrame):
        landmarks = frame.pose.landmarks

        if not landmarks:
            return {
                "ready": False,
                "quality": 0.0,
                "feedback": [
                    "No person detected. Move into camera view."
                ],
                "evidence": {},
            }

        visible = [
            landmark
            for landmark in landmarks
            if landmark.visibility >= 0.5
        ]

        important_visible = [
            landmark
            for landmark in landmarks
            if landmark.name in self.IMPORTANT_LANDMARKS
            and landmark.visibility >= 0.5
        ]

        xs = [point.x for point in visible]
        ys = [point.y for point in visible]

        if not xs or not ys:
            return {
                "ready": False,
                "quality": 0.0,
                "feedback": [
                    "Landmarks are not sufficiently visible."
                ],
                "evidence": {},
            }

        body_width = max(xs) - min(xs)
        body_height = max(ys) - min(ys)

        center_x = (min(xs) + max(xs)) / 2
        center_y = (min(ys) + max(ys)) / 2

        feedback = []

        if center_x < 0.35 or center_x > 0.65:
            feedback.append(
                "Move toward the center of the camera frame."
            )

        if body_height < 0.35:
            feedback.append(
                "Move closer to the camera so your body is larger in frame."
            )

        if body_height > 0.95 or min(ys) < 0.02 or max(ys) > 0.98:
            feedback.append(
                "Your body may be cropped. Move farther back or adjust the camera."
            )

        if len(important_visible) < 6:
            feedback.append(
                "Important joints are not fully visible. "
                "Adjust camera position and lighting."
            )

        visibility_ratio = len(visible) / len(landmarks)

        important_ratio = (
            len(important_visible) / len(self.IMPORTANT_LANDMARKS)
        )

        centering_score = max(
            0.0,
            1.0 - abs(center_x - 0.5) * 2,
        )

        framing_score = 1.0

        if body_height < 0.35:
            framing_score = 0.5

        if body_height > 0.95:
            framing_score = 0.5

        quality = (
            visibility_ratio * 0.4
            + important_ratio * 0.35
            + centering_score * 0.15
            + framing_score * 0.1
        )

        quality = max(0.0, min(1.0, quality))

        if not feedback:
            feedback.append(
                "Camera framing looks suitable for movement tracking."
            )

        return {
            "ready": (
                visibility_ratio >= 0.7
                and important_ratio >= 0.75
                and body_height >= 0.35
            ),
            "quality": round(quality, 3),
            "feedback": feedback,
            "evidence": {
                "visible_landmark_ratio": round(
                    visibility_ratio, 3
                ),
                "important_landmark_ratio": round(
                    important_ratio, 3
                ),
                "body_width": round(body_width, 3),
                "body_height": round(body_height, 3),
                "center_x": round(center_x, 3),
                "center_y": round(center_y, 3),
            },
        }
