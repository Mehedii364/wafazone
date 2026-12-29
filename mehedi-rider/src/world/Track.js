import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Closed-loop 3D highway & city circuit built from a smooth Catmull-Rom spline.
 * Includes a gentle elevated overpass ramp and sweeping curves.
 */
export class Track {
  constructor() {
    this.roadWidth = CONFIG.world.roadWidth;
    this.shoulderWidth = CONFIG.world.shoulderWidth;
    this.guardrailOffset = CONFIG.world.guardrailOffset;

    // Hand-tuned closed circuit waypoints (x, y, z) — ~1.9 km loop
    // Y > 0 creates the signature Dhaka-style elevated overpass straight.
    const controlPoints = [
      new THREE.Vector3(0, 0, -40),
      new THREE.Vector3(0, 0, 80),        // Start/Finish straight
      new THREE.Vector3(0, 0, 190),
      new THREE.Vector3(28, 0, 275),      // Sweeping turn 1 (East)
      new THREE.Vector3(115, 0, 315),
      new THREE.Vector3(220, 0, 285),
      new THREE.Vector3(285, 0, 200),
      new THREE.Vector3(300, 0, 85),      // Back straight approach
      new THREE.Vector3(295, 5.5, -20),   // Overpass ramp up
      new THREE.Vector3(280, 10.5, -135), // Overpass peak
      new THREE.Vector3(240, 10.5, -240), // High skyline curve
      new THREE.Vector3(155, 5.5, -310),  // Overpass ramp down
      new THREE.Vector3(55, 0, -325),
      new THREE.Vector3(-55, 0, -295),    // Technical S-section
      new THREE.Vector3(-125, 0, -220),
      new THREE.Vector3(-90, 0, -135),
      new THREE.Vector3(-15, 0, -100)     // Final corner into start straight
    ];

    this.curve = new THREE.CatmullRomCurve3(controlPoints, true, 'catmullrom', 0.45);
    this.totalLength = this.curve.getLength();
    this.sampleCount = CONFIG.world.trackLengthSamples;
    this.samples = [];

    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < this.sampleCount; i++) {
      const t = i / this.sampleCount;
      const point = this.curve.getPointAt(t);
      const tangent = this.curve.getTangentAt(t).normalize();
      const flatTangent = new THREE.Vector3(tangent.x, 0, tangent.z).normalize();
      // Right = flatTangent x up (matches car forward=+Z, right=-X convention)
      const right = new THREE.Vector3().crossVectors(flatTangent, up).normalize();
      const slope = Math.atan2(tangent.y, Math.hypot(tangent.x, tangent.z));

      this.samples.push({
        index: i,
        t,
        distance: t * this.totalLength,
        point,
        tangent,
        flatTangent,
        right,
        slope
      });
    }

    // Track bounding box for minimap normalization
    this.bounds = {
      minX: Infinity,
      maxX: -Infinity,
      minZ: Infinity,
      maxZ: -Infinity
    };
    for (const s of this.samples) {
      this.bounds.minX = Math.min(this.bounds.minX, s.point.x);
      this.bounds.maxX = Math.max(this.bounds.maxX, s.point.x);
      this.bounds.minZ = Math.min(this.bounds.minZ, s.point.z);
      this.bounds.maxZ = Math.max(this.bounds.maxZ, s.point.z);
    }
  }

  getSampleAtDistance(dist) {
    let wrapped = dist % this.totalLength;
    if (wrapped < 0) wrapped += this.totalLength;
    const t = wrapped / this.totalLength;
    const idx = Math.floor(t * this.sampleCount) % this.sampleCount;
    return this.samples[idx];
  }

  /**
   * Returns closest point data on the track centerline (XZ projection).
   * Uses a local search window around hintIndex for O(1) runtime cost.
   */
  queryPosition(x, z, hintIndex = -1) {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintIndex >= 0 && hintIndex < this.sampleCount) {
      const window = 28;
      for (let offset = -window; offset <= window; offset++) {
        const i = (hintIndex + offset + this.sampleCount) % this.sampleCount;
        const p = this.samples[i].point;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
      // Fallback to full scan if far from hint (e.g., reset)
      if (bestDistSq > 65 * 65) {
        return this.queryPosition(x, z, -1);
      }
    } else {
      for (let i = 0; i < this.sampleCount; i++) {
        const p = this.samples[i].point;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
    }

    const s0 = this.samples[bestIdx];
    const sNext = this.samples[(bestIdx + 1) % this.sampleCount];
    const segLen = s0.point.distanceTo(sNext.point) || 1;
    const dx = x - s0.point.x;
    const dz = z - s0.point.z;

    // Project onto local tangent to interpolate height and lateral offset smoothly
    const along = dx * s0.flatTangent.x + dz * s0.flatTangent.z;
    const frac = THREE.MathUtils.clamp(along / segLen, -0.5, 0.99);
    const interpIdx = (bestIdx + frac + this.sampleCount) % this.sampleCount;
    const sPrev = this.samples[(bestIdx - 1 + this.sampleCount) % this.sampleCount];

    let roadHeight = s0.point.y;
    let roadSlope = s0.slope;
    if (frac >= 0) {
      roadHeight = THREE.MathUtils.lerp(s0.point.y, sNext.point.y, frac);
      roadSlope = THREE.MathUtils.lerp(s0.slope, sNext.slope, frac);
    } else {
      roadHeight = THREE.MathUtils.lerp(s0.point.y, sPrev.point.y, -frac);
      roadSlope = THREE.MathUtils.lerp(s0.slope, sPrev.slope, -frac);
    }

    const lateralOffset = dx * s0.right.x + dz * s0.right.z;

    return {
      index: bestIdx,
      progress: interpIdx / this.sampleCount,
      distanceFromCenter: Math.abs(lateralOffset),
      lateralOffset,
      roadHeight,
      roadSlope,
      tangent: s0.flatTangent,
      right: s0.right,
      center: s0.point
    };
  }
}
