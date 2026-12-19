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
