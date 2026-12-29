import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { Textures } from '../world/Textures.js';

/**
 * Configures WebGL2 renderer, shadows, sky dome, and Day/Sunset/Night lighting presets.
 */
export class EngineRenderer {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#b7daf2', CONFIG.world.fogNear, CONFIG.world.fogFar);

    this.camera = new THREE.PerspectiveCamera(
      CONFIG.camera.fovBase,
      window.innerWidth / window.innerHeight,
      0.2,
      1400
    );

    // Sky dome
    const skyGeo = new THREE.SphereGeometry(950, 24, 16);
    this.skyMat = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      fog: false,
      depthWrite: false
    });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(this.skyDome);

    // Sun / moon visual disc
    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(28, 24),
      new THREE.MeshBasicMaterial({ color: '#fff6da', fog: false })
    );
    this.scene.add(this.sunDisc);

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight('#b7ddff', '#546148', 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff5e0', 2.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    const d = 95;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.currentPreset = 'day';
    this.applyPreset('day');
  }

  applyPreset(name) {
    const preset = CONFIG.lightingPresets[name] || CONFIG.lightingPresets.day;
    this.currentPreset = name;

    if (this.skyMat.map) this.skyMat.map.dispose();
    this.skyMat.map = Textures.createSkyGradient(preset.skyTop, preset.skyHorizon);
    this.skyMat.needsUpdate = true;

    this.scene.background = new THREE.Color(preset.fogColor);
    this.scene.fog.color.set(preset.fogColor);

    this.sunLight.color.set(preset.sunColor);
    this.sunLight.intensity = preset.sunIntensity;
    this.sunOffset = new THREE.Vector3(...preset.sunPos);

    this.hemiLight.color.set(preset.hemiSky);
    this.hemiLight.groundColor.set(preset.hemiGround);
    this.hemiLight.intensity = preset.hemiIntensity;

    this.sunDisc.material.color.set(preset.sunColor);
    this.sunDisc.position.copy(this.sunOffset).normalize().multiplyScalar(820);
    this.sunDisc.lookAt(0, 0, 0);

    this.renderer.toneMappingExposure = preset.exposure;
    return preset;
  }

  /** Keep shadow camera and sky dome centered on the player vehicle for crisp shadows everywhere. */
  followTarget(pos) {
    this.skyDome.position.copy(pos);
    this.sunLight.position.set(
      pos.x + this.sunOffset.x * 0.65,
      pos.y + Math.max(this.sunOffset.y * 0.65, 45),
      pos.z + this.sunOffset.z * 0.65
    );
    this.sunLight.target.position.copy(pos);
    this.sunLight.target.updateMatrixWorld();
    this.sunDisc.position.copy(pos).add(
      this.sunOffset.clone().normalize().multiplyScalar(820)
    );
    this.sunDisc.lookAt(pos);
  }

  resize(width, height) {
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
