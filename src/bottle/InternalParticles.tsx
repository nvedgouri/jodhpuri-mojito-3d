import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BOTTLE_DIMS, getInnerRadiusAtY } from './bottleGeometry';

export interface SloshStateRef {
  sloshX: number;
  sloshZ: number;
  waveAmp: number;
  foam: number;
}

interface InternalParticlesProps {
  sloshRef: React.MutableRefObject<SloshStateRef>;
  shakeBoostRef: React.MutableRefObject<number>;
}

const BUBBLE_COUNT = 240;
const MINT_COUNT = 52;

export function InternalParticles({ sloshRef, shakeBoostRef }: InternalParticlesProps) {
  const bubbleMeshRef = useRef<THREE.InstancedMesh>(null);
  const mintMeshRef = useRef<THREE.InstancedMesh>(null);

  const bubbleData = useMemo(() => {
    const items = [];
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const y =
        BOTTLE_DIMS.Y_BASE +
        0.12 +
        Math.random() * (BOTTLE_DIMS.Y_LIQUID_REST - BOTTLE_DIMS.Y_BASE - 0.16);
      const angle = Math.random() * Math.PI * 2;
      // Bias slightly toward outer wall & upper shoulder where bubbles catch light
      const radialFrac = 0.2 + Math.pow(Math.random(), 0.6) * 0.72;
      const speed = 0.18 + Math.random() * 0.34;
      const size = 0.0045 + Math.pow(Math.random(), 1.8) * 0.011;
      const phase = Math.random() * Math.PI * 2;
      items.push({ y, angle, radialFrac, speed, size, phase });
    }
    return items;
  }, []);

  const mintData = useMemo(() => {
    const items = [];
    for (let i = 0; i < MINT_COUNT; i++) {
      // Cluster slightly more in upper half & shoulder like the reference bottle
      const t = Math.pow(Math.random(), 0.65);
      const y =
        BOTTLE_DIMS.Y_BASE +
        0.22 +
        t * (BOTTLE_DIMS.Y_LIQUID_REST - BOTTLE_DIMS.Y_BASE - 0.28);
      const angle = Math.random() * Math.PI * 2;
      const radialFrac = 0.25 + Math.random() * 0.66;
      const scale = 0.014 + Math.random() * 0.022;
      const rot = new THREE.Euler(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      const phase = Math.random() * Math.PI * 2;
      items.push({ baseY: y, y, angle, radialFrac, scale, rot, phase });
    }
    return items;
  }, []);

  const mintGeo = useMemo(() => {
    // Tiny jagged crushed mint leaf fleck
    const shape = new THREE.Shape();
    shape.moveTo(0, -1);
    shape.lineTo(0.55, -0.35);
    shape.lineTo(0.4, 0.25);
    shape.lineTo(0.65, 0.55);
    shape.lineTo(0, 1.0);
    shape.lineTo(-0.55, 0.45);
    shape.lineTo(-0.35, -0.15);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    geo.scale(0.65, 1.0, 1.0);
    return geo;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const { sloshX, sloshZ, foam } = sloshRef.current;
    const boost = shakeBoostRef.current;

    // 1. Update rising CO2 micro-bubbles
    const bMesh = bubbleMeshRef.current;
    if (bMesh) {
      const speedMult = 1 + boost * 3.8 + foam * 1.6;
      for (let i = 0; i < BUBBLE_COUNT; i++) {
        const b = bubbleData[i];
        b.y += b.speed * speedMult * dt;
        b.angle += (sloshX * 0.6 - sloshZ * 0.6) * dt + Math.sin(t * 2.1 + b.phase) * 0.12 * dt;

        const rMax = getInnerRadiusAtY(b.y) * 0.91;
        const r = b.radialFrac * rMax;
        const x = Math.cos(b.angle) * r;
        const z = Math.sin(b.angle) * r;
        const maxY = BOTTLE_DIMS.Y_LIQUID_REST + sloshX * x + sloshZ * z - 0.015;

        if (b.y > maxY) {
          b.y = BOTTLE_DIMS.Y_BASE + 0.1 + Math.random() * 0.25;
          b.angle = Math.random() * Math.PI * 2;
        }

        const wobbleX = Math.sin(t * 4.5 + b.phase) * 0.008;
        const wobbleZ = Math.cos(t * 4.2 + b.phase) * 0.008;
        dummy.position.set(x + wobbleX, b.y, z + wobbleZ);
        const s = b.size * (1 + foam * 0.45);
        dummy.scale.set(s, s * 1.15, s);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        bMesh.setMatrixAt(i, dummy.matrix);
      }
      bMesh.instanceMatrix.needsUpdate = true;
    }

    // 2. Update floating crushed mint particles
    const mMesh = mintMeshRef.current;
    if (mMesh) {
      for (let i = 0; i < MINT_COUNT; i++) {
        const m = mintData[i];
        m.angle += (0.08 + Math.abs(sloshX) * 1.4 + boost * 2.4) * dt;
        const bob = Math.sin(t * 1.3 + m.phase) * 0.024;
        const swirlY = boost * Math.sin(t * 9.0 + m.phase) * 0.08;
        let y = m.baseY + bob + swirlY;

        const rMax = getInnerRadiusAtY(y) * 0.88;
        const r = m.radialFrac * rMax;
        const x = Math.cos(m.angle) * r;
        const z = Math.sin(m.angle) * r;

        const maxY = BOTTLE_DIMS.Y_LIQUID_REST + sloshX * x + sloshZ * z - 0.03;
        if (y > maxY) y = maxY;
        if (y < BOTTLE_DIMS.Y_BASE + 0.14) y = BOTTLE_DIMS.Y_BASE + 0.14;

        dummy.position.set(x, y, z);
        dummy.rotation.set(
          m.rot.x + t * 0.25 + sloshZ * 1.2,
          m.rot.y + t * 0.35,
          m.rot.z + sloshX * 1.2
        );
        dummy.scale.setScalar(m.scale);
        dummy.updateMatrix();
        mMesh.setMatrixAt(i, dummy.matrix);
      }
      mMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Rising CO2 micro-bubbles */}
      <instancedMesh ref={bubbleMeshRef} args={[undefined, undefined, BUBBLE_COUNT]} renderOrder={2}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshStandardMaterial
          color="#f6ffec"
          emissive="#d9f5b8"
          emissiveIntensity={0.45}
          roughness={0.12}
          metalness={0.05}
        />
      </instancedMesh>

      {/* Tiny floating crushed mint particles */}
      <instancedMesh ref={mintMeshRef} args={[mintGeo, undefined, MINT_COUNT]} renderOrder={2}>
        <meshStandardMaterial
          color="#2c631c"
          roughness={0.75}
          side={THREE.DoubleSide}
        />
      </instancedMesh>
    </group>
  );
}
