/**
 * 3D Movement Explorer Helper (Three.js)
 * Converts 33 MediaPipe Pose landmarks into lightweight 3D joint positions.
 * Note: Single-camera Z depth is an estimate, not exact reconstruction.
 */

import * as THREE from 'three';
import {
  POSE_CONNECTIONS,
  getRepStatusFromAnalysis,
} from './skeleton2dFallback.js';

const STATUS_HEX = {
  valid: 0x22c55e,
  rejected: 0xef4444,
  uncertain: 0xf59e0b,
  neutral: 0x38bdf8,
};

/**
 * Normalizes MediaPipe landmark coordinates (0..1) to centered 3D scene space.
 */
export function landmarkToVec3(lm, scale = 2.0) {
  return new THREE.Vector3(
    (lm.x - 0.5) * scale,
    -(lm.y - 0.5) * scale,
    -(lm.z || 0) * scale
  );
}

/**
 * Creates a reusable Three.js group containing 33 joint spheres and bone lines.
 */
export function createSkeleton3DRig() {
  const group = new THREE.Group();
  const jointGeom = new THREE.SphereGeometry(0.035, 12, 12);
  const jointMat = new THREE.MeshStandardMaterial({ color: STATUS_HEX.neutral });

  const joints = [];
  for (let i = 0; i < 33; i++) {
    const mesh = new THREE.Mesh(jointGeom, jointMat);
    mesh.visible = false;
    joints.push(mesh);
    group.add(mesh);
  }

  const lineMat = new THREE.LineBasicMaterial({ color: STATUS_HEX.neutral });
  const boneLines = POSE_CONNECTIONS.map(() => {
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const line = new THREE.Line(geom, lineMat);
    line.visible = false;
    group.add(line);
    return line;
  });

  return { group, joints, boneLines, jointMat, lineMat };
}

/**
 * Updates the existing 3D rig in place (avoids creating new objects per frame).
 * @param {object} rig - Output from createSkeleton3DRig()
 * @param {Array} landmarks - 33 MediaPipe Pose landmarks
 * @param {'valid'|'rejected'|'uncertain'|'neutral'|object} statusOrAnalysis - Status string or Member 2 rep object
 */
export function updateSkeleton3DRig(rig, landmarks, statusOrAnalysis = 'neutral') {
  if (!rig || !landmarks || landmarks.length === 0) return;

  const status =
    typeof statusOrAnalysis === 'object'
      ? getRepStatusFromAnalysis(statusOrAnalysis)
      : statusOrAnalysis;

  const colorHex = STATUS_HEX[status] ?? STATUS_HEX.neutral;
  rig.jointMat.color.setHex(colorHex);
  rig.lineMat.color.setHex(colorHex);

  const vectors = landmarks.map((lm) => landmarkToVec3(lm));

  rig.joints.forEach((mesh, i) => {
    const lm = landmarks[i];
    if (!lm || (lm.visibility ?? 1) < 0.3) {
      mesh.visible = false;
      return;
    }
    mesh.position.copy(vectors[i]);
    mesh.visible = true;
  });

  POSE_CONNECTIONS.forEach(([aIdx, bIdx], i) => {
    const line = rig.boneLines[i];
    const a = landmarks[aIdx];
    const b = landmarks[bIdx];
    if (!a || !b || (a.visibility ?? 1) < 0.3 || (b.visibility ?? 1) < 0.3) {
      line.visible = false;
      return;
    }
    const pos = line.geometry.attributes.position;
    pos.setXYZ(0, vectors[aIdx].x, vectors[aIdx].y, vectors[aIdx].z);
    pos.setXYZ(1, vectors[bIdx].x, vectors[bIdx].y, vectors[bIdx].z);
    pos.needsUpdate = true;
    line.visible = true;
  });
}

/**
 * Convenience helper: updates the 3D rig directly from a Member 2 frame object.
 * @param {object} rig - Output from createSkeleton3DRig()
 * @param {{ frame_id: number, timestamp_ms: number, exercise: string, landmarks: Array }} frame
 * @param {'valid'|'rejected'|'uncertain'|'neutral'|object} statusOrAnalysis
 */
export function updateSkeleton3DFromFrame(rig, frame, statusOrAnalysis = 'neutral') {
  if (!frame || !Array.isArray(frame.landmarks)) return;
  updateSkeleton3DRig(rig, frame.landmarks, statusOrAnalysis);
}