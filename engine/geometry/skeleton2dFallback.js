/**
 * 2D Skeleton Fallback Renderer (HTML5 Canvas)
 * Draws the 33 MediaPipe Pose landmarks without WebGL for low-end devices.
 */

export const POSE_CONNECTIONS = [
  // Torso
  [11, 12], [11, 23], [12, 24], [23, 24],
  // Left arm
  [11, 13], [13, 15],
  // Right arm
  [12, 14], [14, 16],
  // Left leg
  [23, 25], [25, 27], [27, 29], [29, 31],
  // Right leg
  [24, 26], [26, 28], [28, 30], [30, 32],
  // Head/face guide
  [0, 11], [0, 12],
];

export const STATUS_COLORS = {
  valid: '#22c55e',     // Green: good rep
  rejected: '#ef4444',  // Red: rejected/incomplete rep
  uncertain: '#f59e0b', // Amber: low visibility / unreliable tracking
  neutral: '#38bdf8',   // Blue: idle / ready
};

/**
 * Derives the skeleton color status directly from Member 2's rep or form_analysis JSON.
 * @param {object} repOrForm - A single item from `rep_details` or `form_analysis`
 * @returns {'valid'|'rejected'|'uncertain'|'neutral'}
 */
export function getRepStatusFromAnalysis(repOrForm) {
  if (!repOrForm) return 'neutral';
  if (repOrForm.valid === false) return 'rejected';
  if (repOrForm.temporal_analysis?.reliable === false) return 'uncertain';
  return 'valid';
}

/**
 * Sorts and validates Member 2's per-frame landmark array:
 * [{ frame_id, timestamp_ms, exercise, landmarks: [{ x, y, z, visibility }] }]
 */
export function normalizeFrameSequence(frames) {
  if (!Array.isArray(frames)) return [];
  return frames
    .filter((f) => f && Array.isArray(f.landmarks) && f.landmarks.length > 0)
    .slice()
    .sort((a, b) => (a.timestamp_ms ?? 0) - (b.timestamp_ms ?? 0));
}

/**
 * Returns the closest frame at or before the given playback time in milliseconds.
 * Works cleanly with skipped frame_ids (e.g., 0, 2, 4, 6...).
 */
export function getFrameAtTime(frames, timeMs = 0) {
  if (!Array.isArray(frames) || frames.length === 0) return null;
  let chosen = frames[0];
  for (let i = 1; i < frames.length; i++) {
    if ((frames[i].timestamp_ms ?? 0) <= timeMs) {
      chosen = frames[i];
    } else {
      break;
    }
  }
  return chosen;
}

/**
 * Draws a privacy-first skeleton only (no camera video) onto a 2D canvas.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Array<{x:number, y:number, z:number, visibility?:number}>} landmarks - 33 MediaPipe landmarks
 * @param {number} width - Canvas width
 * @param {number} height - Canvas height
 * @param {'valid'|'rejected'|'uncertain'|'neutral'} status - Current rep status
 */
export function drawSkeleton2D(ctx, landmarks, width, height, status = 'neutral') {
  ctx.clearRect(0, 0, width, height);

  // Dark privacy background (no raw video shown)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, width, height);

  if (!landmarks || landmarks.length === 0) return;

  const color = STATUS_COLORS[status] || STATUS_COLORS.neutral;

  // Draw bones
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';

  for (const [startIdx, endIdx] of POSE_CONNECTIONS) {
    const a = landmarks[startIdx];
    const b = landmarks[endIdx];
    if (!a || !b) continue;
    if ((a.visibility ?? 1) < 0.3 || (b.visibility ?? 1) < 0.3) continue;

    ctx.beginPath();
    ctx.moveTo(a.x * width, a.y * height);
    ctx.lineTo(b.x * width, b.y * height);
    ctx.stroke();
  }

  // Draw joints
  for (const point of landmarks) {
    if (!point || (point.visibility ?? 1) < 0.3) continue;
    ctx.beginPath();
    ctx.arc(point.x * width, point.y * height, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/**
 * Convenience helper: draws a single Member 2 frame object directly onto a 2D canvas.
 */
export function drawFrame2D(ctx, frame, width, height, status = 'neutral') {
  if (!frame || !Array.isArray(frame.landmarks)) return;
  drawSkeleton2D(ctx, frame.landmarks, width, height, status);
}