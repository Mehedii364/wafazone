import * as THREE from 'three';

/**
 * Procedural CanvasTexture generators for zero-dependency offline PBR visuals.
 */
export const Textures = {
  createAsphalt() {
    const w = 512;
    const h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    // Deep asphalt base for crisp contrast with markings & headlights
    ctx.fillStyle = '#20242c';
    ctx.fillRect(0, 0, w, h);

    // Subtle aggregate grain noise
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 18000; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const v = 22 + Math.floor(rand() * 28);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Tire wear tracks per lane
    ctx.fillStyle = 'rgba(18, 20, 24, 0.25)';
    [110, 175, 335, 400].forEach((lx) => {
      ctx.fillRect(lx - 14, 0, 28, h);
    });

    // Edge solid white lines
    ctx.fillStyle = '#e5e9f0';
    ctx.fillRect(20, 0, 10, h);
    ctx.fillRect(w - 30, 0, 10, h);

    // Double amber center divider
    ctx.fillStyle = '#f2b138';
    ctx.fillRect(w / 2 - 11, 0, 7, h);
    ctx.fillRect(w / 2 + 4, 0, 7, h);

    // Dashed lane markings
    ctx.fillStyle = 'rgba(236, 240, 246, 0.88)';
    for (let y = 0; y < h; y += 128) {
      ctx.fillRect(w * 0.25 - 4, y + 16, 8, 66);
      ctx.fillRect(w * 0.75 - 4, y + 16, 8, 66);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  },

  createKerb() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#d93d3d';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#eef1f5';
    ctx.fillRect(0, 64, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  },

  createGrass() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#3f6a3b';
    ctx.fillRect(0, 0, 256, 256);

    let seed = 4201;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 6000; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const g = 88 + Math.floor(rand() * 44);
      const r = 46 + Math.floor(rand() * 28);
      const b = 38 + Math.floor(rand() * 20);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 3, 3);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(60, 60);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  },

  createStartBanner() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');

    // Deep slate gradient
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e293b');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 192);

    // Checkered accent bars
    const sq = 24;
    for (let x = 0; x < 1024; x += sq) {
      for (let r = 0; r < 2; r++) {
        ctx.fillStyle = ((x / sq) + r) % 2 === 0 ? '#f8fafc' : '#0f172a';
        ctx.fillRect(x, r * 14, sq, 14);
        ctx.fillRect(x, 192 - (r + 1) * 14, sq, 14);
      }
    }

    // Accent strip
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, 28, 1024, 6);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 158, 1024, 6);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 66px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MEHEDI RIDER', 512, 90);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 22px Inter, system-ui, sans-serif';
    ctx.fillText('DHAKA HIGHWAY CIRCUIT  ·  PHASE 1', 512, 136);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  },

  createRoadSign(title, subtitle, bg = '#0f6a47') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 172);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 50px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 76);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 26px Inter, system-ui, sans-serif';
    ctx.fillText(subtitle, 256, 132);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  },

  createBuildingFacade(baseHex, accentHex, seedVal) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 512);

    // Subtle concrete banding
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < 512; y += 32) {
      ctx.fillRect(0, y, 256, 3);
    }

    let seed = seedVal;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const cols = 4;
    const rows = 10;
    const padX = 16;
    const padY = 18;
    const winW = (256 - padX * (cols + 1)) / cols;
    const winH = 30;

    // Separate emissive canvas for night mode lit windows
    const emissiveCanvas = document.createElement('canvas');
    emissiveCanvas.width = 256;
    emissiveCanvas.height = 512;
    const ectx = emissiveCanvas.getContext('2d');
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 256, 512);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = padX + c * (winW + padX);
        const wy = padY + r * (winH + 19);
        const lit = rand() > 0.62;
        ctx.fillStyle = lit ? accentHex : '#1b2638';
        ctx.fillRect(wx, wy, winW, winH);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(wx, wy, winW, 5);

        if (lit) {
          ectx.fillStyle = rand() > 0.35 ? '#ffd68a' : '#bfe3ff';
          ectx.fillRect(wx + 2, wy + 2, winW - 4, winH - 4);
        }
      }
    }

    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    return { map, emissiveMap };
  },

  createSkyGradient(topColor, horizonColor) {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, topColor);
    grad.addColorStop(0.55, horizonColor);
    grad.addColorStop(0.75, horizonColor);
    grad.addColorStop(1.0, '#1c2430');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 512);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
};
