import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Textures } from './Textures.js';

/**
 * Builds the 3D environment around the Track spline:
 * road ribbon, kerbs, guardrails, overpass piers, start gantry, signs, lamps,
 * buildings (with night emissive maps), trees, and distant horizon hills.
 */
export class WorldBuilder {
  constructor(scene, track) {
    this.scene = scene;
    this.track = track;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.buildingMats = [];
    this.lampBulbs = [];
    this.lampLights = [];

    this._buildGround();
    this._buildRoadAndKerbs();
    this._buildGuardrailsAndPiers();
    this._buildStartGantry();
    this._buildHighwaySigns();
    this._buildStreetLamps();
    this._buildCitySkyline();
    this._buildTrees();
    this._buildDistantHills();
  }

  _buildGround() {
    const grassTex = Textures.createGrass();
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(CONFIG.world.groundSize, CONFIG.world.groundSize),
      new THREE.MeshStandardMaterial({
        map: grassTex,
        roughness: 0.94,
        metalness: 0.0
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.15;
    ground.receiveShadow = true;
    this.group.add(ground);
  }

  /** Helper to extrude a continuous ribbon geometry along the closed track. */
  _createRibbonGeometry(leftOffset, rightOffset, yOffset, uScale = 1, vRepeatLength = 22) {
    const samples = this.track.samples;
    const count = samples.length;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= count; i++) {
      const s = samples[i % count];
      const dist = i === count ? this.track.totalLength : s.distance;
      const v = dist / vRepeatLength;

      const lx = s.point.x - s.right.x * leftOffset;
      const lz = s.point.z - s.right.z * leftOffset;
      const rx = s.point.x + s.right.x * rightOffset;
      const rz = s.point.z + s.right.z * rightOffset;
      const y = s.point.y + yOffset;

      positions.push(lx, y, lz, rx, y, rz);
      uvs.push(0, v, uScale, v);

      if (i < count) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  _buildRoadAndKerbs() {
    const halfW = this.track.roadWidth / 2;
    const asphaltTex = Textures.createAsphalt();

    // Main asphalt deck
    const roadGeo = this._createRibbonGeometry(halfW, halfW, 0.02, 1, 26);
    const roadMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.82,
      metalness: 0.06,
      side: THREE.DoubleSide
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    this.group.add(roadMesh);

    // Thick structural roadbed beneath asphalt (visible along overpass)
    const deckUnderGeo = this._createRibbonGeometry(halfW + 3.2, halfW + 3.2, -0.55, 1, 24);
    const concreteMat = new THREE.MeshStandardMaterial({
      color: '#767d87',
      roughness: 0.9,
      metalness: 0.05,
      side: THREE.DoubleSide
    });
    const deckUnder = new THREE.Mesh(deckUnderGeo, concreteMat);
    deckUnder.receiveShadow = true;
    deckUnder.castShadow = true;
    this.group.add(deckUnder);

    // Side edge aprons for overpass deck walls
    const samples = this.track.samples;
    const count = samples.length;
    const sidePos = [];
    const sideIdx = [];
    const deckEdge = halfW + 3.2;
    [-1, 1].forEach((side) => {
      const baseVertex = sidePos.length / 3;
      for (let i = 0; i <= count; i++) {
        const s = samples[i % count];
        const x = s.point.x + s.right.x * (deckEdge * side);
        const z = s.point.z + s.right.z * (deckEdge * side);
        const topY = s.point.y + 0.02;
        const botY = Math.max(s.point.y - 1.35, -0.2);
        sidePos.push(x, topY, z, x, botY, z);
        if (i < count) {
          const a = baseVertex + i * 2;
          sideIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
    });
    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3));
    wallGeo.setIndex(sideIdx);
    wallGeo.computeVertexNormals();
    const wallMesh = new THREE.Mesh(
      wallGeo,
      new THREE.MeshStandardMaterial({ color: '#8a929e', roughness: 0.85, side: THREE.DoubleSide })
    );
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    this.group.add(wallMesh);

    // Red/white racing kerbs along road edges
    const kerbTex = Textures.createKerb();
    const kerbMat = new THREE.MeshStandardMaterial({
      map: kerbTex,
      roughness: 0.72,
      side: THREE.DoubleSide
    });
    const kerbWidth = 0.85;
    const leftKerbGeo = this._createRibbonGeometry(halfW + kerbWidth, -halfW, 0.055, 1, 6);
    const rightKerbGeo = this._createRibbonGeometry(-halfW, halfW + kerbWidth, 0.055, 1, 6);
    const leftKerb = new THREE.Mesh(leftKerbGeo, kerbMat);
    const rightKerb = new THREE.Mesh(rightKerbGeo, kerbMat);
    leftKerb.receiveShadow = true;
    rightKerb.receiveShadow = true;
    this.group.add(leftKerb, rightKerb);

    // Paved outer shoulders
    const shoulderMat = new THREE.MeshStandardMaterial({
      color: '#4f565f',
      roughness: 0.92,
      side: THREE.DoubleSide
    });
    const shoulderOut = halfW + this.track.shoulderWidth;
    const leftShoulder = new THREE.Mesh(
      this._createRibbonGeometry(shoulderOut, -(halfW + kerbWidth), 0.01, 1, 20),
      shoulderMat
    );
    const rightShoulder = new THREE.Mesh(
      this._createRibbonGeometry(-(halfW + kerbWidth), shoulderOut, 0.01, 1, 20),
      shoulderMat
    );
    leftShoulder.receiveShadow = true;
    rightShoulder.receiveShadow = true;
    this.group.add(leftShoulder, rightShoulder);
  }

  _buildGuardrailsAndPiers() {
    const samples = this.track.samples;
    const railOffset = this.track.guardrailOffset;

    const railMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.45,
      roughness: 0.42
    });
    const postMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      metalness: 0.5,
      roughness: 0.5
    });
    const pierMat = new THREE.MeshStandardMaterial({
      color: '#9aa3ad',
      roughness: 0.88
    });

    const postGeo = new THREE.BoxGeometry(0.18, 1.05, 0.18);
    const postsData = [];
    const railsData = [];
    const pierData = [];

    for (let i = 0; i < samples.length; i += 3) {
      const s = samples[i];
      const next = samples[(i + 3) % samples.length];
      const segLen = s.point.distanceTo(next.point);
      const mid = s.point.clone().lerp(next.point, 0.5);
      const yaw = Math.atan2(next.point.x - s.point.x, next.point.z - s.point.z);
      const pitch = -Math.atan2(next.point.y - s.point.y, Math.hypot(next.point.x - s.point.x, next.point.z - s.point.z));

      [-1, 1].forEach((side) => {
        const px = s.point.x + s.right.x * (railOffset * side);
        const pz = s.point.z + s.right.z * (railOffset * side);
        postsData.push({ x: px, y: s.point.y + 0.52, z: pz, yaw });

        const rx = mid.x + s.right.x * (railOffset * side);
        const rz = mid.z + s.right.z * (railOffset * side);
        railsData.push({ x: rx, y: mid.y + 0.72, z: rz, yaw, pitch, len: segLen + 0.25 });
      });

      // Overpass concrete support piers seated cleanly beneath the deck soffit
      if (s.point.y > 2.2 && i % 9 === 0) {
        [-1, 1].forEach((side) => {
          const offset = 6.2 * side;
          pierData.push({
            x: s.point.x + s.right.x * offset,
            z: s.point.z + s.right.z * offset,
            height: Math.max(s.point.y - 0.72, 0.5)
          });
        });
      }
    }

    const dummy = new THREE.Object3D();

    // Instanced posts
    const postInst = new THREE.InstancedMesh(postGeo, postMat, postsData.length);
    postsData.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postInst.setMatrixAt(idx, dummy.matrix);
    });
    postInst.instanceMatrix.needsUpdate = true;
    postInst.castShadow = true;
    this.group.add(postInst);

    // Instanced guardrail beams
    const beamGeo = new THREE.BoxGeometry(0.16, 0.34, 1);
    const beamInst = new THREE.InstancedMesh(beamGeo, railMat, railsData.length);
    railsData.forEach((r, idx) => {
      dummy.position.set(r.x, r.y, r.z);
      dummy.rotation.set(r.pitch, r.yaw, 0, 'YXZ');
      dummy.scale.set(1, 1, r.len);
      dummy.updateMatrix();
      beamInst.setMatrixAt(idx, dummy.matrix);
    });
    beamInst.instanceMatrix.needsUpdate = true;
    beamInst.castShadow = true;
    beamInst.receiveShadow = true;
    this.group.add(beamInst);

    // Overpass piers
    if (pierData.length > 0) {
      const pierGeo = new THREE.CylinderGeometry(1.15, 1.35, 1, 10);
      const pierInst = new THREE.InstancedMesh(pierGeo, pierMat, pierData.length);
      pierData.forEach((p, idx) => {
        dummy.position.set(p.x, p.height / 2 - 0.15, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, p.height, 1);
        dummy.updateMatrix();
        pierInst.setMatrixAt(idx, dummy.matrix);
      });
      pierInst.instanceMatrix.needsUpdate = true;
      pierInst.castShadow = true;
      pierInst.receiveShadow = true;
      this.group.add(pierInst);
    }
  }

  _buildStartGantry() {
    const s = this.track.getSampleAtDistance(12);
    const gantry = new THREE.Group();
    gantry.position.copy(s.point);
    const yaw = Math.atan2(s.flatTangent.x, s.flatTangent.z);
    gantry.rotation.y = yaw;

    const pillarMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      metalness: 0.65,
      roughness: 0.35
    });
    const span = this.track.guardrailOffset + 1.4;
    const pillarGeo = new THREE.BoxGeometry(0.9, 9.5, 0.9);
    const leftP = new THREE.Mesh(pillarGeo, pillarMat);
    leftP.position.set(span, 4.75, 0);
    const rightP = new THREE.Mesh(pillarGeo, pillarMat);
    rightP.position.set(-span, 4.75, 0);
    leftP.castShadow = true;
    rightP.castShadow = true;
    gantry.add(leftP, rightP);

    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(span * 2 + 1.8, 0.72, 0.85),
      pillarMat
    );
    beam.position.set(0, 9.25, 0);
    beam.castShadow = true;
    gantry.add(beam);

    const bannerTex = Textures.createStartBanner();
    const bannerMat = new THREE.MeshStandardMaterial({
      map: bannerTex,
      roughness: 0.45,
      emissive: new THREE.Color('#0ea5e9'),
      emissiveMap: bannerTex,
      emissiveIntensity: 0.25
    });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(22.5, 3.6, 0.45), bannerMat);
    banner.position.set(0, 7.05, 0);
    banner.castShadow = true;
    gantry.add(banner);

    // Checkered road start line
    const lineCanvas = document.createElement('canvas');
    lineCanvas.width = 512;
    lineCanvas.height = 64;
    const lctx = lineCanvas.getContext('2d');
    const size = 32;
    for (let x = 0; x < 512; x += size) {
      for (let y = 0; y < 64; y += size) {
        lctx.fillStyle = ((x / size) + (y / size)) % 2 === 0 ? '#f8fafc' : '#111827';
        lctx.fillRect(x, y, size, size);
      }
    }
    const lineTex = new THREE.CanvasTexture(lineCanvas);
    lineTex.colorSpace = THREE.SRGBColorSpace;
    const startLine = new THREE.Mesh(
      new THREE.PlaneGeometry(this.track.roadWidth - 0.6, 2.4),
      new THREE.MeshBasicMaterial({ map: lineTex, polygonOffset: true, polygonOffsetFactor: -1 })
    );
    startLine.rotation.x = -Math.PI / 2;
    startLine.position.y = 0.06;
    gantry.add(startLine);

    this.group.add(gantry);
  }

  _buildHighwaySigns() {
    const specs = [
      { frac: 0.16, title: 'DHAKA EAST', sub: 'EXIT 2 KM  ↑', bg: '#0b6b46' },
      { frac: 0.36, title: 'FLYOVER', sub: 'ELEVATED EXPRESSWAY', bg: '#1d4ed8' },
      { frac: 0.60, title: 'PADMA LINK', sub: 'HIGH SPEED ZONE', bg: '#0b6b46' },
      { frac: 0.82, title: 'FINISH STRAIGHT', sub: '← S-CURVE AHEAD', bg: '#b45309' }
    ];

    const poleMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.6, roughness: 0.4 });
    specs.forEach((spec) => {
      const s = this.track.getSampleAtDistance(this.track.totalLength * spec.frac);
      const signGroup = new THREE.Group();
      signGroup.position.set(
        s.point.x + s.right.x * (this.track.guardrailOffset + 2.4),
        s.point.y,
        s.point.z + s.right.z * (this.track.guardrailOffset + 2.4)
      );
      signGroup.rotation.y = Math.atan2(s.flatTangent.x, s.flatTangent.z);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.2, 8), poleMat);
      pole.position.y = 3.1;
      pole.castShadow = true;
      signGroup.add(pole);

      const tex = Textures.createRoadSign(spec.title, spec.sub, spec.bg);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 2.7, 0.22),
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.45,
          emissive: '#ffffff',
          emissiveMap: tex,
          emissiveIntensity: 0.12
        })
      );
      board.position.set(-2.4, 5.6, 0);
      board.castShadow = true;
      signGroup.add(board);

      this.group.add(signGroup);
    });
  }

  _buildStreetLamps() {
    const samples = this.track.samples;
    const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.65, roughness: 0.4 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fff7e6',
      emissive: '#ffcf7d',
      emissiveIntensity: 0.15,
      roughness: 0.2
    });
    this.lampBulbMat = bulbMat;

    const lampOffset = this.track.guardrailOffset + 1.05;
    let side = 1;
    for (let i = 0; i < samples.length; i += 14) {
      const s = samples[i];
      side *= -1;
      const g = new THREE.Group();
      g.position.set(
        s.point.x + s.right.x * (lampOffset * side),
        s.point.y,
        s.point.z + s.right.z * (lampOffset * side)
      );
      g.rotation.y = Math.atan2(s.flatTangent.x, s.flatTangent.z);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 7.6, 6), poleMat);
      pole.position.y = 3.8;
      g.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.14), poleMat);
      arm.position.set(-side * 1.25, 7.5, 0);
      g.add(arm);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.42), bulbMat);
      bulb.position.set(-side * 2.25, 7.36, 0);
      g.add(bulb);
      this.lampBulbs.push(bulb);

      this.group.add(g);
    }
  }

  _buildCitySkyline() {
    const palettes = [
      ['#dce3eb', '#60a5fa'],
      ['#cbd5e1', '#fbbf24'],
      ['#b8c4d4', '#93c5fd'],
      ['#d6c9bc', '#f59e0b'],
      ['#a8b5c7', '#38bdf8']
    ];

    let seed = 9001;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const placed = [];
    const samples = this.track.samples;
    const isClearOfTrack = (x, z, minDist) => {
      for (let i = 0; i < samples.length; i += 3) {
        const p = samples[i].point;
        const dx = x - p.x;
        const dz = z - p.z;
        if (dx * dx + dz * dz < minDist * minDist) return false;
      }
      return true;
    };

    // Create 5 reusable facade materials with night emissive window maps
    const materials = palettes.map(([base, accent], idx) => {
      const { map, emissiveMap } = Textures.createBuildingFacade(base, accent, 510 + idx * 97);
      const mat = new THREE.MeshStandardMaterial({
        map,
        emissive: new THREE.Color('#ffffff'),
        emissiveMap,
        emissiveIntensity: 0.0,
        roughness: 0.55,
        metalness: 0.18
      });
      this.buildingMats.push(mat);
      return mat;
    });

    const roofMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 });

    for (let attempt = 0; attempt < 260 && placed.length < 78; attempt++) {
      const angle = rand() * Math.PI * 2;
      const dist = 75 + rand() * 390;
      const x = 90 + Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const w = 16 + rand() * 24;
      const d = 16 + rand() * 24;
      const h = 24 + rand() * 76;

      if (!isClearOfTrack(x, z, Math.max(w, d) * 0.72 + 27)) continue;

      let overlaps = false;
      for (const b of placed) {
        if (Math.hypot(x - b.x, z - b.z) < (w + b.w) * 0.62) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;
      placed.push({ x, z, w, d });

      const mat = materials[placed.length % materials.length];
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        [mat, mat, roofMat, roofMat, mat, mat]
      );
      box.position.set(x, h / 2 - 0.2, z);
      box.rotation.y = Math.floor(rand() * 4) * (Math.PI / 2) + (rand() - 0.5) * 0.25;
      box.castShadow = true;
      box.receiveShadow = true;
      this.group.add(box);

      // Rooftop mechanical crown on taller towers
      if (h > 55) {
        const crown = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.55, 4.5, d * 0.55),
          roofMat
        );
        crown.position.set(x, h + 2.0, z);
        this.group.add(crown);
      }
    }
  }

  _buildTrees() {
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 4.2, 6);
    const crownGeo = new THREE.ConeGeometry(2.7, 5.2, 7);
    const crownTopGeo = new THREE.ConeGeometry(2.0, 4.2, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4c35', roughness: 0.92 });
    const crownMat = new THREE.MeshStandardMaterial({ color: '#276436', roughness: 0.85 });
    const crownTopMat = new THREE.MeshStandardMaterial({ color: '#358045', roughness: 0.82 });

    const treePositions = [];
    const samples = this.track.samples;
    let seed = 777;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < samples.length; i += 4) {
      const s = samples[i];
      if (s.point.y > 2.2) continue; // Keep overpass clear of floating trees
      [-1, 1].forEach((side) => {
        if (rand() < 0.28) return;
        const offset = this.track.guardrailOffset + 6.5 + rand() * 16;
        const tx = s.point.x + s.right.x * (offset * side);
        const tz = s.point.z + s.right.z * (offset * side);
        const scale = 0.82 + rand() * 0.55;
        treePositions.push({ x: tx, z: tz, scale });
      });
    }

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
    const crownTopInst = new THREE.InstancedMesh(crownTopGeo, crownTopMat, treePositions.length);
    const dummy = new THREE.Object3D();

    treePositions.forEach((t, idx) => {
      dummy.position.set(t.x, 2.0 * t.scale, t.z);
      dummy.rotation.set(0, idx * 1.1, 0);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(t.x, 5.2 * t.scale, t.z);
      dummy.updateMatrix();
      crownInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(t.x, 7.6 * t.scale, t.z);
      dummy.rotation.set(0, idx * 1.7 + 0.5, 0);
      dummy.updateMatrix();
      crownTopInst.setMatrixAt(idx, dummy.matrix);
    });

    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    crownTopInst.instanceMatrix.needsUpdate = true;
    this.group.add(trunkInst, crownInst, crownTopInst);
  }

  _buildDistantHills() {
    const hillMat = new THREE.MeshStandardMaterial({
      color: '#3c5d47',
      roughness: 0.96,
      flatShading: true
    });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = 560 + (i % 3) * 75;
      const h = 48 + (i % 4) * 26;
      const rad = 110 + (i % 3) * 38;
      const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), hillMat);
      hill.position.set(90 + Math.cos(a) * r, h * 0.36 - 4, Math.sin(a) * r);
      hill.rotation.y = a;
      this.group.add(hill);
    }
  }

  setNightFactor(factor) {
    for (const mat of this.buildingMats) {
      mat.emissiveIntensity = factor * 1.15;
    }
    if (this.lampBulbMat) {
      this.lampBulbMat.emissiveIntensity = 0.15 + factor * 2.2;
    }
  }
}
