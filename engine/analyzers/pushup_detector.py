
import argparse
import json
import math
import time
from pathlib import Path

import cv2
import mediapipe as mp


class PushupDetector:
    TOP_ANGLE = 150
    BOTTOM_ANGLE = 90
    MAX_REP_FRAMES = 180
    MIN_REP_FRAMES = 3
    MIN_VISIBILITY = 0.5
    MAX_SINGLE_FRAME_JUMP = 75

    def __init__(self):
        self.total_reps = 0
        self.state = "top"

        self.current_rep_min_angle = 180
        self.current_rep_frames = 0
        self.current_rep_alignment = []
        self.current_rep_angles = []

        self.rep_details = []
        self.frames_analyzed = 0
        self.frames_skipped = 0

        self.previous_angle = None

    @staticmethod
    def calculate_angle(a, b, c):
        radians = math.atan2(c[1] - b[1], c[0] - b[0]) - math.atan2(
            a[1] - b[1], a[0] - b[0]
        )

        angle = abs(math.degrees(radians))

        if angle > 180:
            angle = 360 - angle

        return angle

    @staticmethod
    def calculate_body_alignment(shoulder, hip, ankle):
        """
        Calculate shoulder-hip-ankle alignment angle.
        A straighter body is closer to 180 degrees.
        """
        return PushupDetector.calculate_angle(
            shoulder, hip, ankle
        )

    def reset_rep(self):
        self.state = "top"
        self.current_rep_min_angle = 180
        self.current_rep_frames = 0
        self.current_rep_alignment = []
        self.current_rep_angles = []

    def update(self, elbow_angle, body_alignment=None, visibility=1.0):
        if elbow_angle is None:
            self.frames_skipped += 1
            return

        if visibility < self.MIN_VISIBILITY:
            self.frames_skipped += 1
            return

        # Reject isolated, extreme landmark jumps.
        if self.previous_angle is not None:
            jump = abs(elbow_angle - self.previous_angle)

            if jump > self.MAX_SINGLE_FRAME_JUMP:
                self.frames_skipped += 1
                return

        self.previous_angle = elbow_angle
        self.frames_analyzed += 1

        if self.state == "top":
            if elbow_angle < self.TOP_ANGLE:
                self.state = "descending"
                self.current_rep_min_angle = elbow_angle
                self.current_rep_frames = 1
                self.current_rep_angles = [elbow_angle]

                if body_alignment is not None:
                    self.current_rep_alignment.append(body_alignment)

        elif self.state in ("descending", "bottom", "ascending"):
            self.current_rep_frames += 1

            self.current_rep_min_angle = min(
                self.current_rep_min_angle, elbow_angle
            )

            self.current_rep_angles.append(elbow_angle)

            if body_alignment is not None:
                self.current_rep_alignment.append(body_alignment)

            # Prevent a stuck or excessively long movement
            # from being counted as a normal repetition.
            if self.current_rep_frames > self.MAX_REP_FRAMES:
                self.reset_rep()
                return

            if self.state == "descending":
                if elbow_angle <= self.BOTTOM_ANGLE:
                    self.state = "bottom"

            elif self.state == "bottom":
                if elbow_angle >= self.BOTTOM_ANGLE + 10:
                    self.state = "ascending"

            elif self.state == "ascending":
                if elbow_angle >= self.TOP_ANGLE:
                    self.finish_rep()

    def finish_rep(self):
        depth_valid = (
            self.current_rep_min_angle <= self.BOTTOM_ANGLE
        )

        duration_valid = (
            self.MIN_REP_FRAMES
            <= self.current_rep_frames
            <= self.MAX_REP_FRAMES
        )

        alignment_average = None

        if self.current_rep_alignment:
            alignment_average = round(
                sum(self.current_rep_alignment)
                / len(self.current_rep_alignment),
                2
            )

        alignment_valid = (
            alignment_average is None
            or alignment_average >= 150
        )

        valid = depth_valid and duration_valid

        self.total_reps += 1

        self.rep_details.append({
            "rep": self.total_reps,
            "minimum_elbow_angle": round(
                self.current_rep_min_angle, 2
            ),
            "frames_analyzed": self.current_rep_frames,
            "valid_depth": depth_valid,
            "valid_duration": duration_valid,
            "average_body_alignment": alignment_average,
            "body_alignment_valid": alignment_valid,
            "movement_reliable": valid,
            "form_warning": (
                None if alignment_valid
                else "Body alignment may be insufficient."
            )
        })

        self.reset_rep()

    def get_assessment(self):
        reliable_reps = sum(
            1 for rep in self.rep_details
            if rep["movement_reliable"]
        )

        return {
            "exercise": "pushup",
            "total_reps": self.total_reps,
            "reliable_reps": reliable_reps,
            "frames_analyzed": self.frames_analyzed,
            "frames_skipped": self.frames_skipped,
            "rep_details": self.rep_details,
            "assessment": (
                "Pose-based push-up movement analysis using elbow angles "
                "and body alignment heuristics. Not a medically validated "
                "form assessment."
            )
        }


def process_video(video_source, webcam=False):
    detector = PushupDetector()

    pose_module = mp.solutions.pose
    drawing = mp.solutions.drawing_utils

    cap = cv2.VideoCapture(0 if webcam else video_source)

    if not cap.isOpened():
        raise RuntimeError("Could not open video source.")

    start_time = time.time()

    with pose_module.Pose(
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5
    ) as pose:

        while cap.isOpened():
            success, frame = cap.read()

            if not success:
                break

            image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            results = pose.process(image_rgb)

            elbow_angle = None
            body_alignment = None
            visibility = 0.0

            if results.pose_landmarks:
                landmarks = results.pose_landmarks.landmark

                shoulder = landmarks[
                    pose_module.PoseLandmark.RIGHT_SHOULDER
                ]
                elbow = landmarks[
                    pose_module.PoseLandmark.RIGHT_ELBOW
                ]
                wrist = landmarks[
                    pose_module.PoseLandmark.RIGHT_WRIST
                ]
                hip = landmarks[
                    pose_module.PoseLandmark.RIGHT_HIP
                ]
                ankle = landmarks[
                    pose_module.PoseLandmark.RIGHT_ANKLE
                ]

                visibility = min(
                    shoulder.visibility,
                    elbow.visibility,
                    wrist.visibility,
                    hip.visibility,
                    ankle.visibility
                )

                if visibility >= detector.MIN_VISIBILITY:
                    elbow_angle = detector.calculate_angle(
                        (shoulder.x, shoulder.y),
                        (elbow.x, elbow.y),
                        (wrist.x, wrist.y)
                    )

                    body_alignment = detector.calculate_body_alignment(
                        (shoulder.x, shoulder.y),
                        (hip.x, hip.y),
                        (ankle.x, ankle.y)
                    )

                    detector.update(
                        elbow_angle,
                        body_alignment,
                        visibility
                    )
                else:
                    detector.update(None)

                drawing.draw_landmarks(
                    frame,
                    results.pose_landmarks,
                    pose_module.POSE_CONNECTIONS
                )

            cv2.putText(
                frame,
                f"Push-ups: {detector.total_reps}",
                (30, 50),
                cv2.FONT_HERSHEY_SIMPLEX,
                1,
                (0, 255, 0),
                2
            )

            if elbow_angle is not None:
                cv2.putText(
                    frame,
                    f"Elbow Angle: {int(elbow_angle)}",
                    (30, 90),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (255, 255, 0),
                    2
                )

            cv2.imshow("Thiran AI - Push-up Detection", frame)

            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

    cap.release()
    cv2.destroyAllWindows()

    assessment = detector.get_assessment()
    assessment["processing_seconds"] = round(
        time.time() - start_time, 2
    )

    output_path = Path("pushup_assessment.json")
    output_path.write_text(json.dumps(assessment, indent=4))

    print(json.dumps(assessment, indent=4))
    print(f"\nAssessment saved to {output_path.resolve()}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Thiran AI Push-up Detection"
    )

    parser.add_argument("--video", type=str)
    parser.add_argument("--webcam", action="store_true")

    args = parser.parse_args()

    if not args.video and not args.webcam:
        parser.error("Provide --video PATH or --webcam")

    process_video(args.video, args.webcam)
