import * as THREE from 'three';
import { BOTTLE_DIMS } from './bottleGeometry';

const SHARED_GLSL = /* glsl */ `
uniform float uTime;
uniform float uFillLevel;
uniform vec2 uSlosh;
uniform float uWaveAmp;
uniform float uFoam;

float waveHeight(vec2 xz, float t, float amp) {
  float w1 = sin(xz.x * 9.5 + t * 6.2) * cos(xz.y * 8.0 - t * 5.1);
  float w2 = sin((xz.x + xz.y) * 14.0 - t * 9.4) * 0.45;
  float radial = sin(length(xz) * 18.0 - t * 11.0) * 0.35;
  return (w1 + w2 + radial) * amp;
}

float sloshSurfaceY(vec2 xz) {
  return uFillLevel
    + uSlosh.x * xz.x
    + uSlosh.y * xz.y
    + waveHeight(xz, uTime, uWaveAmp);
}

// Mirrors getInnerRadiusAtY from bottleGeometry.ts
float innerBottleRadius(float y) {
  float Y_CYL_END = ${BOTTLE_DIMS.Y_CYL_END.toFixed(4)};
  float Y_SHOULDER_END = ${BOTTLE_DIMS.Y_SHOULDER_END.toFixed(4)};
  float R_BODY = ${BOTTLE_DIMS.R_BODY.toFixed(4)};
  float R_NECK = ${BOTTLE_DIMS.R_NECK.toFixed(4)};
  float WALL = ${BOTTLE_DIMS.WALL.toFixed(4)};

  float outerR = R_BODY;
  if (y > Y_CYL_END && y < Y_SHOULDER_END) {
    float u = clamp((y - Y_CYL_END) / (Y_SHOULDER_END - Y_CYL_END), 0.0, 1.0);
    float blend = 0.5 - 0.5 * cos(3.14159265 * pow(u, 0.88));
    outerR = mix(R_BODY, R_NECK, blend);
  } else if (y >= Y_SHOULDER_END) {
    outerR = R_NECK;
  }
  return max(0.05, outerR - WALL);
}
`;

export function createLiquidBodyMaterial(side: THREE.Side = THREE.FrontSide): THREE.ShaderMaterial {
  const isBack = side === THREE.BackSide;
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFillLevel: { value: BOTTLE_DIMS.Y_LIQUID_REST },
      uSlosh: { value: new THREE.Vector2(0, 0) },
      uWaveAmp: { value: 0.008 },
      uFoam: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    side,
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      ${SHARED_GLSL}
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        float surfY = sloshSurfaceY(vLocalPos.xz);
        if (vLocalPos.y > surfY) discard;

        vec3 N = normalize(vWorldNormal);
        if (${isBack ? 'true' : 'false'}) N = -N;
        vec3 V = normalize(vViewDir);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.2);

        vec3 keyLight = normalize(vec3(0.6, 0.85, 0.7));
        float diff = clamp(dot(N, keyLight) * 0.5 + 0.5, 0.0, 1.0);
        float backGlow = pow(clamp(dot(-V, keyLight) * 0.5 + 0.5, 0.0, 1.0), 1.6);
        float spec = pow(max(dot(reflect(-keyLight, N), V), 0.0), 32.0);

        // Pale lime-green carbonated Mojito palette matching reference image
        vec3 deepLime = vec3(0.57, 0.78, 0.34);
        vec3 midLime = vec3(0.77, 0.91, 0.57);
        vec3 brightGlow = vec3(0.91, 0.97, 0.79);

        vec3 col = mix(deepLime, midLime, diff);
        col = mix(col, brightGlow, backGlow * 0.38 + fresnel * 0.28);

        // Subtle vertical depth gradient
        float heightNorm = clamp((vLocalPos.y + 1.36) / 2.0, 0.0, 1.0);
        col *= 0.88 + 0.14 * heightNorm;

        // Rising carbonation foam band near top meniscus
        float distFromTop = surfY - vLocalPos.y;
        float foamThickness = 0.025 + uFoam * 0.14;
        float foamMask = smoothstep(foamThickness, 0.0, distFromTop);
        float fizzGrain = fract(sin(dot(vLocalPos.xy * 65.0 + uTime * 3.0, vec2(12.9898, 78.233))) * 43758.5453);
        float foamSparkle = foamMask * (0.65 + 0.35 * smoothstep(0.35, 0.85, fizzGrain));
        col = mix(col, vec3(0.97, 1.0, 0.94), foamSparkle * (0.48 + 0.52 * uFoam));

        col += vec3(0.95, 1.0, 0.92) * spec * ${isBack ? '0.06' : '0.2'};

        float baseAlpha = ${isBack ? '0.38' : '0.52'};
        float alpha = clamp(baseAlpha + fresnel * 0.24 + foamSparkle * 0.35, 0.3, 0.94);

        gl_FragColor = vec4(col, alpha);
      }
    `
  });
}

export function createLiquidSurfaceMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFillLevel: { value: BOTTLE_DIMS.Y_LIQUID_REST },
      uSlosh: { value: new THREE.Vector2(0, 0) },
      uWaveAmp: { value: 0.008 },
      uFoam: { value: 0.0 }
    },
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      ${SHARED_GLSL}
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      varying float vRadial;

      void main() {
        float rApprox = innerBottleRadius(uFillLevel);
        vec2 approxXZ = position.xz * rApprox;
        float y = sloshSurfaceY(approxXZ);
        float exactR = innerBottleRadius(y);

        vec3 displaced = vec3(position.x * exactR, y, position.z * exactR);

        float eps = 0.015;
        float yDx = sloshSurfaceY(displaced.xz + vec2(eps, 0.0));
        float yDz = sloshSurfaceY(displaced.xz + vec2(0.0, eps));
        vec3 localN = normalize(vec3(-(yDx - y) / eps, 1.0, -(yDz - y) / eps));

        vLocalPos = displaced;
        vRadial = length(position.xz);
        vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * localN);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      ${SHARED_GLSL}
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      varying float vRadial;

      void main() {
        vec3 N = normalize(vWorldNormal);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vViewDir);

        vec3 keyLight = normalize(vec3(0.55, 0.9, 0.65));
        float diff = clamp(dot(N, keyLight) * 0.5 + 0.5, 0.0, 1.0);
        float spec = pow(max(dot(reflect(-keyLight, N), V), 0.0), 48.0);
        float meniscus = smoothstep(0.78, 1.0, vRadial);

        vec3 baseSurf = mix(vec3(0.75, 0.90, 0.55), vec3(0.89, 0.97, 0.75), diff);
        baseSurf = mix(baseSurf, vec3(0.95, 0.99, 0.90), meniscus * 0.44);

        float n1 = fract(sin(dot(vLocalPos.xz * 48.0 + uTime * 2.5, vec2(19.1, 73.7))) * 43758.54);
        float n2 = sin(vLocalPos.x * 26.0 - uTime * 4.0) * cos(vLocalPos.z * 26.0 + uTime * 3.5);
        float foamPattern = clamp(meniscus * 0.6 + (0.5 + 0.5 * n2) * uFoam + n1 * uFoam * 0.5, 0.0, 1.0);
        float foamAlpha = smoothstep(0.32, 0.78, foamPattern) * (0.3 + 0.7 * uFoam);

        vec3 col = mix(baseSurf, vec3(0.98, 1.0, 0.96), foamAlpha);
        col += vec3(1.0) * spec * 0.55;

        float alpha = clamp(0.78 + meniscus * 0.16 + foamAlpha * 0.2, 0.75, 0.98);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });
}
