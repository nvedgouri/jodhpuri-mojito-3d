import * as THREE from 'three';

export const BOTTLE_DIMS = {
  Y_BASE: -1.36,
  Y_PETAL_END: -1.0,
  Y_LABEL_BOTTOM: -0.9,
  Y_LABEL_TOP: 0.22,
  Y_CYL_END: 0.24,
  Y_LIQUID_REST: 0.62,
  Y_SHOULDER_END: 0.92,
  Y_COLLAR: 0.965,
  Y_NECK_TOP: 1.29,
  Y_CAP_BASE: 1.0,
  CAP_HEIGHT: 0.38,
  R_BODY: 0.52,
  R_NECK: 0.292,
  WALL: 0.018
} as const;

export function getOuterRadiusAtY(y: number): number {
  const {
    Y_BASE,
    Y_PETAL_END,
    Y_CYL_END,
    Y_SHOULDER_END,
    Y_COLLAR,
    Y_NECK_TOP,
    R_BODY,
    R_NECK
  } = BOTTLE_DIMS;

  if (y <= Y_BASE) return 0.001;

  if (y < Y_PETAL_END) {
    const t = Math.max(0, Math.min(1, (y - Y_BASE) / (Y_PETAL_END - Y_BASE)));
    return R_BODY * Math.sqrt(Math.max(0.0001, 1 - Math.pow(1 - t, 2.2)));
  }

  if (y <= Y_CYL_END) {
    return R_BODY;
  }

  if (y < Y_SHOULDER_END) {
    const u = (y - Y_CYL_END) / (Y_SHOULDER_END - Y_CYL_END);
    const blend = 0.5 - 0.5 * Math.cos(Math.PI * Math.pow(u, 0.88));
    return R_BODY + (R_NECK - R_BODY) * blend;
  }

  if (y <= Y_NECK_TOP) {
    // Neck collar ring just below cap
    const collarBump = 0.048 * Math.exp(-Math.pow((y - Y_COLLAR) / 0.022, 2));
    // Slight upper thread lip
    const threadBump = 0.012 * Math.exp(-Math.pow((y - 1.18) / 0.045, 2));
    return R_NECK + collarBump + threadBump;
  }

  return R_NECK;
}

export function getInnerRadiusAtY(y: number): number {
  return Math.max(0.01, getOuterRadiusAtY(y) - BOTTLE_DIMS.WALL);
}

function petaloidModulation(
  y: number,
  r: number,
  theta: number
): { rOut: number; yOut: number } {
  const { Y_BASE, Y_PETAL_END } = BOTTLE_DIMS;
  if (y >= Y_PETAL_END) return { rOut: r, yOut: y };

  const t = Math.max(0, Math.min(1, (y - Y_BASE) / (Y_PETAL_END - Y_BASE)));
  const lobe = 0.5 + 0.5 * Math.cos(5 * theta); // 5 feet
  const env = Math.pow(Math.sin(Math.PI * t), 1.15);

  const yDrop = env * (lobe * 0.048 - (1 - lobe) * 0.038);
  const dimple = Math.pow(1 - t, 2.0) * 0.065;
  const rOut = r * (1 + env * (lobe * 0.032 - (1 - lobe) * 0.072));
  const yOut = y - yDrop + dimple * (1 - 0.45 * lobe);

  return { rOut, yOut };
}

function fixSeamNormals(
  geo: THREE.BufferGeometry,
  radialSegs: number,
  rings: number
): void {
  geo.computeVertexNormals();
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const stride = radialSegs + 1;

  for (let iy = 0; iy < rings; iy++) {
    const i0 = iy * stride;
    const iLast = i0 + radialSegs;
    const nx = norm.getX(i0) + norm.getX(iLast);
    const ny = norm.getY(i0) + norm.getY(iLast);
    const nz = norm.getZ(i0) + norm.getZ(iLast);
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(i0, nx / len, ny / len, nz / len);
    norm.setXYZ(iLast, nx / len, ny / len, nz / len);
  }
  norm.needsUpdate = true;
}

function buildBottleShell(
  isInner: boolean,
  yMax: number,
  radialSegs = 72
): THREE.BufferGeometry {
  const { Y_BASE, Y_PETAL_END, Y_CYL_END, Y_SHOULDER_END } = BOTTLE_DIMS;

  // Dense sampling in petaloid & shoulder curves, lighter in straight cylinder
  const ySamples: number[] = [];
  const addRange = (from: number, to: number, steps: number, includeEnd = false) => {
    for (let i = 0; i < steps; i++) {
      ySamples.push(from + ((to - from) * i) / steps);
    }
    if (includeEnd) ySamples.push(to);
  };

  addRange(Y_BASE, Y_PETAL_END, 24);
  addRange(Y_PETAL_END, Y_CYL_END, 14);
  addRange(Y_CYL_END, Math.min(yMax, Y_SHOULDER_END), 26, yMax <= Y_SHOULDER_END);
  if (yMax > Y_SHOULDER_END) {
    addRange(Y_SHOULDER_END, yMax, 18, true);
  }

  const rings = ySamples.length;
  const stride = radialSegs + 1;
  const positions = new Float32Array(rings * stride * 3);
  const uvs = new Float32Array(rings * stride * 2);
  const indices: number[] = [];

  for (let iy = 0; iy < rings; iy++) {
    const yRaw = ySamples[iy];
    const baseR = isInner ? getInnerRadiusAtY(yRaw) : getOuterRadiusAtY(yRaw);
    const vCoord = (yRaw - Y_BASE) / (yMax - Y_BASE);

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const idx = iy * stride + ix;

      let r = iy === 0 ? 0.0005 : baseR;
      let y = yRaw;

      if (iy > 0 && yRaw < Y_PETAL_END) {
        const mod = petaloidModulation(yRaw, r, theta);
        r = mod.rOut;
        y = mod.yOut;
      } else if (iy === 0) {
        y = Y_BASE + 0.062;
      }

      positions[idx * 3] = r * Math.sin(theta);
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = r * Math.cos(theta);

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = vCoord;
    }
  }

  for (let iy = 0; iy < rings - 1; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      // Outward-facing winding
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  fixSeamNormals(geo, radialSegs, rings);
  return geo;
}

export function createOuterPetGeometry(): THREE.BufferGeometry {
  return buildBottleShell(false, BOTTLE_DIMS.Y_NECK_TOP, 72);
}

export function createInnerLiquidBodyGeometry(): THREE.BufferGeometry {
  // Extend slightly past shoulder so slosh tilt near top still has full mesh coverage
  return buildBottleShell(true, BOTTLE_DIMS.Y_SHOULDER_END + 0.04, 72);
}

/**
 * Polar disc in normalized radial coordinates:
 * position.x = rNorm * sin(theta), position.z = rNorm * cos(theta), position.y = 0
 * Vertex shader scales (x, z) dynamically to match innerRadiusAtY(sloshY)!
 */
export function createLiquidSurfaceGeometry(
  radialRings = 22,
  angularSegs = 64
): THREE.BufferGeometry {
  const stride = angularSegs + 1;
  const positions = new Float32Array((radialRings + 1) * stride * 3);
  const uvs = new Float32Array((radialRings + 1) * stride * 2);
  const indices: number[] = [];

  for (let ir = 0; ir <= radialRings; ir++) {
    const rNorm = ir / radialRings;
    for (let ia = 0; ia <= angularSegs; ia++) {
      const u = ia / angularSegs;
      const theta = u * Math.PI * 2;
      const idx = ir * stride + ia;

      const x = rNorm * Math.sin(theta);
      const z = rNorm * Math.cos(theta);

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = 0;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = 0.5 + 0.5 * x;
      uvs[idx * 2 + 1] = 0.5 + 0.5 * z;
    }
  }

  for (let ir = 0; ir < radialRings; ir++) {
    for (let ia = 0; ia < angularSegs; ia++) {
      const a = ir * stride + ia;
      const b = a + 1;
      const c = (ir + 1) * stride + ia;
      const d = c + 1;
      // Upward-facing winding (+Y)
      indices.push(a, d, b);
      indices.push(a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createLabelGeometry(): THREE.BufferGeometry {
  const { Y_LABEL_BOTTOM, Y_LABEL_TOP, R_BODY } = BOTTLE_DIMS;
  const height = Y_LABEL_TOP - Y_LABEL_BOTTOM;
  const geo = new THREE.CylinderGeometry(R_BODY + 0.003, R_BODY + 0.003, height, 72, 1, true);
  // Shift vertically to label midpoint and rotate PI so u=0.5 faces +Z front
  geo.translate(0, (Y_LABEL_BOTTOM + Y_LABEL_TOP) / 2, 0);
  geo.rotateY(Math.PI);
  return geo;
}

/**
 * Ribbed green CSD PET cap with tamper-evident skirt, 48 vertical ribs,
 * beveled top crown, and closed inner underside for when it pops open.
 */
export function createCapGeometry(): THREE.BufferGeometry {
  const radialSegs = 144;
  const h = BOTTLE_DIMS.CAP_HEIGHT; // 0.38
  const rMain = 0.336;

  // Profile rows: [y, r, isRibbed]
  const profile: Array<[number, number, boolean]> = [
    [0.0, 0.298, false], // inner bottom rim
    [0.0, 0.34, false], // outer tamper skirt bottom
    [0.062, 0.34, false], // tamper skirt top
    [0.074, 0.324, false], // snap groove
    [0.088, rMain, true], // rib section start
    [0.19, rMain, true],
    [0.335, rMain, true], // rib section end
    [0.362, 0.312, false], // top bevel
    [0.38, 0.268, false], // top plateau edge
    [0.38, 0.0005, false] // top center
  ];

  const rings = profile.length;
  const stride = radialSegs + 1;
  const positions = new Float32Array(rings * stride * 3);
  const indices: number[] = [];

  for (let iy = 0; iy < rings; iy++) {
    const [y, baseR, ribbed] = profile[iy];
    for (let ix = 0; ix <= radialSegs; ix++) {
      const theta = (ix / radialSegs) * Math.PI * 2;
      const rib = ribbed ? 0.0085 * Math.pow(0.5 + 0.5 * Math.cos(48 * theta), 2.2) : 0;
      const r = baseR + rib;
      const idx = iy * stride + ix;

      positions[idx * 3] = r * Math.sin(theta);
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = r * Math.cos(theta);
    }
  }

  for (let iy = 0; iy < rings - 1; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  // Inner cap cavity (so tilting cap open shows solid underside)
  const baseIdx = rings * stride;
  const innerProfile: Array<[number, number]> = [
    [0.0, 0.298],
    [h - 0.04, 0.296],
    [h - 0.04, 0.0005]
  ];
  const innerPositions = new Float32Array(innerProfile.length * stride * 3);
  for (let iy = 0; iy < innerProfile.length; iy++) {
    const [y, r] = innerProfile[iy];
    for (let ix = 0; ix <= radialSegs; ix++) {
      const theta = (ix / radialSegs) * Math.PI * 2;
      const idx = iy * stride + ix;
      innerPositions[idx * 3] = r * Math.sin(theta);
      innerPositions[idx * 3 + 1] = y;
      innerPositions[idx * 3 + 2] = r * Math.cos(theta);
    }
  }

  for (let iy = 0; iy < innerProfile.length - 1; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = baseIdx + iy * stride + ix;
      const b = a + 1;
      const c = baseIdx + (iy + 1) * stride + ix;
      const d = c + 1;
      // Inward-facing winding
      indices.push(a, d, b);
      indices.push(a, c, d);
    }
  }

  const allPos = new Float32Array(positions.length + innerPositions.length);
  allPos.set(positions, 0);
  allPos.set(innerPositions, positions.length);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(allPos, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
