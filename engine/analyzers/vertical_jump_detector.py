
import argparse
import json
import time
from pathlib import Path

import cv2
import mediapipe as mp


class VerticalJumpDetector:
    # Pose-based thresholds using normalized vertical hip position.
    TAKEOFF_THRESHOLD = 0.04
    LANDING_THRESHOLD = 0.025

    MIN_AIRBORNE_FRAMES = 3
    MAX_JUMP_FRAMES = 120
    MIN_VISIBILITY = 0.5
    MAX_SINGLE_FRAME_JUMP = 0.12

    def __init__(self):
        self.total_jumps = 0
        self.state = "grounded"

        self.baseline_hip_y = None
        self.previous_hip_y = None

        self.current_jump_frames = 0
        self.current_jump_max_rise = 0.0
        self.current_jump_max_hip_y = None
        self.current_jump_min_hip_y = None

        self.rep_details = []

        self.frames_analyzed = 0
        self.frames_skipped = 0

    def reset_jump(self):
        self.state = "grounded"
        self.current_jump_frames = 0
        self.current_jump_max_rise = 0.0
        self.current_jump_max_hip_y = None
        self.current_jump_min_hip_y = None

    def update(self, hip_y, visibility=1.0):
        if hip_y is None or visibility < self.MIN_VISIBILITY:
            self.frames_skipped += 1
            return

        if self.previous_hip_y is not None:
            frame_jump = abs(hip_y - self.previous_hip_y)

            if frame_jump > self.MAX_SINGLE_FRAME_JUMP:
                self.frames_skipped += 1
                return

        self.previous_hip_y = hip_y
        self.frames_analyzed += 1

        # Establish or slowly update the standing baseline.
        if self.baseline_hip_y is None:
            self.baseline_hip_y = hip_y
            return

        if self.state == "grounded":
            # Update baseline while the person remains near standing height.
            if abs(hip_y - self.baseline_hip_y) < 0.03:
                self.baseline_hip_y = (
                    self.baseline_hip_y * 0.95 + hip_y * 0.05
                )

            # Hip rises above standing baseline -> jump takeoff.
            rise = self.baseline_hip_y - hip_y

            if rise >= self.TAKEOFF_THRESHOLD:
                self.state = "airborne"
                self.current_jump_frames = 1
                self.current_jump_max_rise = rise
                self.current_jump_max_hip_y = hip_y
                self.current_jump_min_hip_y = hip_y

        elif self.state == "airborne":
            self.current_jump_frames += 1

            rise = self.baseline_hip_y - hip_y

            self.current_jump_max_rise = max(
                self.current_jump_max_rise,
                rise
            )

            self.current_jump_max_hip_y = min(
                self.current_jump_max_hip_y,
                hip_y
            )

            self.current_jump_min_hip_y = min(
                self.current_jump_min_hip_y,
                hip_y
            )

            # Avoid counting an unusually long tracking failure as a jump.
            if self.current_jump_frames > self.MAX_JUMP_FRAMES:
                self.reset_jump()
                return

            # Hip returns close to standing baseline -> landing.
            if (
                hip_y >= self.baseline_hip_y - self.LANDING_THRESHOLD
                and self.current_jump_frames >= self.MIN_AIRBORNE_FRAMES
            ):
                self.finish_jump()

    def finish_jump(self):
        duration_valid = (
            self.MIN_AIRBORNE_FRAMES
            <= self.current_jump_frames
            <= self.MAX_JUMP_FRAMES
        )

        height_valid = self.current_jump_max_rise >= self.TAKEOFF_THRESHOLD

        reliable = duration_valid and height_valid

        self.total_jumps += 1

        self.rep_details.append({
            "jump": self.total_jumps,
            "airborne_frames": self.current_jump_frames,
            "maximum_hip_rise_normalized": round(
                self.current_jump_max_rise, 4
            ),
            "duration_valid": duration_valid,
            "height_valid": height_valid,
            "movement_reliable": reliable,
            "assessment_note": (
                "Jump height is estimated from normalized hip displacement "
                "and is not a calibrated physical height measurement."
            )
        })

        self.reset_jump()

    def get_assessment(self):
        reliable_jumps = sum(
            1 for jump in self.rep_details
            if jump["movement_reliable"]
        )

        return {
            "exercise": "vertical_jump",
            "total_jumps": self.total_jumps,
            "reliable_jumps": reliable_jumps,
            "frames_analyzed": self.frames_analyzed,
            "frames_skipped": self.frames_skipped,
            "rep_details": self.rep_details,
            "assessment": (
                "Pose-based vertical jump detection using hip displacement "
                "and landing heuristics. Jump height is an image-normalized "
                "estimate, not a calibrated physical measurement. "
                "Not a medically validated assessment."
            )
        }


def process_video(video_source, webcam=False):
    detector = VerticalJumpDetector()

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

            hip_y = None
            visibility = 0.0

            if results.pose_landmarks:
                landmarks = results.pose_landmarks.landmark

                left_hip = landmarks[
                    pose_module.PoseLandmark.LEFT_HIP
                ]
                right_hip = landmarks[
                    pose_module.PoseLandmark.RIGHT_HIP
                ]

                visibility = min(
                    left_hip.visibility,
                    right_hip.visibility
                )

                if visibility >= detector.MIN_VISIBILITY:
                    # Average both hips for more stable tracking.
                    hip_y = (left_hip.y + right_hip.y) / 2

                    detector.update(
                        hip_y,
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
                f"Vertical Jumps: {detector.total_jumps}",
                (30, 50),
                cv2.FONT_HERSHEY_SIMPLEX,
                1,
                (0, 255, 0),
                2
            )

            if hip_y is not None and detector.baseline_hip_y is not None:
                rise = detector.baseline_hip_y - hip_y

                cv2.putText(
                    frame,
                    f"Hip Rise: {rise:.3f}",
                    (30, 90),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (255, 255, 0),
                    2
                )

            cv2.imshow("Thiran AI - Vertical Jump Detection", frame)

            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

    cap.release()
    cv2.destroyAllWindows()

    assessment = detector.get_assessment()
    assessment["processing_seconds"] = round(
        time.time() - start_time, 2
    )

    output_path = Path("vertical_jump_assessment.json")
    output_path.write_text(json.dumps(assessment, indent=4))

    print(json.dumps(assessment, indent=4))
    print(f"\nAssessment saved to {output_path.resolve()}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Thiran AI Vertical Jump Detection"
    )

    parser.add_argument("--video", type=str)
    parser.add_argument("--webcam", action="store_true")

    args = parser.parse_args()

    if not args.video and not args.webcam:
        parser.error("Provide --video PATH or --webcam")

    process_video(args.video, args.webcam)
