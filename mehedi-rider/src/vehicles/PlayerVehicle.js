import * as THREE from 'three';

/**
 * Procedural sport coupe ("MEHEDI GT") with:
 * - Sculpted multi-part body, hood, cockpit cabin, mirrors, splitter, rear wing
 * - 4 independently spinning wheels + steering front wheel pivots
 * - Headlights (with night-reactive beam cones), brake lights, reverse lights
 * - Exhaust nitro flame cones
 * Local forward = +Z, screen-right = -X, up = +Y.
 */
export class PlayerVehicle {
  constructor() {
    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group(); // Pitches & rolls with suspension
    this.root.add(this.bodyGroup);

    this.wheelRadius = 0.39;
    this.wheels = [];
    this.frontPivots = [];
    this.wheelMeshes = [];

    this._buildBody();
    this._buildWheels();
    this._buildLightsAndFlames();
    this._buildContactShadow();
  }

  _buildBody() {
    const paintMat = new THREE.MeshStandardMaterial({
      color: '#b91c1c',       // Deep metallic racing crimson
      metalness: 0.65,
      roughness: 0.24
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      metalness: 0.45,
      roughness: 0.42
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      metalness: 0.9,
      roughness: 0.08
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      metalness: 0.3,
      roughness: 0.35
    });

    // Lower chassis tub
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.44, 4.46), paintMat);
    lower.position.set(0, 0.56, 0);
    lower.castShadow = true;
    lower.receiveShadow = true;
    this.bodyGroup.add(lower);

    // Front splitter & rear diffuser
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.1, 0.46), darkTrimMat);
    splitter.position.set(0, 0.34, 2.12);
    this.bodyGroup.add(splitter);

    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.18, 0.36), darkTrimMat);
    diffuser.position.set(0, 0.38, -2.14);
    this.bodyGroup.add(diffuser);

    // Racing center stripe
    const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 4.4), stripeMat);
    hoodStripe.position.set(0, 0.79, 0.02);
    this.bodyGroup.add(hoodStripe);

    // Sloped hood deck
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.18, 1.55), paintMat);
    hood.position.set(0, 0.76, 1.25);
    hood.rotation.x = 0.09; // Slopes down toward +Z nose
    hood.castShadow = true;
    this.bodyGroup.add(hood);

    // Front grille intake
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.22, 0.08), darkTrimMat);
    grille.position.set(0, 0.48, 2.23);
    this.bodyGroup.add(grille);

    // Side skirts
    [-0.99, 0.99].forEach((sx) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 2.5), darkTrimMat);
      skirt.position.set(sx, 0.36, 0);
      this.bodyGroup.add(skirt);
    });

    // Cabin greenhouse
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.48, 2.02), glassMat);
    cabin.position.set(0, 1.0, -0.22);
    cabin.castShadow = true;
    this.bodyGroup.add(cabin);

    // Roof cap & racing stripe
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.09, 1.25), paintMat);
    roof.position.set(0, 1.25, -0.32);
    roof.castShadow = true;
    this.bodyGroup.add(roof);

    const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 1.26), stripeMat);
    roofStripe.position.set(0, 1.3, -0.32);
    this.bodyGroup.add(roofStripe);

    // Sloped front windshield visor & rear glass ramp
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.06, 0.74), glassMat);
    windshield.position.set(0, 1.08, 0.78);
    windshield.rotation.x = 0.56;
    this.bodyGroup.add(windshield);

    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.78), glassMat);
    rearGlass.position.set(0, 1.06, -1.2);
    rearGlass.rotation.x = -0.5;
    this.bodyGroup.add(rearGlass);

    // Side mirrors
    [-0.98, 0.98].forEach((sx) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.14), darkTrimMat);
      arm.position.set(sx, 0.91, 0.62);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.2), paintMat);
      cap.position.set(sx + Math.sign(sx) * 0.06, 0.94, 0.58);
      this.bodyGroup.add(arm, cap);
    });

    // Rear GT wing spoiler
    [-0.58, 0.58].forEach((sx) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.26), darkTrimMat);
      strut.position.set(sx, 0.96, -1.96);
      this.bodyGroup.add(strut);
    });
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.07, 0.42), darkTrimMat);
    wing.position.set(0, 1.18, -2.02);
    wing.rotation.x = 0.09;
    wing.castShadow = true;
    this.bodyGroup.add(wing);

    // Dual exhaust tips
    const pipeMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.9, roughness: 0.2 });
    [-0.48, 0.48].forEach((sx) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 12), pipeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(sx, 0.36, -2.26);
      this.bodyGroup.add(pipe);
    });
  }

  _buildWheels() {
    const tireMat = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.88, metalness: 0.08 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.22, metalness: 0.88 });
    const caliperMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35, metalness: 0.4 });

    const positions = [
      { x: 0.96, z: 1.41, front: true },   // Front Left (+X)
      { x: -0.96, z: 1.41, front: true },  // Front Right (-X)
      { x: 0.96, z: -1.41, front: false }, // Rear Left
      { x: -0.96, z: -1.41, front: false } // Rear Right
    ];

    positions.forEach((p) => {
      const pivot = new THREE.Group();
      pivot.position.set(p.x, this.wheelRadius, p.z);

      const spinGroup = new THREE.Group();
      pivot.add(spinGroup);

      // Tire cylinder oriented along X axis
      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(this.wheelRadius, this.wheelRadius, 0.32, 22),
        tireMat
      );
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      spinGroup.add(tire);

      // Metallic rim hub
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.33, 14),
        rimMat
      );
      rim.rotation.z = Math.PI / 2;
      spinGroup.add(rim);

      // 5 visible spokes so rotation reads crisply at speed
      for (let i = 0; i < 5; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 0.38), rimMat);
        spoke.rotation.x = (i / 5) * Math.PI * 2;
        spinGroup.add(spoke);
      }

      // Brake caliper accent
      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.14), caliperMat);
      caliper.position.set(0, 0.12, p.front ? -0.1 : 0.1);
      pivot.add(caliper);

      this.root.add(pivot);
      this.wheels.push({ pivot, spinGroup, front: p.front });
      if (p.front) this.frontPivots.push(pivot);
    });
  }

  _buildLightsAndFlames() {
    // Headlights
    this.headlightMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#fef9c3',
      emissiveIntensity: 1.4,
      roughness: 0.1
    });
    this.headlightBeams = [];
    [-0.68, 0.68].forEach((sx) => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.08), this.headlightMat);
      lamp.position.set(sx, 0.63, 2.24);
      this.bodyGroup.add(lamp);
    });

    // Real spotlight for night driving illumination (wider, smoother road pool)
    this.spotLight = new THREE.SpotLight('#fff6d6', 0, 72, Math.PI / 5.0, 0.72, 1.2);
    this.spotLight.position.set(0, 1.15, 2.2);
    this.spotLight.target.position.set(0, 0.0, 26);
    this.bodyGroup.add(this.spotLight, this.spotLight.target);

    // Brake / tail lights
    this.brakeMat = new THREE.MeshStandardMaterial({
      color: '#991b1b',
      emissive: '#ef4444',
      emissiveIntensity: 0.65,
      roughness: 0.2
    });
    [-0.68, 0.68].forEach((sx) => {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.08), this.brakeMat);
      tail.position.set(sx, 0.64, -2.24);
      this.bodyGroup.add(tail);
    });

    // Center brake light strip
    const centerBar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.06), this.brakeMat);
    centerBar.position.set(0, 0.64, -2.24);
    this.bodyGroup.add(centerBar);

    // Dual-layer nitro exhaust flames (cyan outer + white-hot core)
    this.flames = [];
    [-0.48, 0.48].forEach((sx) => {
      const group = new THREE.Group();
      group.position.set(sx, 0.36, -2.38);

      const outer = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 1.45, 10),
        new THREE.MeshBasicMaterial({
          color: '#38bdf8',
          transparent: true,
          opacity: 0.82
        })
      );
      outer.rotation.x = -Math.PI / 2;
      outer.position.set(0, 0, -0.72);
      group.add(outer);

      const core = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 0.9, 8),
        new THREE.MeshBasicMaterial({
          color: '#e0f2fe',
          transparent: true,
          opacity: 0.95
        })
      );
      core.rotation.x = -Math.PI / 2;
      core.position.set(0, 0, -0.45);
      group.add(core);

      group.visible = false;
      this.bodyGroup.add(group);
      this.flames.push(group);
    });
  }

  _buildContactShadow() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 16, 64, 64, 62);
    grad.addColorStop(0, 'rgba(0,0,0,0.58)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 5.2),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    this.root.add(shadow);
  }

  /** Sync visual rig with physics state every frame. */
  syncFromPhysics(state, dt, nightFactor, time) {
    this.root.position.copy(state.position);
    this.root.rotation.set(state.pitch, state.yaw, 0, 'YXZ');

    // Suspension pitch (squat under accel, dive under brake) and cornering body roll
    this.bodyGroup.rotation.x = state.bodyPitch;
    this.bodyGroup.rotation.z = state.bodyRoll;
    this.bodyGroup.position.y = Math.sin(time * 24) * Math.min(Math.abs(state.forwardSpeed) / 900, 0.025);

    // Front wheel steering & rolling spin
    const spinDelta = (state.forwardSpeed / this.wheelRadius) * dt;
    for (const w of this.wheels) {
      if (w.front) w.pivot.rotation.y = state.steerAngle;
      w.spinGroup.rotation.x += spinDelta;
    }

    // Brake light glow
    const braking = state.braking || state.handbrake;
    this.brakeMat.emissiveIntensity = braking ? 3.2 : 0.65;

    // Night headlight spotlight pool
    const lightOn = nightFactor > 0.2 || state.headlightsOn;
    this.headlightMat.emissiveIntensity = lightOn ? 3.2 : 0.8;
    this.spotLight.intensity = lightOn ? Math.max(nightFactor * 70, 26) : 0;

    // Nitro exhaust flames
    const boosting = state.boosting;
    for (const flame of this.flames) {
      flame.visible = boosting;
      if (boosting) {
        const flicker = 0.82 + Math.random() * 0.55;
        flame.scale.set(1, 1, flicker);
      }
    }
  }
}
