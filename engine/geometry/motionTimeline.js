/**
 * Motion Timeline Adapter for Member 2's Analysis JSON
 * Converts `rep_details` and `temporal_analysis` into timeline segments
 * with valid (green), rejected (red), or uncertain (amber) status.
 */

export const STATUS_COLORS = {
  valid: '#22c55e',     // Green: complete & reliable rep
  rejected: '#ef4444',  // Red: incomplete / invalid rep
  uncertain: '#f59e0b', // Amber: tracking noise / unreliable data
};

/**
 * Converts Member 2's JSON output into structured timeline segments.
 * @param {object} analysis - The JSON object returned by Member 2's analyzer
 * @returns {Array<object>} Timeline segments ready for UI rendering
 */
export function buildMotionTimelineFromAnalysis(analysis) {
  if (!analysis || !Array.isArray(analysis.rep_details)) return [];

  const fps = analysis.video_metadata?.fps || 30;

  return analysis.rep_details.map((repData) => {
    const temporal = repData.temporal_analysis || {};
    const isReliable = temporal.reliable !== false;

    let status = 'valid';
    if (!repData.valid) {
      status = 'rejected';
    } else if (!isReliable) {
      status = 'uncertain';
    }

    const totalFrames = repData.frames_analyzed || 0;
    const durationSec = Number((totalFrames / fps).toFixed(2));
    const bottomTimeSec =
      temporal.bottom_frame_index != null
        ? Number((temporal.bottom_frame_index / fps).toFixed(2))
        : null;

    return {
      id: `rep-${repData.rep}`,
      rep: repData.rep,
      exercise: analysis.exercise || 'squat',
      status,
      color: STATUS_COLORS[status],
      depthStatus: repData.depth_status || 'unknown',
      minAngle: repData.minimum_knee_angle ?? null,
      maxAngle: temporal.maximum_knee_angle ?? null,
      torsoLean: repData.deepest_position_torso_lean ?? null,
      alignmentDiff: repData.deepest_position_alignment_difference ?? null,
      movementRange: temporal.movement_range ?? null,
      descentFrames: temporal.descent_frames ?? null,
      ascentFrames: temporal.ascent_frames ?? null,
      bottomFrameIndex: temporal.bottom_frame_index ?? null,
      bottomTimeSec,
      durationSec,
      confidence: repData.average_tracking_confidence ?? null,
      reliable: isReliable,
      angleJumpCount: temporal.sudden_angle_jump_count ?? 0,
      maxAngleJump: temporal.maximum_angle_jump ?? 0,
      directionConsistency: temporal.direction_consistency_percent ?? null,
      feedback: repData.feedback || [],
    };
  });
}

/**
 * Computes summary counts and reliability status for the results screen.
 * @param {Array<object>} segments - Output from buildMotionTimelineFromAnalysis
 */
export function summarizeTimeline(segments = []) {
  const valid = segments.filter((s) => s.status === 'valid').length;
  const rejected = segments.filter((s) => s.status === 'rejected').length;
  const uncertain = segments.filter((s) => s.status === 'uncertain').length;

  return {
    valid,
    rejected,
    uncertain,
    total: segments.length,
    hasUnreliableReps: uncertain > 0,
  };
}