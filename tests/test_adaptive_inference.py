
import pytest

from engine.pose.adaptive_inference import AdaptiveInference


def test_large_video_recommends_downscaling():
    policy = AdaptiveInference()

    result = policy.recommend(
        width=1920,
        height=1080,
        source_fps=30,
    )

    assert result["processing_width"] <= 640
    assert result["processing_height"] <= 640
    assert result["frame_stride"] >= 1


def test_small_video_keeps_original_resolution():
    policy = AdaptiveInference()

    result = policy.recommend(
        width=320,
        height=240,
        source_fps=30,
    )

    assert result["processing_width"] == 320
    assert result["processing_height"] == 240


def test_high_fps_video_recommends_frame_sampling():
    policy = AdaptiveInference(target_fps=15)

    result = policy.recommend(
        width=1280,
        height=720,
        source_fps=60,
    )

    assert result["frame_stride"] == 4
    assert result["processing_fps_estimate"] == 15


def test_invalid_dimensions_raise_error():
    policy = AdaptiveInference()

    with pytest.raises(ValueError):
        policy.recommend(0, 720, 30)
