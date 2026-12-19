
from engine.analyzers.squat_form_analyzer import SquatFormAnalyzer
from engine.tracking.movement_consistency import analyze_movement

import argparse
import json
import math
import time
from pathlib import Path
from collections import deque

import cv2
import mediapipe as mp


mp_pose = mp.solutions.pose
mp_draw = mp.solutions.drawing_utils


# ---------------------------------------------------------
# GEOMETRY
# ---------------------------------------------------------

def calculate_angle(a, b, c):
    """Calculate the angle ABC in degrees."""

    angle = math.degrees(
        math.atan2(c[1] - b[1], c[0] - b[0])
        - math.atan2(a[1] - b[1], a[0] - b[0])
    )

    angle = abs(angle)

    if angle > 180:
        angle = 360 - angle

    return angle


def extract_squat_features(landmarks):
    """Extract knee angle and torso lean from visible body landmarks."""

    left = [
        landmarks[mp_pose.PoseLandmark.LEFT_SHOULDER.value],
        landmarks[mp_pose.PoseLandmark.LEFT_HIP.value],
        landmarks[mp_pose.PoseLandmark.LEFT_KNEE.value],
        landmarks[mp_pose.PoseLandmark.LEFT_ANKLE.value],
    ]

    right = [
        landmarks[mp_pose.PoseLandmark.RIGHT_SHOULDER.value],
        landmarks[mp_pose.PoseLandmark.RIGHT_HIP.value],
        landmarks[mp_pose.PoseLandmark.RIGHT_KNEE.value],
        landmarks[mp_pose.PoseLandmark.RIGHT_ANKLE.value],
    ]

    left_visibility = sum(point.visibility for point in left)
    right_visibility = sum(point.visibility for point in right)

    side = left if left_visibility >= right_visibility else right

    if min(point.visibility for point in side) < 0.5:
        return None

    shoulder, hip, knee, ankle = side

    knee_angle = calculate_angle(
        (hip.x, hip.y),
        (knee.x, knee.y),
        (ankle.x, ankle.y),
    )

    torso_angle = math.degrees(
        math.atan2(
            abs(shoulder.x - hip.x),
            abs(shoulder.y - hip.y),
        )
    )

    return {
        "knee_angle": knee_angle,
        "torso_lean": torso_angle,
        "side": "left" if side is left else "right",
    }


# ---------------------------------------------------------
# ROBUST REP TRACKER + REP FORM ASSESSMENT
# ---------------------------------------------------------

class SquatDetector:
    """
    Squat repetition tracker with smoothed knee angles,
    complete movement-cycle validation, and rep form metrics.
    """

    # Movement thresholds
    START_DESCENT_ANGLE = 135
    BOTTOM_ANGLE = 110
    STANDING_ANGLE = 155

    # Confirmation settings
    ANGLE_SMOOTHING_FRAMES = 5
    DESCENT_CONFIRMATION_FRAMES = 2
    STANDING_CONFIRMATION_FRAMES = 3

    # Rep validity requirements
    MIN_REP_SAMPLES = 8
    MIN_REP_DEPTH = 110

    # Cooldown after completing a rep
    STANDING_COOLDOWN_FRAMES = 3

    def __init__(self):

        self.reps = 0
        self.state = "standing"

        self.min_knee_angle = 180
        self.current_rep_min_angle = 180
        self.last_rep_depth = None

        self.current_rep_samples = []
        self.rep_details = []

        # Smooth noisy angle measurements
        self.angle_history = deque(
            maxlen=self.ANGLE_SMOOTHING_FRAMES
        )

        # Confirmation counters
        self.descent_confirmation = 0
        self.standing_confirmation = 0
        self.standing_cooldown = 0

        # Rep movement tracking
        self.rep_bottom_reached = False
        self.rep_started = False

    def reset_rep_tracking(self):
        """Reset movement state after a completed or cancelled rep."""

        self.state = "standing"

        self.current_rep_min_angle = 180

        self.descent_confirmation = 0
        self.standing_confirmation = 0

        self.rep_bottom_reached = False
        self.rep_started = False

        self.angle_history.clear()

        self.standing_cooldown = self.STANDING_COOLDOWN_FRAMES

   
  
    def update(self, features):
        """Track complete squat cycles using movement states."""

        if features is None:
            return {
                "reps": self.reps,
                "state": self.state,
                "knee_angle": None,
                "feedback": "Move into full camera view",
            }

        angle = features["knee_angle"]

        self.angle_history.append(angle)

        self.min_knee_angle = min(
            self.min_knee_angle,
            angle,
        )

        # ---------------------------------------------
        # STANDING -> DESCENDING
        # ---------------------------------------------

        if self.state == "standing":

            if angle < self.START_DESCENT_ANGLE:

                self.state = "descending"

                self.rep_started = True

                self.current_rep_min_angle = angle

                self.rep_bottom_reached = False

                self.descent_confirmation = 0

                self.standing_confirmation = 0

        # ---------------------------------------------
        # DESCENDING -> BOTTOM
        # ---------------------------------------------

        elif self.state == "descending":

            self.current_rep_min_angle = min(
                self.current_rep_min_angle,
                angle,
            )

            if angle <= self.BOTTOM_ANGLE:

                self.rep_bottom_reached = True

                self.state = "bottom"

            elif angle > self.STANDING_ANGLE:

                # Cancel a movement that returned to standing
                # without reaching the squat bottom.

                self.reset_rep_tracking()

        # ---------------------------------------------
        # BOTTOM -> ASCENDING
        # ---------------------------------------------

        elif self.state == "bottom":

            self.current_rep_min_angle = min(
                self.current_rep_min_angle,
                angle,
            )

            if angle > self.current_rep_min_angle + 8:

                self.state = "ascending"

        # ---------------------------------------------
        # ASCENDING -> COMPLETE REP
        # ---------------------------------------------

        elif self.state == "ascending":

            self.current_rep_min_angle = min(
                self.current_rep_min_angle,
                angle,
            )

            if angle > self.STANDING_ANGLE:

                if self.rep_bottom_reached:

                    self.reps += 1

                    self.last_rep_depth = (
                        self.current_rep_min_angle
                    )

                self.reset_rep_tracking()

        # ---------------------------------------------
        # FEEDBACK
        # ---------------------------------------------

        if angle > self.STANDING_ANGLE:

            feedback = "Stand tall"

        elif angle > self.START_DESCENT_ANGLE:

            feedback = "Start descending"

        elif angle > self.BOTTOM_ANGLE:

            feedback = "Keep descending"

        else:

            feedback = "Good depth - push up"

        return {
            "reps": self.reps,
            "state": self.state,
            "knee_angle": round(angle, 1),
            "raw_knee_angle": round(angle, 1),
            "torso_lean": round(features["torso_lean"], 1),
            "feedback": feedback,
        }


    # -----------------------------------------------------
    # COLLECT FORM DATA DURING A REP
    # -----------------------------------------------------

    def record_form_sample(self, form_result):
        """Save valid frame metrics during an active squat."""

        if not form_result or not form_result.get("valid"):
            return

        sample = {
            "knee_angle": form_result.get("knee_angle"),
            "torso_lean": form_result.get("torso_lean_degrees"),
            "alignment_difference": form_result.get(
                "alignment_difference"
            ),
            "confidence": form_result.get("confidence"),
            "depth_status": form_result.get("depth_status"),
            "feedback": form_result.get("feedback", []),
        }

        if sample["knee_angle"] is not None:

            self.current_rep_samples.append(sample)

    # -----------------------------------------------------
    # FINALIZE COMPLETED REP
    # -----------------------------------------------------

    def finish_rep(self):
        """Build an assessment for the completed repetition."""

        samples = self.current_rep_samples

        if not samples:

            self.rep_details.append({
                "rep": self.reps,
                "valid": False,
                "feedback": [
                    "Insufficient valid pose data for this rep."
                ],
            })

            self.current_rep_samples = []

            return

        deepest_sample = min(
            samples,
            key=lambda sample: sample["knee_angle"],
        )

        minimum_angle = deepest_sample["knee_angle"]

        temporal_analysis = analyze_movement(
            [sample["knee_angle"] for sample in samples]
        )

        if minimum_angle > 120:

            depth_status = "standing_or_shallow"

        elif minimum_angle > 100:

            depth_status = "shallow"

        elif minimum_angle > 80:

            depth_status = "moderate"

        else:

            depth_status = "deep"

        valid_confidences = [
            sample["confidence"]
            for sample in samples
            if sample["confidence"] is not None
        ]

        average_confidence = (
            round(
                sum(valid_confidences) / len(valid_confidences),
                2,
            )
            if valid_confidences
            else None
        )

        # Main repetition feedback
        feedback = []

        if minimum_angle > 100:

            feedback.append(
                "This repetition had a relatively shallow measured depth."
            )

        else:

            feedback.append(
                "This repetition reached a deeper knee-flexion position."
            )

        # Torso lean feedback
        torso_lean = deepest_sample["torso_lean"]

        if torso_lean is not None and torso_lean > 45:

            feedback.append(
                "Consider reviewing torso inclination at the deepest position."
            )

        # Alignment feedback
        alignment = deepest_sample["alignment_difference"]

        if alignment is not None and alignment > 0.08:

            feedback.append(
                "Possible left-right knee tracking asymmetry. "
                "Review with a front-facing camera."
            )

        # Pose confidence feedback
        if (
            average_confidence is not None
            and average_confidence < 0.65
        ):

            feedback.append(
                "Low pose confidence. Treat this repetition's metrics cautiously."
            )

        # Temporal analysis feedback integration
        for message in temporal_analysis.get("feedback", []):

            if message not in feedback:

                feedback.append(message)

        # Explicitly flag unreliable movement data
        if (
            temporal_analysis.get("valid")
            and not temporal_analysis.get("reliable")
        ):

            feedback.append(
                "This repetition contains potentially unreliable movement data. "
                "Review the video or pose tracking before interpreting its metrics."
            )

        # Save rep assessment
        self.rep_details.append({
            "rep": self.reps,
            "valid": True,
            "frames_analyzed": len(samples),
            "minimum_knee_angle": round(minimum_angle, 1),
            "deepest_position_torso_lean": (
                round(torso_lean, 1)
                if torso_lean is not None
                else None
            ),
            "deepest_position_alignment_difference": alignment,
            "depth_status": depth_status,
            "average_tracking_confidence": average_confidence,
            "feedback": feedback,
            "temporal_analysis": temporal_analysis,
        })

        self.current_rep_samples = []

    # -----------------------------------------------------
    # SESSION SUMMARY
    # -----------------------------------------------------

    def get_assessment(self):

        completed_depths = [
            rep["minimum_knee_angle"]
            for rep in self.rep_details
            if rep.get("valid")
            and rep.get("minimum_knee_angle") is not None
        ]

        session_feedback = []

        if len(completed_depths) >= 2:

            depth_range = (
                max(completed_depths) - min(completed_depths)
            )

            if depth_range <= 15:

                session_feedback.append(
                    "Measured squat depth was relatively consistent "
                    "across repetitions."
                )

            else:

                session_feedback.append(
                    "Squat depth varied across repetitions. "
                    "Review consistency of movement."
                )

        if self.reps == 0:

            session_feedback.append(
                "No complete squat repetitions were detected."
            )

        if not session_feedback:

            session_feedback.append(
                "Complete more repetitions to assess session consistency."
            )

        return {
            "exercise": "squat",
            "total_reps": self.reps,
            "minimum_knee_angle": (
                round(self.min_knee_angle, 1)
                if self.min_knee_angle < 180
                else None
            ),
            "last_rep_depth_angle": (
                round(self.last_rep_depth, 1)
                if self.last_rep_depth is not None
                else None
            ),
            "assessment": (
                "Pose-based squat movement analysis using heuristic metrics. "
                "Not a medically validated form assessment."
            ),
            "rep_details": self.rep_details,
            "session_feedback": session_feedback,
        }


# ---------------------------------------------------------
# VIDEO INPUT VALIDATION
# ---------------------------------------------------------

def validate_video_file(source):
    """Validate a video file before running pose analysis."""

    if not source:

        return False, "No video path was provided."

    video_path = Path(source)

    if not video_path.exists():

        return False, f"Video file does not exist: {video_path}"

    if not video_path.is_file():

        return False, "The provided path is not a file."

    if video_path.stat().st_size == 0:

        return False, "The video file is empty."

    cap = cv2.VideoCapture(str(video_path))

    if not cap.isOpened():

        cap.release()

        return False, "Could not open the video file."

    success, frame = cap.read()

    if not success or frame is None:

        cap.release()

        return False, "Video is empty or unreadable."

    height, width = frame.shape[:2]

    if width <= 0 or height <= 0:

        cap.release()

        return False, "Invalid video frame dimensions."

    cap.release()

    return True, None


# ---------------------------------------------------------
# VIDEO / WEBCAM PIPELINE
# ---------------------------------------------------------

def run_detector(source, webcam=False):

    # Validate video before starting the AI pipeline
    if not webcam:

        is_valid, error_message = validate_video_file(source)

        if not is_valid:

            print(f"VIDEO VALIDATION ERROR: {error_message}")

            return

    detector = SquatDetector()

    form_analyzer = SquatFormAnalyzer()

    latest_form_result = None

    if webcam:

        cap = cv2.VideoCapture(0)

    else:

        cap = cv2.VideoCapture(source)

    if not cap.isOpened():

        print("ERROR: Could not open camera or video.")

        cap.release()

        return

    fps = cap.get(cv2.CAP_PROP_FPS)

    if not fps or fps <= 0:

        fps = 30

    output_path = None
    writer = None

    if not webcam:

        output_path = Path("annotated_squat.mp4")

        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

        writer = cv2.VideoWriter(
            str(output_path),
            cv2.VideoWriter_fourcc(*"mp4v"),
            fps,
            (width, height),
        )

        if not writer.isOpened():

            print("ERROR: Could not create output video.")

            cap.release()

            return

    frame_index = 0

    start_time = time.time()

    try:

        with mp_pose.Pose(
            static_image_mode=False,
            model_complexity=1,
            smooth_landmarks=True,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
        ) as pose:

            while True:

                success, frame = cap.read()

                if not success:

                    break

                frame_index += 1

                rgb = cv2.cvtColor(
                    frame,
                    cv2.COLOR_BGR2RGB,
                )

                results = pose.process(rgb)

                if results.pose_landmarks:

                    mp_draw.draw_landmarks(
                        frame,
                        results.pose_landmarks,
                        mp_pose.POSE_CONNECTIONS,
                    )

                    landmarks = results.pose_landmarks.landmark

                    features = extract_squat_features(landmarks)

                    reps_before = detector.reps

                    data = detector.update(features)

                    form_result = form_analyzer.analyze(landmarks)

                    if form_result.get("valid"):

                        latest_form_result = form_result

                    # Collect form samples during active reps.
                    # Also collect the final standing frame
                    # when a rep has just been completed.

                    if (
                        form_result.get("valid")
                        and (
                            detector.state != "standing"
                            or detector.reps > reps_before
                        )
                    ):

                        detector.record_form_sample(form_result)

                    # Finalize only after a complete valid rep
                    if detector.reps > reps_before:

                        detector.finish_rep()

                else:

                    data = detector.update(None)

                # -------------------------------------------------
                # VIDEO OVERLAY
                # -------------------------------------------------

                cv2.putText(
                    frame,
                    f"Squat Reps: {data['reps']}",
                    (30, 50),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    1,
                    (0, 255, 0),
                    2,
                )

                cv2.putText(
                    frame,
                    f"State: {data['state']}",
                    (30, 90),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (255, 255, 0),
                    2,
                )

                if data["knee_angle"] is not None:

                    cv2.putText(
                        frame,
                        f"Knee Angle: {data['knee_angle']}",
                        (30, 130),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.7,
                        (0, 255, 255),
                        2,
                    )

                cv2.putText(
                    frame,
                    data["feedback"],
                    (30, 170),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (0, 200, 255),
                    2,
                )

                if latest_form_result and latest_form_result.get("valid"):

                    cv2.putText(
                        frame,
                        f"Depth: {latest_form_result['depth_status']}",
                        (30, 210),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.65,
                        (255, 255, 0),
                        2,
                    )

                if writer:

                    writer.write(frame)

                cv2.imshow(
                    "Thiran AI - Squat Detection",
                    frame,
                )

                if cv2.waitKey(1) & 0xFF == ord("q"):

                    break

    except KeyboardInterrupt:

        print("\nDetection interrupted by user.")

        print("Generating assessment from the collected data...")

    finally:

        cap.release()

        if writer:

            writer.release()

        cv2.destroyAllWindows()

    # ---------------------------------------------------------
    # FINAL ASSESSMENT
    # ---------------------------------------------------------

    assessment = detector.get_assessment()

    assessment["form_analysis"] = latest_form_result

    assessment["processing_seconds"] = round(
        time.time() - start_time,
        2,
    )

    if webcam:

        assessment["session_mode"] = "webcam"

        assessment["webcam_frames_processed"] = frame_index

        output_file = "webcam_assessment.json"

    else:

        assessment["session_mode"] = "video"

        assessment["video_frames_processed"] = frame_index

        assessment["video_metadata"] = {
            "fps": fps,
        }

        output_file = "assessment_result.json"

    # Save final JSON assessment
    with open(
        output_file,
        "w",
        encoding="utf-8",
    ) as f:

        json.dump(
            assessment,
            f,
            indent=4,
        )

    print("\nAssessment completed:")

    print(json.dumps(assessment, indent=4))

    if output_path:

        print(f"\nAnnotated video: {output_path}")

    print(f"Assessment JSON: {output_file}")


# ---------------------------------------------------------
# COMMAND LINE
# ---------------------------------------------------------

def main():

    parser = argparse.ArgumentParser(
        description="Thiran AI Squat Detection Engine"
    )

    parser.add_argument(
        "--webcam",
        action="store_true",
        help="Run live webcam squat detection",
    )

    parser.add_argument(
        "--video",
        type=str,
        help="Analyze a video file",
    )

    args = parser.parse_args()

    if args.webcam:

        run_detector(0, webcam=True)

    elif args.video:

        run_detector(args.video)

    else:

        parser.print_help()


if __name__ == "__main__":

    main()
