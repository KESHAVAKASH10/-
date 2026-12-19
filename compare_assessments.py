
import json
import argparse
from pathlib import Path


# ---------------------------------------------------------
# LOAD ASSESSMENT JSON
# ---------------------------------------------------------

def load_assessment(file_path):
    """Load an assessment JSON file safely."""

    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError(
            f"Assessment file not found: {path}"
        )

    with open(path, "r", encoding="utf-8") as file:
        data = json.load(file)

    if not isinstance(data, dict):
        raise ValueError(
            f"Invalid assessment structure in {path}"
        )

    return data


# ---------------------------------------------------------
# HELPER FUNCTIONS
# ---------------------------------------------------------

def get_value(data, key):
    """Return a metric or N/A if unavailable."""

    value = data.get(key)

    if value is None:
        return "N/A"

    return value


def get_valid_reps(assessment):
    """Return valid completed repetitions."""

    return [
        rep
        for rep in assessment.get("rep_details", [])
        if rep.get("valid")
    ]


def get_reliability_counts(assessment):
    """Count reliable and unreliable repetitions."""

    reliable = 0
    unreliable = 0
    unknown = 0

    for rep in get_valid_reps(assessment):

        temporal = rep.get("temporal_analysis", {})

        if not temporal.get("valid"):
            unknown += 1

        elif temporal.get("reliable"):
            reliable += 1

        else:
            unreliable += 1

    return reliable, unreliable, unknown


def format_value(value, suffix=""):
    """Format metric values for console output."""

    if value is None:
        return "N/A"

    if isinstance(value, float):
        return f"{value:.1f}{suffix}"

    return f"{value}{suffix}"


def calculate_difference(video_value, webcam_value):
    """Calculate webcam minus video difference."""

    if video_value is None or webcam_value is None:
        return None

    return round(webcam_value - video_value, 2)


# ---------------------------------------------------------
# SESSION COMPARISON
# ---------------------------------------------------------

def compare_assessments(video, webcam):

    print("\n" + "=" * 65)
    print("           THIRAN AI - SQUAT ASSESSMENT COMPARISON")
    print("=" * 65)

    print("\nSESSION SUMMARY")

    print("-" * 65)

    print(
        f"{'Metric':<30}"
        f"{'Video':<15}"
        f"{'Webcam':<15}"
        f"{'Difference':<15}"
    )

    print("-" * 65)

    metrics = [
        ("Total Reps", "total_reps"),
        ("Minimum Knee Angle", "minimum_knee_angle"),
        ("Last Rep Depth Angle", "last_rep_depth_angle"),
        ("Frames Processed", "video_frames_processed"),
    ]

    for label, key in metrics:

        video_value = video.get(key)

        webcam_value = webcam.get(
            key,
            webcam.get("webcam_frames_processed")
            if key == "video_frames_processed"
            else None,
        )

        difference = calculate_difference(
            video_value,
            webcam_value,
        )

        if difference is None:
            difference_text = "N/A"
        else:
            difference_text = str(difference)

        print(
            f"{label:<30}"
            f"{format_value(video_value):<15}"
            f"{format_value(webcam_value):<15}"
            f"{difference_text:<15}"
        )

    # -----------------------------------------------------
    # RELIABILITY SUMMARY
    # -----------------------------------------------------

    video_reliable, video_unreliable, video_unknown = (
        get_reliability_counts(video)
    )

    webcam_reliable, webcam_unreliable, webcam_unknown = (
        get_reliability_counts(webcam)
    )

    print("\nRELIABILITY SUMMARY")

    print("-" * 65)

    print(
        f"{'Metric':<30}"
        f"{'Video':<15}"
        f"{'Webcam':<15}"
    )

    print("-" * 65)

    print(
        f"{'Reliable Reps':<30}"
        f"{video_reliable:<15}"
        f"{webcam_reliable:<15}"
    )

    print(
        f"{'Unreliable Reps':<30}"
        f"{video_unreliable:<15}"
        f"{webcam_unreliable:<15}"
    )

    print(
        f"{'Unknown Reliability':<30}"
        f"{video_unknown:<15}"
        f"{webcam_unknown:<15}"
    )

    # -----------------------------------------------------
    # REP-BY-REP COMPARISON
    # -----------------------------------------------------

    video_reps = {
        rep["rep"]: rep
        for rep in get_valid_reps(video)
    }

    webcam_reps = {
        rep["rep"]: rep
        for rep in get_valid_reps(webcam)
    }

    all_rep_numbers = sorted(
        set(video_reps.keys()) | set(webcam_reps.keys())
    )

    print("\nREP-BY-REP COMPARISON")

    print("-" * 65)

    for rep_number in all_rep_numbers:

        video_rep = video_reps.get(rep_number)
        webcam_rep = webcam_reps.get(rep_number)

        print(f"\nREP {rep_number}")

        if video_rep is None:
            print("Video: Rep not detected")
            continue

        if webcam_rep is None:
            print("Webcam: Rep not detected")
            continue

        video_angle = video_rep.get("minimum_knee_angle")
        webcam_angle = webcam_rep.get("minimum_knee_angle")

        video_lean = video_rep.get(
            "deepest_position_torso_lean"
        )

        webcam_lean = webcam_rep.get(
            "deepest_position_torso_lean"
        )

        video_confidence = video_rep.get(
            "average_tracking_confidence"
        )

        webcam_confidence = webcam_rep.get(
            "average_tracking_confidence"
        )

        print(
            "Video minimum knee angle: "
            f"{format_value(video_angle, ' degrees')}"
        )

        print(
            "Webcam minimum knee angle: "
            f"{format_value(webcam_angle, ' degrees')}"
        )

        angle_difference = calculate_difference(
            video_angle,
            webcam_angle,
        )

        print(
            "Knee angle difference: "
            f"{format_value(angle_difference, ' degrees')}"
        )

        print(
            "Video torso lean: "
            f"{format_value(video_lean, ' degrees')}"
        )

        print(
            "Webcam torso lean: "
            f"{format_value(webcam_lean, ' degrees')}"
        )

        lean_difference = calculate_difference(
            video_lean,
            webcam_lean,
        )

        print(
            "Torso lean difference: "
            f"{format_value(lean_difference, ' degrees')}"
        )

        print(
            "Video tracking confidence: "
            f"{format_value(video_confidence)}"
        )

        print(
            "Webcam tracking confidence: "
            f"{format_value(webcam_confidence)}"
        )

        video_temporal = video_rep.get(
            "temporal_analysis", {}
        )

        webcam_temporal = webcam_rep.get(
            "temporal_analysis", {}
        )

        print(
            "Video movement reliability: "
            f"{video_temporal.get('reliable', 'Unknown')}"
        )

        print(
            "Webcam movement reliability: "
            f"{webcam_temporal.get('reliable', 'Unknown')}"
        )

        print("\nVideo feedback:")

        for message in video_rep.get("feedback", []):
            print(f"  - {message}")

        print("\nWebcam feedback:")

        for message in webcam_rep.get("feedback", []):
            print(f"  - {message}")

    # -----------------------------------------------------
    # FINAL INTERPRETATION
    # -----------------------------------------------------

    print("\n" + "=" * 65)
    print("COMPARISON SUMMARY")
    print("=" * 65)

    video_count = video.get("total_reps", 0)
    webcam_count = webcam.get("total_reps", 0)

    print(f"Video detected reps: {video_count}")
    print(f"Webcam detected reps: {webcam_count}")

    if video_count == webcam_count:
        print("Rep count comparison: MATCH")
    else:
        print("Rep count comparison: DIFFERENCE DETECTED")

    video_angle = video.get("minimum_knee_angle")
    webcam_angle = webcam.get("minimum_knee_angle")

    angle_difference = calculate_difference(
        video_angle,
        webcam_angle,
    )

    if angle_difference is not None:

        print(
            "Overall minimum knee angle difference: "
            f"{angle_difference} degrees"
        )

        if abs(angle_difference) <= 10:
            print("Measured depth comparison: CLOSE")
        else:
            print("Measured depth comparison: REVIEW")

    print(
        "\nNote: This compares heuristic pose-based measurements. "
        "Differences can arise from camera position, frame rate, "
        "visibility, tracking noise, or movement execution. "
        "It is not a medical or biomechanical validation."
    )

    print("\nComparison completed.")


# ---------------------------------------------------------
# MAIN
# ---------------------------------------------------------

def main():

    parser = argparse.ArgumentParser(
        description="Compare Thiran AI squat video and webcam assessments."
    )

    parser.add_argument(
        "--video",
        default="assessment_result.json",
        help="Video assessment JSON path",
    )

    parser.add_argument(
        "--webcam",
        default="webcam_assessment.json",
        help="Webcam assessment JSON path",
    )

    args = parser.parse_args()

    try:

        video_assessment = load_assessment(args.video)

        webcam_assessment = load_assessment(args.webcam)

        compare_assessments(
            video_assessment,
            webcam_assessment,
        )

    except (FileNotFoundError, ValueError, json.JSONDecodeError) as error:

        print(f"\nCOMPARISON ERROR: {error}")


if __name__ == "__main__":
    main()
