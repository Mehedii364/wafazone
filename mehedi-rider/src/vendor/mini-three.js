/**
 * Minimal zero-dependency Three.js-compatible WebGL engine (mini-three).
 * Provides real hardware-accelerated 3D rendering, lighting, fog, textures,
 * instanced meshes, and Catmull-Rom splines with zero external network deps.
 *
 * Mapped via <script type="importmap"> so swapping in full npm `three` works
 * seamlessly with zero module rewrites.
 */

export const SRGBColorSpace = 'srgb';
export const RepeatWrapping = 'repeat';
export const DoubleSide = 2;
export const BackSide = 1;
export const FrontSide = 0;
export const PCFSoftShadowMap = 2;
export const ACESFilmicToneMapping = 4;

export const MathUtils = {
  clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  },
  lerp(a, b, t) {
    return a + (b - a) * t;
  }
};

export class Color {
  constructor(val = '#ffffff') {
    this.r = 1;
    this.g = 1;
    this.b = 1;
    this.set(val);
  }

  set(val) {
    if (val instanceof Color) {
      this.r = val.r;
      this.g = val.g;
      this.b = val.b;
      return this;
    }
    if (typeof val === 'number') {
      this.r = ((val >> 16) & 255) / 255;
      this.g = ((val >> 8) & 255) / 255;
      this.b = (val & 255) / 255;
      return this;
    }
    if (typeof val === 'string') {
      const s = val.trim();
      if (s.startsWith('#')) {
        let hex = s.slice(1);
        if (hex.length === 3) {
          hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
        }
        const n = parseInt(hex, 16);
        if (!Number.isNaN(n)) {
          this.r = ((n >> 16) & 255) / 255;
          this.g = ((n >> 8) & 255) / 255;
          this.b = (n & 255) / 255;
        }
      }
    }
    return this;
  }
}

export class Vector2 {
  constructor(x = 1, y = 1) {
    this.x = x;
    this.y = y;
  }
  set(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }
}

export class Vector3 {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  copy(v) {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }
  clone() {
    return new Vector3(this.x, this.y, this.z);
  }
  add(v) {
    this.x += v.x;
    this.y += v.y;
    this.z += v.z;
    return this;
  }
  addScaledVector(v, s) {
    this.x += v.x * s;
    this.y += v.y * s;
    this.z += v.z * s;
    return this;
  }
  sub(v) {
    this.x -= v.x;
    this.y -= v.y;
    this.z -= v.z;
    return this;
  }
  subVectors(a, b) {
    this.x = a.x - b.x;
    this.y = a.y - b.y;
    this.z = a.z - b.z;
    return this;
  }
  multiplyScalar(s) {
    this.x *= s;
    this.y *= s;
    this.z *= s;
    return this;
  }
  dot(v) {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }
  crossVectors(a, b) {
    const ax = a.x, ay = a.y, az = a.z;
    const bx = b.x, by = b.y, bz = b.z;
    this.x = ay * bz - az * by;
    this.y = az * bx - ax * bz;
    this.z = ax * by - ay * bx;
    return this;
  }
  lengthSq() {
    return this.x * this.x + this.y * this.y + this.z * this.z;
  }
  length() {
    return Math.sqrt(this.lengthSq());
  }
  distanceTo(v) {
    return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z);
  }
  normalize() {
    const l = this.length();
    if (l > 1e-8) {
      this.x /= l;
      this.y /= l;
      this.z /= l;
    }
    return this;
  }
  lerp(v, t) {
    this.x += (v.x - this.x) * t;
    this.y += (v.y - this.y) * t;
    this.z += (v.z - this.z) * t;
    return this;
  }
  applyMatrix4(m) {
    const e = m.elements;
    const x = this.x, y = this.y, z = this.z;
    const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15] || 1);
    this.x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
    this.y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
    this.z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
    return this;
  }
}

class Euler {
  constructor(x = 0, y = 0, z = 0, order = 'XYZ') {
    this.x = x;
    this.y = y;
    this.z = z;
    this.order = order;
  }
  set(x, y, z, order) {
    this.x = x;
    this.y = y;
    this.z = z;
    if (order) this.order = order;
    return this;
  }
}

// Column-major 4x4 matrix math
export class Matrix4 {
  constructor() {
    this.elements = new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1
    ]);
  }

  identity() {
    const e = this.elements;
    e.fill(0);
    e[0] = e[5] = e[10] = e[15] = 1;
    return this;
  }

  copy(m) {
    this.elements.set(m.elements);
    return this;
  }

  multiplyMatrices(a, b) {
    const ae = a.elements;
    const be = b.elements;
    const te = this.elements;

    for (let col = 0; col < 4; col++) {
      const b0 = be[col * 4];
      const b1 = be[col * 4 + 1];
      const b2 = be[col * 4 + 2];
      const b3 = be[col * 4 + 3];
      te[col * 4] = ae[0] * b0 + ae[4] * b1 + ae[8] * b2 + ae[12] * b3;
      te[col * 4 + 1] = ae[1] * b0 + ae[5] * b1 + ae[9] * b2 + ae[13] * b3;
      te[col * 4 + 2] = ae[2] * b0 + ae[6] * b1 + ae[10] * b2 + ae[14] * b3;
      te[col * 4 + 3] = ae[3] * b0 + ae[7] * b1 + ae[11] * b2 + ae[15] * b3;
    }
    return this;
  }

  composeTRS(pos, rot, scale) {
    const cx = Math.cos(rot.x), sx = Math.sin(rot.x);
    const cy = Math.cos(rot.y), sy = Math.sin(rot.y);
    const cz = Math.cos(rot.z), sz = Math.sin(rot.z);

    let r00, r01, r02, r10, r11, r12, r20, r21, r22;

    if (rot.order === 'YXZ') {
      // M = Ry * Rx * Rz (ideal for yaw-pitch-roll vehicles)
      const a = cy * cz + sy * sx * sz;
      const b = sy * sx * cz - cy * sz;
      const c = sy * cx;
      const d = cx * sz;
      const f = cx * cz;
      const g = -sx;
      const h = -sy * cz + cy * sx * sz;
      const i = cy * sx * cz + sy * sz;
      const j = cy * cx;
      r00 = a; r01 = b; r02 = c;
      r10 = d; r11 = f; r12 = g;
      r20 = h; r21 = i; r22 = j;
    } else {
      // Default XYZ: M = Rx * Ry * Rz
      const ae = cx * cz, af = cx * sz, be = sx * cz, bf = sx * sz;
      r00 = cy * cz;
      r01 = -cy * sz;
      r02 = sy;
      r10 = af + be * sy;
      r11 = ae - bf * sy;
      r12 = -sx * cy;
      r20 = bf - ae * sy;
      r21 = be + af * sy;
      r22 = cx * cy;
    }

    const e = this.elements;
    e[0] = r00 * scale.x; e[4] = r01 * scale.y; e[8] = r02 * scale.z; e[12] = pos.x;
    e[1] = r10 * scale.x; e[5] = r11 * scale.y; e[9] = r12 * scale.z; e[13] = pos.y;
    e[2] = r20 * scale.x; e[6] = r21 * scale.y; e[10] = r22 * scale.z; e[14] = pos.z;
    e[3] = 0;             e[7] = 0;             e[11] = 0;            e[15] = 1;
    return this;
  }

  perspective(fovDeg, aspect, near, far) {
    const f = 1 / Math.tan((fovDeg * Math.PI) / 360);
    const nf = 1 / (near - far);
    const e = this.elements;
    e.fill(0);
    e[0] = f / Math.max(aspect, 0.001);
    e[5] = f;
    e[10] = (far + near) * nf;
    e[11] = -1;
    e[14] = 2 * far * near * nf;
    return this;
  }

  lookAt(eye, target, up) {
    const z = _v1.subVectors(eye, target).normalize();
    if (z.lengthSq() === 0) z.set(0, 0, 1);
    const x = _v2.crossVectors(up, z).normalize();
    if (x.lengthSq() === 0) {
      x.set(1, 0, 0);
    }
    const y = _v3.crossVectors(z, x).normalize();

    const e = this.elements;
    e[0] = x.x; e[4] = x.y; e[8] = x.z;  e[12] = -x.dot(eye);
    e[1] = y.x; e[5] = y.y; e[9] = y.z;  e[13] = -y.dot(eye);
    e[2] = z.x; e[6] = z.y; e[10] = z.z; e[14] = -z.dot(eye);
    e[3] = 0;   e[7] = 0;   e[11] = 0;   e[15] = 1;
    return this;
  }

  lookAtObject(eye, target, up) {
    const z = _v1.subVectors(eye, target).normalize();
    if (z.lengthSq() === 0) z.set(0, 0, 1);
    const x = _v2.crossVectors(up, z).normalize();
    if (x.lengthSq() === 0) x.set(1, 0, 0);
    const y = _v3.crossVectors(z, x).normalize();
    const e = this.elements;
    e[0] = x.x; e[4] = y.x; e[8] = z.x;  e[12] = eye.x;
    e[1] = x.y; e[5] = y.y; e[9] = z.y;  e[13] = eye.y;
    e[2] = x.z; e[6] = y.z; e[10] = z.z; e[14] = eye.z;
    e[3] = 0;   e[7] = 0;   e[11] = 0;   e[15] = 1;
    return this;
  }
}

const _v1 = new Vector3();
const _v2 = new Vector3();
const _v3 = new Vector3();
const _up = new Vector3(0, 1, 0);

// ---------- Spline ----------
export class CatmullRomCurve3 {
  constructor(points, closed = false, _type = 'catmullrom', tension = 0.5) {
    this.points = points;
    this.closed = closed;
    this.tension = tension;
    this._arcTable = [];
    this._totalLength = 0;
    this._buildArcTable(600);
  }

  _eval(t) {
    const pts = this.points;
    const n = pts.length;
    const p = (this.closed ? n : n - 1) * t;
    let idx = Math.floor(p);
    let u = p - idx;

    if (this.closed) {
      idx = ((idx % n) + n) % n;
    } else if (idx >= n - 1) {
      idx = n - 2;
      u = 1;
    }

    const p0 = pts[this.closed ? (idx - 1 + n) % n : Math.max(0, idx - 1)];
    const p1 = pts[idx];
    const p2 = pts[this.closed ? (idx + 1) % n : Math.min(n - 1, idx + 1)];
    const p3 = pts[this.closed ? (idx + 2) % n : Math.min(n - 1, idx + 2)];

    const u2 = u * u;
    const u3 = u2 * u;
    const s = this.tension;

    const c0 = -s * u3 + 2 * s * u2 - s * u;
    const c1 = (2 - s) * u3 + (s - 3) * u2 + 1;
    const c2 = (s - 2) * u3 + (3 - 2 * s) * u2 + s * u;
    const c3 = s * u3 - s * u2;

    return new Vector3(
      c0 * p0.x + c1 * p1.x + c2 * p2.x + c3 * p3.x,
      c0 * p0.y + c1 * p1.y + c2 * p2.y + c3 * p3.y,
      c0 * p0.z + c1 * p1.z + c2 * p2.z + c3 * p3.z
    );
  }

  _buildArcTable(segs) {
    this._arcTable = [0];
    let prev = this._eval(0);
    let sum = 0;
    for (let i = 1; i <= segs; i++) {
      const pt = this._eval(i / segs);
      sum += pt.distanceTo(prev);
      this._arcTable.push(sum);
      prev = pt;
    }
    this._totalLength = sum;
  }

  getLength() {
    return this._totalLength;
  }

  _uToT(u) {
    const targetLen = MathUtils.clamp(u, 0, 1) * this._totalLength;
    const tbl = this._arcTable;
    let lo = 0;
    let hi = tbl.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tbl[mid] < targetLen) lo = mid + 1;
      else hi = mid;
    }
    const i = Math.max(0, lo - 1);
    const segLen = tbl[i + 1] - tbl[i];
    const frac = segLen > 1e-6 ? (targetLen - tbl[i]) / segLen : 0;
    return (i + frac) / (tbl.length - 1);
  }

  getPointAt(u) {
    return this._eval(this._uToT(u));
  }

  getTangentAt(u) {
    const eps = 0.0015;
    const a = this.getPointAt((u - eps + 1) % 1);
    const b = this.getPointAt((u + eps) % 1);
    return b.sub(a).normalize();
  }
}

// ---------- Scene Graph ----------
export class Object3D {
  constructor() {
    this.position = new Vector3(0, 0, 0);
    this.rotation = new Euler(0, 0, 0, 'XYZ');
    this.scale = new Vector3(1, 1, 1);
    this.children = [];
    this.parent = null;
    this.visible = true;
    this.matrix = new Matrix4();
    this.matrixWorld = new Matrix4();
    this.castShadow = false;
    this.receiveShadow = false;
    this._useLookMatrix = false;
    this._lookTarget = null;
  }

  add(...objs) {
    for (const o of objs) {
      if (!o) continue;
      if (o.parent) {
        const idx = o.parent.children.indexOf(o);
        if (idx >= 0) o.parent.children.splice(idx, 1);
      }
      o.parent = this;
      this.children.push(o);
    }
    return this;
  }

  lookAt(x, y, z) {
    if (x instanceof Vector3) {
      this._lookTarget = x.clone();
    } else {
      this._lookTarget = new Vector3(x, y, z);
    }
    this._useLookMatrix = true;
  }

  updateMatrix() {
    if (this._useLookMatrix && this._lookTarget) {
      this.matrix.lookAtObject(this.position, this._lookTarget, _up);
    } else {
      this.matrix.composeTRS(this.position, this.rotation, this.scale);
    }
  }

  updateMatrixWorld(force = false) {
    this.updateMatrix();
    if (this.parent) {
      this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
    } else {
      this.matrixWorld.copy(this.matrix);
    }
    for (let i = 0; i < this.children.length; i++) {
      this.children[i].updateMatrixWorld(force);
    }
  }
}

export class Group extends Object3D {}

export class Fog {
  constructor(color, near, far) {
    this.color = new Color(color);
    this.near = near;
    this.far = far;
  }
}

export class Scene extends Object3D {
  constructor() {
    super();
    this.background = new Color('#000000');
    this.fog = null;
  }
}

export class PerspectiveCamera extends Object3D {
  constructor(fov = 60, aspect = 1, near = 0.2, far = 1000) {
    super();
    this.fov = fov;
    this.aspect = aspect;
    this.near = near;
    this.far = far;
    this.projectionMatrix = new Matrix4();
    this.viewMatrix = new Matrix4();
    this._lookVec = new Vector3(0, 0, -1);
    this.updateProjectionMatrix();
  }

  updateProjectionMatrix() {
    this.projectionMatrix.perspective(this.fov, this.aspect, this.near, this.far);
  }

  lookAt(x, y, z) {
    if (x instanceof Vector3) this._lookVec.copy(x);
    else this._lookVec.set(x, y, z);
    this.viewMatrix.lookAt(this.position, this._lookVec, _up);
  }
}

// ---------- Lights ----------
export class HemisphereLight extends Object3D {
  constructor(skyColor, groundColor, intensity = 1) {
    super();
    this.isHemisphereLight = true;
    this.color = new Color(skyColor);
    this.groundColor = new Color(groundColor);
    this.intensity = intensity;
  }
}

export class DirectionalLight extends Object3D {
  constructor(color, intensity = 1) {
    super();
    this.isDirectionalLight = true;
    this.color = new Color(color);
    this.intensity = intensity;
    this.target = new Object3D();
    this.shadow = {
      mapSize: { width: 1024, height: 1024 },
      camera: { near: 1, far: 200, left: -50, right: 50, top: 50, bottom: -50 },
      bias: 0
    };
  }
}

export class SpotLight extends Object3D {
  constructor(color, intensity = 0, distance = 50, angle = Math.PI / 5, penumbra = 0.5, decay = 1) {
    super();
    this.isSpotLight = true;
    this.color = new Color(color);
    this.intensity = intensity;
    this.distance = distance;
    this.angle = angle;
    this.penumbra = penumbra;
    this.decay = decay;
    this.target = new Object3D();
  }
}

// ---------- Textures ----------
let _texId = 1;
export class CanvasTexture {
  constructor(canvas) {
    this.id = _texId++;
    this.image = canvas;
    this.wrapS = 'clamp';
    this.wrapT = 'clamp';
    this.repeat = new Vector2(1, 1);
    this.colorSpace = SRGBColorSpace;
    this.anisotropy = 1;
    this.needsUpdate = true;
    this._glTex = null;
  }
  dispose() {
    this._disposed = true;
  }
}

// ---------- Materials ----------
export class Material {
  constructor(opts = {}) {
    this.color = new Color(opts.color ?? '#ffffff');
    this.map = opts.map ?? null;
    this.emissive = new Color(opts.emissive ?? '#000000');
    this.emissiveMap = opts.emissiveMap ?? null;
    this.emissiveIntensity = opts.emissiveIntensity ?? 1.0;
    this.roughness = opts.roughness ?? 0.7;
    this.metalness = opts.metalness ?? 0.0;
    this.transparent = opts.transparent ?? false;
    this.opacity = opts.opacity ?? 1.0;
    this.depthWrite = opts.depthWrite ?? !this.transparent;
    this.side = opts.side ?? FrontSide;
    this.fog = opts.fog ?? true;
    this.polygonOffset = opts.polygonOffset ?? false;
    this.polygonOffsetFactor = opts.polygonOffsetFactor ?? 0;
    this.needsUpdate = false;
  }
}

export class MeshBasicMaterial extends Material {
  constructor(opts = {}) {
    super(opts);
    this.isBasic = true;
  }
}

export class MeshStandardMaterial extends Material {
  constructor(opts = {}) {
    super(opts);
    this.isBasic = false;
  }
}

// ---------- Geometry ----------
export class BufferAttribute {
  constructor(array, itemSize) {
    this.array = array instanceof Float32Array ? array : new Float32Array(array);
    this.itemSize = itemSize;
  }
}

export class Float32BufferAttribute extends BufferAttribute {
  constructor(arr, itemSize) {
    super(arr instanceof Float32Array ? arr : new Float32Array(arr), itemSize);
  }
}

export class BufferGeometry {
  constructor() {
    this.attributes = {};
    this.index = null;
    this.groups = [];
    this._gpu = null;
  }

  setAttribute(name, attr) {
    this.attributes[name] = attr;
    return this;
  }

  setIndex(idx) {
    this.index = idx instanceof Uint16Array || idx instanceof Uint32Array
      ? idx
      : new Uint32Array(idx);
    return this;
  }

  computeVertexNormals() {
    const pos = this.attributes.position.array;
    const normals = new Float32Array(pos.length);
    const idx = this.index;

    const addTri = (a, b, c) => {
      const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
      const bx = pos[b * 3], by = pos[b * 3 + 1], bz = pos[b * 3 + 2];
      const cx = pos[c * 3], cy = pos[c * 3 + 1], cz = pos[c * 3 + 2];
      const ux = bx - ax, uy = by - ay, uz = bz - az;
      const vx = cx - ax, vy = cy - ay, vz = cz - az;
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      normals[a * 3] += nx; normals[a * 3 + 1] += ny; normals[a * 3 + 2] += nz;
      normals[b * 3] += nx; normals[b * 3 + 1] += ny; normals[b * 3 + 2] += nz;
      normals[c * 3] += nx; normals[c * 3 + 1] += ny; normals[c * 3 + 2] += nz;
    };

    if (idx) {
      for (let i = 0; i < idx.length; i += 3) {
        addTri(idx[i], idx[i + 1], idx[i + 2]);
      }
    } else {
      for (let i = 0; i < pos.length / 3; i += 3) {
        addTri(i, i + 1, i + 2);
      }
    }

    for (let i = 0; i < normals.length; i += 3) {
      const l = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
      normals[i] /= l;
      normals[i + 1] /= l;
      normals[i + 2] /= l;
    }

    this.attributes.normal = new Float32BufferAttribute(normals, 3);
  }
}

export class BoxGeometry extends BufferGeometry {
  constructor(w = 1, h = 1, d = 1) {
    super();
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const faces = [
      // +X (right)
      { n: [1, 0, 0], v: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]] },
      // -X (left)
      { n: [-1, 0, 0], v: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]] },
      // +Y (top)
      { n: [0, 1, 0], v: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]] },
      // -Y (bottom)
      { n: [0, -1, 0], v: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]] },
      // +Z (front)
      { n: [0, 0, 1], v: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]] },
      // -Z (back)
      { n: [0, 0, -1], v: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]] }
    ];

    const pos = [], norm = [], uv = [], idx = [];
    faces.forEach((f, fi) => {
      const base = fi * 4;
      f.v.forEach((pt) => {
        pos.push(pt[0], pt[1], pt[2]);
        norm.push(f.n[0], f.n[1], f.n[2]);
      });
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      this.groups.push({ start: fi * 6, count: 6, materialIndex: fi });
    });

    this.setAttribute('position', new Float32BufferAttribute(pos, 3));
    this.setAttribute('normal', new Float32BufferAttribute(norm, 3));
    this.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    this.setIndex(idx);
  }
}

export class PlaneGeometry extends BufferGeometry {
  constructor(w = 1, h = 1) {
    super();
    const hw = w / 2, hh = h / 2;
    this.setAttribute('position', new Float32BufferAttribute([
      -hw, -hh, 0,  hw, -hh, 0,  hw, hh, 0,  -hw, hh, 0
    ], 3));
    this.setAttribute('normal', new Float32BufferAttribute([
      0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1
    ], 3));
    this.setAttribute('uv', new Float32BufferAttribute([
      0, 0,  1, 0,  1, 1,  0, 1
    ], 2));
    this.setIndex([0, 1, 2, 0, 2, 3]);
  }
}

export class CircleGeometry extends BufferGeometry {
  constructor(radius = 1, segments = 16) {
    super();
    const pos = [0, 0, 0], norm = [0, 0, 1], uv = [0.5, 0.5], idx = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a) * radius;
      pos.push(x, y, 0);
      norm.push(0, 0, 1);
      uv.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
      if (i > 0) idx.push(0, i, i + 1);
    }
    this.setAttribute('position', new Float32BufferAttribute(pos, 3));
    this.setAttribute('normal', new Float32BufferAttribute(norm, 3));
    this.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    this.setIndex(idx);
  }
}

export class SphereGeometry extends BufferGeometry {
  constructor(radius = 1, wSegs = 20, hSegs = 14) {
    super();
    const pos = [], norm = [], uv = [], idx = [];
    for (let y = 0; y <= hSegs; y++) {
      const v = y / hSegs;
      const phi = v * Math.PI;
      for (let x = 0; x <= wSegs; x++) {
        const u = x / wSegs;
        const theta = u * Math.PI * 2;
        const nx = -Math.cos(theta) * Math.sin(phi);
        const ny = Math.cos(phi);
        const nz = Math.sin(theta) * Math.sin(phi);
        pos.push(radius * nx, radius * ny, radius * nz);
        norm.push(nx, ny, nz);
        uv.push(u, 1 - v);
      }
    }
    const stride = wSegs + 1;
    for (let y = 0; y < hSegs; y++) {
      for (let x = 0; x < wSegs; x++) {
        const a = y * stride + x;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    this.setAttribute('position', new Float32BufferAttribute(pos, 3));
    this.setAttribute('normal', new Float32BufferAttribute(norm, 3));
    this.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    this.setIndex(idx);
  }
}

export class CylinderGeometry extends BufferGeometry {
  constructor(rt = 1, rb = 1, height = 1, segs = 12, _hSegs = 1, openEnded = false) {
    super();
    const pos = [], norm = [], uv = [], idx = [];
    const hh = height / 2;
    const slope = (rb - rt) / Math.max(height, 1e-4);

    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = u * Math.PI * 2;
      const sa = Math.sin(a), ca = Math.cos(a);
      const nl = Math.hypot(1, slope);
      const nx = sa / nl, ny = slope / nl, nz = ca / nl;

      pos.push(rt * sa, hh, rt * ca);
      norm.push(nx, ny, nz);
      uv.push(u, 1);

      pos.push(rb * sa, -hh, rb * ca);
      norm.push(nx, ny, nz);
      uv.push(u, 0);

      if (i < segs) {
        const p = i * 2;
        idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
      }
    }

    if (!openEnded) {
      // Top cap
      if (rt > 0.0001) {
        const cIdx = pos.length / 3;
        pos.push(0, hh, 0);
        norm.push(0, 1, 0);
        uv.push(0.5, 0.5);
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          pos.push(rt * Math.sin(a), hh, rt * Math.cos(a));
          norm.push(0, 1, 0);
          uv.push(0.5 + Math.sin(a) * 0.5, 0.5 + Math.cos(a) * 0.5);
          if (i > 0) idx.push(cIdx, cIdx + i, cIdx + i + 1);
        }
      }
      // Bottom cap
      if (rb > 0.0001) {
        const cIdx = pos.length / 3;
        pos.push(0, -hh, 0);
        norm.push(0, -1, 0);
        uv.push(0.5, 0.5);
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          pos.push(rb * Math.sin(a), -hh, rb * Math.cos(a));
          norm.push(0, -1, 0);
          uv.push(0.5 + Math.sin(a) * 0.5, 0.5 + Math.cos(a) * 0.5);
          if (i > 0) idx.push(cIdx, cIdx + i + 1, cIdx + i);
        }
      }
    }

    this.setAttribute('position', new Float32BufferAttribute(pos, 3));
    this.setAttribute('normal', new Float32BufferAttribute(norm, 3));
    this.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    this.setIndex(idx);
  }
}

export class ConeGeometry extends CylinderGeometry {
  constructor(r = 1, height = 1, segs = 12, hSegs = 1, openEnded = false) {
    super(0, r, height, segs, hSegs, openEnded);
  }
}

// ---------- Meshes ----------
export class Mesh extends Object3D {
  constructor(geometry, material) {
    super();
    this.geometry = geometry;
    this.material = material;
    this.isMesh = true;
  }
}

export class InstancedMesh extends Mesh {
  constructor(geometry, material, count) {
    super(geometry, material);
    this.isInstancedMesh = true;
    this.count = count;
    this.matrices = Array.from({ length: count }, () => new Matrix4());
    this.instanceMatrix = { needsUpdate: false };
  }

  setMatrixAt(i, matrix) {
    this.matrices[i].copy(matrix);
  }
}

// ---------- WebGL Shaders ----------
const VS_SRC = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec2 aUv;

uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;
uniform vec2 uUvRepeat;

varying vec3 vWorldPos;
varying vec3 vWorldNorm;
varying vec2 vUv;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vWorldNorm = normalize(mat3(uModel) * aNorm);
  vUv = aUv * uUvRepeat;
  gl_Position = uProj * uView * wp;
}
`;

const FS_SRC = `
precision mediump float;

varying vec3 vWorldPos;
varying vec3 vWorldNorm;
varying vec2 vUv;

uniform vec3 uColor;
uniform vec3 uEmissive;
uniform float uEmissiveIntensity;
uniform float uOpacity;
uniform float uRoughness;
uniform float uMetalness;
uniform float uIsBasic;
uniform float uUseMap;
uniform float uUseEmissiveMap;
uniform sampler2D uMap;
uniform sampler2D uEmissiveMap;

uniform vec3 uCamPos;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunIntensity;
uniform vec3 uHemiSky;
uniform vec3 uHemiGround;
uniform float uHemiIntensity;

uniform vec3 uSpotPos;
uniform vec3 uSpotDir;
uniform vec3 uSpotColor;
uniform float uSpotIntensity;
uniform float uSpotDist;

uniform float uFogEnabled;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform float uExposure;

void main() {
  vec4 baseSample = uUseMap > 0.5 ? texture2D(uMap, vUv) : vec4(1.0);
  vec3 albedo = baseSample.rgb * uColor;
  float alpha = baseSample.a * uOpacity;

  vec3 col;
  if (uIsBasic > 0.5) {
    col = albedo;
  } else {
    vec3 N = normalize(vWorldNorm);
    vec3 V = normalize(uCamPos - vWorldPos);
    if (!gl_FrontFacing) N = -N;

    // Hemisphere ambient
    float hemi = N.y * 0.5 + 0.5;
    vec3 ambient = mix(uHemiGround, uHemiSky, hemi) * uHemiIntensity * albedo;

    // Sun diffuse + Blinn-Phong specular
    vec3 L = normalize(uSunDir);
    float ndl = max(dot(N, L), 0.0);
    vec3 diff = albedo * uSunColor * (ndl * uSunIntensity * 0.72);

    vec3 H = normalize(L + V);
    float shininess = mix(96.0, 6.0, uRoughness);
    float specStrength = mix(0.18, 0.92, uMetalness) * (1.0 - uRoughness * 0.65);
    float spec = pow(max(dot(N, H), 0.0), shininess) * ndl * specStrength;
    vec3 specCol = mix(vec3(1.0), albedo, uMetalness) * uSunColor * (spec * uSunIntensity * 0.5);

    // Vehicle headlight spotlight (active at night/sunset)
    vec3 spotLightCol = vec3(0.0);
    if (uSpotIntensity > 0.01) {
      vec3 toLight = uSpotPos - vWorldPos;
      float d = length(toLight);
      if (d < uSpotDist) {
        vec3 sL = toLight / max(d, 0.001);
        float theta = dot(-sL, normalize(uSpotDir));
        float cone = smoothstep(0.66, 0.92, theta);
        float atten = (1.0 - d / uSpotDist);
        atten = atten * atten;
        float sNdl = max(dot(N, sL), 0.0);
        spotLightCol = albedo * uSpotColor * (uSpotIntensity * 0.08 * cone * atten * (0.4 + 0.6 * sNdl));
      }
    }

    vec3 emTex = uUseEmissiveMap > 0.5 ? texture2D(uEmissiveMap, vUv).rgb : vec3(1.0);
    vec3 em = uEmissive * emTex * uEmissiveIntensity;

    col = ambient + diff + specCol + spotLightCol + em;
  }

  // Exposure + gentle ACES-like filmic curve
  col *= uExposure;
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);

  // Atmospheric distance fog
  if (uFogEnabled > 0.5) {
    float dist = length(vWorldPos - uCamPos);
    float fogFactor = clamp((dist - uFogNear) / max(uFogFar - uFogNear, 1.0), 0.0, 1.0);
    col = mix(col, uFogColor, fogFactor);
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), alpha);
}
`;

// ---------- Renderer ----------
export class WebGLRenderer {
  constructor(opts = {}) {
    this.domElement = opts.canvas;
    const gl = this.domElement.getContext('webgl2', { antialias: opts.antialias ?? true, alpha: false })
      || this.domElement.getContext('webgl', { antialias: opts.antialias ?? true, alpha: false });
    if (!gl) {
      throw new Error('WebGL context unavailable');
    }
    this.gl = gl;
    this.pixelRatio = 1;
    this.toneMapping = ACESFilmicToneMapping;
    this.toneMappingExposure = 1.05;
    this.shadowMap = { enabled: false, type: PCFSoftShadowMap };

    // Enable 32-bit index buffers in WebGL1 if needed
    this.isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    if (!this.isWebGL2) {
      gl.getExtension('OES_element_index_uint');
    }

    this.program = this._compileProgram(VS_SRC, FS_SRC);
    gl.useProgram(this.program);

    this.loc = {
      aPos: gl.getAttribLocation(this.program, 'aPos'),
      aNorm: gl.getAttribLocation(this.program, 'aNorm'),
      aUv: gl.getAttribLocation(this.program, 'aUv'),
      uModel: gl.getUniformLocation(this.program, 'uModel'),
      uView: gl.getUniformLocation(this.program, 'uView'),
      uProj: gl.getUniformLocation(this.program, 'uProj'),
      uUvRepeat: gl.getUniformLocation(this.program, 'uUvRepeat'),
      uColor: gl.getUniformLocation(this.program, 'uColor'),
      uEmissive: gl.getUniformLocation(this.program, 'uEmissive'),
      uEmissiveIntensity: gl.getUniformLocation(this.program, 'uEmissiveIntensity'),
      uOpacity: gl.getUniformLocation(this.program, 'uOpacity'),
      uRoughness: gl.getUniformLocation(this.program, 'uRoughness'),
      uMetalness: gl.getUniformLocation(this.program, 'uMetalness'),
      uIsBasic: gl.getUniformLocation(this.program, 'uIsBasic'),
      uUseMap: gl.getUniformLocation(this.program, 'uUseMap'),
      uUseEmissiveMap: gl.getUniformLocation(this.program, 'uUseEmissiveMap'),
      uMap: gl.getUniformLocation(this.program, 'uMap'),
      uEmissiveMap: gl.getUniformLocation(this.program, 'uEmissiveMap'),
      uCamPos: gl.getUniformLocation(this.program, 'uCamPos'),
      uSunDir: gl.getUniformLocation(this.program, 'uSunDir'),
      uSunColor: gl.getUniformLocation(this.program, 'uSunColor'),
      uSunIntensity: gl.getUniformLocation(this.program, 'uSunIntensity'),
      uHemiSky: gl.getUniformLocation(this.program, 'uHemiSky'),
      uHemiGround: gl.getUniformLocation(this.program, 'uHemiGround'),
      uHemiIntensity: gl.getUniformLocation(this.program, 'uHemiIntensity'),
      uSpotPos: gl.getUniformLocation(this.program, 'uSpotPos'),
      uSpotDir: gl.getUniformLocation(this.program, 'uSpotDir'),
      uSpotColor: gl.getUniformLocation(this.program, 'uSpotColor'),
      uSpotIntensity: gl.getUniformLocation(this.program, 'uSpotIntensity'),
      uSpotDist: gl.getUniformLocation(this.program, 'uSpotDist'),
      uFogEnabled: gl.getUniformLocation(this.program, 'uFogEnabled'),
      uFogColor: gl.getUniformLocation(this.program, 'uFogColor'),
      uFogNear: gl.getUniformLocation(this.program, 'uFogNear'),
      uFogFar: gl.getUniformLocation(this.program, 'uFogFar'),
      uExposure: gl.getUniformLocation(this.program, 'uExposure')
    };

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(this.loc.uMap, 0);
    gl.uniform1i(this.loc.uEmissiveMap, 1);

    this._scratchModel = new Matrix4();
    this._opaqueList = [];
    this._transList = [];
  }

  _compileProgram(vs, fs) {
    const gl = this.gl;
    const mk = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile failed');
      }
      return sh;
    };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p) || 'Program link failed');
    }
    return p;
  }

  setPixelRatio(r) {
    this.pixelRatio = r;
  }

  setSize(w, h) {
    this.domElement.width = Math.max(1, Math.floor(w * this.pixelRatio));
    this.domElement.height = Math.max(1, Math.floor(h * this.pixelRatio));
    this.gl.viewport(0, 0, this.domElement.width, this.domElement.height);
  }

  _uploadGeometry(geo) {
    if (geo._gpu) return geo._gpu;
    const gl = this.gl;
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, geo.attributes.position.array, gl.STATIC_DRAW);

    const normArr = geo.attributes.normal?.array || new Float32Array(geo.attributes.position.array.length);
    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, normArr, gl.STATIC_DRAW);

    const vertCount = geo.attributes.position.array.length / 3;
    const uvArr = geo.attributes.uv?.array || new Float32Array(vertCount * 2);
    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, uvArr, gl.STATIC_DRAW);

    let idxBuf = null;
    let idxCount = 0;
    let idxType = gl.UNSIGNED_INT;
    if (geo.index) {
      idxBuf = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      if (this.isWebGL2 || geo.index.length > 65535) {
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.index instanceof Uint32Array ? geo.index : new Uint32Array(geo.index), gl.STATIC_DRAW);
        idxType = gl.UNSIGNED_INT;
      } else {
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(geo.index), gl.STATIC_DRAW);
        idxType = gl.UNSIGNED_SHORT;
      }
      idxCount = geo.index.length;
    }

    geo._gpu = { posBuf, normBuf, uvBuf, idxBuf, idxCount, vertCount, idxType };
    return geo._gpu;
  }

  _uploadTexture(tex) {
    const gl = this.gl;
    if (!tex._glTex || tex.needsUpdate) {
      if (!tex._glTex) tex._glTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex._glTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex.image);
      const wrapS = tex.wrapS === RepeatWrapping ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      const wrapT = tex.wrapT === RepeatWrapping ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT);
      const isPOT = (n) => (n & (n - 1)) === 0;
      if (isPOT(tex.image.width) && isPOT(tex.image.height)) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      tex.needsUpdate = false;
    }
    return tex._glTex;
  }

  _bindMaterial(mat, fog) {
    const gl = this.gl;
    const l = this.loc;
    gl.uniform3f(l.uColor, mat.color.r, mat.color.g, mat.color.b);
    gl.uniform3f(l.uEmissive, mat.emissive.r, mat.emissive.g, mat.emissive.b);
    gl.uniform1f(l.uEmissiveIntensity, mat.emissiveIntensity);
    gl.uniform1f(l.uOpacity, mat.opacity);
    gl.uniform1f(l.uRoughness, mat.roughness);
    gl.uniform1f(l.uMetalness, mat.metalness);
    gl.uniform1f(l.uIsBasic, mat.isBasic ? 1.0 : 0.0);

    const repeat = mat.map ? mat.map.repeat : { x: 1, y: 1 };
    gl.uniform2f(l.uUvRepeat, repeat.x, repeat.y);

    if (mat.map) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this._uploadTexture(mat.map));
      gl.uniform1f(l.uUseMap, 1.0);
    } else {
      gl.uniform1f(l.uUseMap, 0.0);
    }

    if (mat.emissiveMap) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this._uploadTexture(mat.emissiveMap));
      gl.uniform1f(l.uUseEmissiveMap, 1.0);
    } else {
      gl.uniform1f(l.uUseEmissiveMap, 0.0);
    }

    if (mat.side === DoubleSide) {
      gl.disable(gl.CULL_FACE);
    } else if (mat.side === BackSide) {
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
    } else {
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
    }

    if (mat.polygonOffset) {
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(mat.polygonOffsetFactor, -1);
    } else {
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }

    gl.depthMask(mat.depthWrite);
    gl.uniform1f(l.uFogEnabled, fog && mat.fog ? 1.0 : 0.0);
  }

  _drawMesh(mesh, sceneFog) {
    const gl = this.gl;
    const gpu = this._uploadGeometry(mesh.geometry);

    gl.bindBuffer(gl.ARRAY_BUFFER, gpu.posBuf);
    gl.enableVertexAttribArray(this.loc.aPos);
    gl.vertexAttribPointer(this.loc.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, gpu.normBuf);
    gl.enableVertexAttribArray(this.loc.aNorm);
    gl.vertexAttribPointer(this.loc.aNorm, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, gpu.uvBuf);
    gl.enableVertexAttribArray(this.loc.aUv);
    gl.vertexAttribPointer(this.loc.aUv, 2, gl.FLOAT, false, 0, 0);

    if (gpu.idxBuf) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gpu.idxBuf);
    }

    const drawSub = (mat, startIdx, countIdx) => {
      this._bindMaterial(mat, sceneFog);
      if (gpu.idxBuf) {
        const bytesPerIdx = gpu.idxType === gl.UNSIGNED_INT ? 4 : 2;
        gl.drawElements(gl.TRIANGLES, countIdx, gpu.idxType, startIdx * bytesPerIdx);
      } else {
        gl.drawArrays(gl.TRIANGLES, 0, gpu.vertCount);
      }
    };

    if (mesh.isInstancedMesh) {
      for (let i = 0; i < mesh.count; i++) {
        this._scratchModel.multiplyMatrices(mesh.matrixWorld, mesh.matrices[i]);
        gl.uniformMatrix4fv(this.loc.uModel, false, this._scratchModel.elements);
        if (i === 0) this._bindMaterial(mesh.material, sceneFog);
        if (gpu.idxBuf) {
          gl.drawElements(gl.TRIANGLES, gpu.idxCount, gpu.idxType, 0);
        } else {
          gl.drawArrays(gl.TRIANGLES, 0, gpu.vertCount);
        }
      }
      return;
    }

    gl.uniformMatrix4fv(this.loc.uModel, false, mesh.matrixWorld.elements);
    if (Array.isArray(mesh.material) && mesh.geometry.groups.length > 0) {
      for (const grp of mesh.geometry.groups) {
        const mat = mesh.material[grp.materialIndex] || mesh.material[0];
        drawSub(mat, grp.start, grp.count);
      }
    } else {
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      drawSub(mat, 0, gpu.idxCount);
    }
  }

  render(scene, camera) {
    const gl = this.gl;
    scene.updateMatrixWorld(true);

    const bg = scene.background || new Color('#0b101c');
    gl.clearColor(bg.r, bg.g, bg.b, 1.0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Gather lights & drawable meshes
    let dirLight = null;
    let hemiLight = null;
    let spotLight = null;
    this._opaqueList.length = 0;
    this._transList.length = 0;

    const visit = (obj) => {
      if (!obj.visible) return;
      if (obj.isDirectionalLight) dirLight = obj;
      else if (obj.isHemisphereLight) hemiLight = obj;
      else if (obj.isSpotLight) spotLight = obj;
      else if (obj.isMesh) {
        const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (mat.transparent) this._transList.push(obj);
        else this._opaqueList.push(obj);
      }
      for (let i = 0; i < obj.children.length; i++) visit(obj.children[i]);
    };
    visit(scene);

    // Shared frame uniforms
    const l = this.loc;
    gl.uniformMatrix4fv(l.uView, false, camera.viewMatrix.elements);
    gl.uniformMatrix4fv(l.uProj, false, camera.projectionMatrix.elements);
    gl.uniform3f(l.uCamPos, camera.position.x, camera.position.y, camera.position.z);
    gl.uniform1f(l.uExposure, this.toneMappingExposure);

    if (dirLight) {
      const d = _v1.subVectors(dirLight.position, dirLight.target.position).normalize();
      gl.uniform3f(l.uSunDir, d.x, d.y, d.z);
      gl.uniform3f(l.uSunColor, dirLight.color.r, dirLight.color.g, dirLight.color.b);
      gl.uniform1f(l.uSunIntensity, dirLight.intensity);
    } else {
      gl.uniform3f(l.uSunDir, 0.5, 0.8, 0.3);
      gl.uniform3f(l.uSunColor, 1, 1, 1);
      gl.uniform1f(l.uSunIntensity, 1.0);
    }

    if (hemiLight) {
      gl.uniform3f(l.uHemiSky, hemiLight.color.r, hemiLight.color.g, hemiLight.color.b);
      gl.uniform3f(l.uHemiGround, hemiLight.groundColor.r, hemiLight.groundColor.g, hemiLight.groundColor.b);
      gl.uniform1f(l.uHemiIntensity, hemiLight.intensity);
    } else {
      gl.uniform3f(l.uHemiSky, 0.6, 0.7, 0.9);
      gl.uniform3f(l.uHemiGround, 0.25, 0.25, 0.25);
      gl.uniform1f(l.uHemiIntensity, 0.7);
    }

    if (spotLight && spotLight.intensity > 0.01) {
      const se = spotLight.matrixWorld.elements;
      const te = spotLight.target.matrixWorld.elements;
      const sx = se[12], sy = se[13], sz = se[14];
      const tx = te[12], ty = te[13], tz = te[14];
      const dl = Math.hypot(tx - sx, ty - sy, tz - sz) || 1;
      gl.uniform3f(l.uSpotPos, sx, sy, sz);
      gl.uniform3f(l.uSpotDir, (tx - sx) / dl, (ty - sy) / dl, (tz - sz) / dl);
      gl.uniform3f(l.uSpotColor, spotLight.color.r, spotLight.color.g, spotLight.color.b);
      gl.uniform1f(l.uSpotIntensity, spotLight.intensity);
      gl.uniform1f(l.uSpotDist, spotLight.distance);
    } else {
      gl.uniform1f(l.uSpotIntensity, 0);
    }

    if (scene.fog) {
      gl.uniform3f(l.uFogColor, scene.fog.color.r, scene.fog.color.g, scene.fog.color.b);
      gl.uniform1f(l.uFogNear, scene.fog.near);
      gl.uniform1f(l.uFogFar, scene.fog.far);
    }

    // Opaque pass
    for (let i = 0; i < this._opaqueList.length; i++) {
      this._drawMesh(this._opaqueList[i], scene.fog);
    }
    // Transparent pass (contact shadows, headlight beams, nitro flames)
    for (let i = 0; i < this._transList.length; i++) {
      this._drawMesh(this._transList[i], scene.fog);
    }
    gl.depthMask(true);
  }
}
