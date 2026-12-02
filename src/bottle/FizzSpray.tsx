import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BOTTLE_DIMS } from './bottleGeometry';

interface FizzSprayProps {
  burstKey: number;
}

const DROPLET_COUNT = 190;
const MIST_COUNT = 54;

interface Particle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  active: boolean;
}

export function FizzSpray({ burstKey }: FizzSprayProps) {
  const dropletsRef = useRef<THREE.InstancedMesh>(null);
  const mistRef = useRef<THREE.InstancedMesh>(null);

  const droplets = useMemo<Particle[]>(() => {
    return Array.from({ length: DROPLET_COUNT }, () => ({
      pos: new THREE.Vector3(0, -10, 0),
      vel: new THREE.Vector3(),
      life: 0,
      maxLife: 1,
      size: 0.015,
      active: false
    }));
  }, []);

  const mistPuffs = useMemo<Particle[]>(() => {
    return Array.from({ length: MIST_COUNT }, () => ({
      pos: new THREE.Vector3(0, -10, 0),
      vel: new THREE.Vector3(),
      life: 0,
      maxLife: 1,
      size: 0.08,
      active: false
    }));
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const mistMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useEffect(() => {
    if (burstKey === 0) return;
    const originY = BOTTLE_DIMS.Y_NECK_TOP - 0.02;

    droplets.forEach((p, idx) => {
      const angle = Math.random() * Math.PI * 2;
      const spread = 0.04 + Math.random() * 0.24;
      const speed = 2.1 + Math.random() * 3.1;
      // Stagger first 30ms slightly for rich continuous fizz plume
      const delay = idx < 110 ? 0 : Math.random() * 0.22;

      p.pos.set(
        Math.cos(angle) * spread * 0.3,
        originY - delay * 0.1,
        Math.sin(angle) * spread * 0.3
      );
      p.vel.set(
        Math.cos(angle) * spread * speed * 1.4,
        speed * (0.82 + Math.random() * 0.45),
        Math.sin(angle) * spread * speed * 1.4
      );
      p.life = -delay;
      p.maxLife = 0.95 + Math.random() * 0.85;
      p.size = 0.012 + Math.random() * 0.022;
      p.active = true;
    });

    mistPuffs.forEach((m, idx) => {
      const angle = Math.random() * Math.PI * 2;
      const spread = 0.05 + Math.random() * 0.28;
      const speed = 1.2 + Math.random() * 1.5;
      const delay = idx < 28 ? 0 : Math.random() * 0.28;

      m.pos.set(Math.cos(angle) * 0.06, originY, Math.sin(angle) * 0.06);
      m.vel.set(
        Math.cos(angle) * spread * 1.5,
        speed,
        Math.sin(angle) * spread * 1.5
      );
      m.life = -delay;
      m.maxLife = 0.85 + Math.random() * 0.65;
      m.size = 0.08 + Math.random() * 0.1;
      m.active = true;
    });
  }, [burstKey, droplets, mistPuffs]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.04);

    // Update sparkling droplets / foam bubbles
    const dMesh = dropletsRef.current;
    if (dMesh) {
      let anyVisible = false;
      for (let i = 0; i < DROPLET_COUNT; i++) {
        const p = droplets[i];
        if (!p.active) {
          dummy.position.set(0, -20, 0);
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          dMesh.setMatrixAt(i, dummy.matrix);
          continue;
        }

        p.life += dt;
        if (p.life < 0) {
          dummy.position.set(0, -20, 0);
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          dMesh.setMatrixAt(i, dummy.matrix);
          continue;
        }

        if (p.life >= p.maxLife) {
          p.active = false;
          dummy.position.set(0, -20, 0);
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          dMesh.setMatrixAt(i, dummy.matrix);
          continue;
        }

        anyVisible = true;
        // Gravity + air drag
        p.vel.y -= 4.2 * dt;
        p.vel.multiplyScalar(Math.pow(0.45, dt));
        p.pos.addScaledVector(p.vel, dt);

        const progress = p.life / p.maxLife;
        const scaleEnv = Math.sin(Math.min(1, progress * 3.5) * Math.PI * 0.5) * (1 - progress);
        dummy.position.copy(p.pos);
        dummy.scale.setScalar(Math.max(0.0001, p.size * scaleEnv * 1.25));
        dummy.updateMatrix();
        dMesh.setMatrixAt(i, dummy.matrix);
      }
      if (anyVisible || burstKey > 0) {
        dMesh.instanceMatrix.needsUpdate = true;
      }
    }

    // Update CO2 vapor mist clouds
    const mMesh = mistRef.current;
    if (mMesh) {
      let maxRemaining = 0;
      for (let i = 0; i < MIST_COUNT; i++) {
        const m = mistPuffs[i];
        if (!m.active) {
          dummy.position.set(0, -20, 0);
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          mMesh.setMatrixAt(i, dummy.matrix);
          continue;
        }

        m.life += dt;
        if (m.life < 0) {
          dummy.position.set(0, -20, 0);
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          mMesh.setMatrixAt(i, dummy.matrix);
          continue;
        }

        if (m.life >= m.maxLife) {
          m.active = false;
          dummy.position.set(0, -20, 0);
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          mMesh.setMatrixAt(i, dummy.matrix);
          continue;
        }

        const progress = m.life / m.maxLife;
        maxRemaining = Math.max(maxRemaining, 1 - progress);
        m.vel.multiplyScalar(Math.pow(0.18, dt));
        m.vel.y += 0.35 * dt;
        m.pos.addScaledVector(m.vel, dt);

        const expand = m.size * (0.7 + progress * 2.6) * (1 - progress * 0.35);
        dummy.position.copy(m.pos);
        dummy.scale.setScalar(Math.max(0.0001, expand));
        dummy.updateMatrix();
        mMesh.setMatrixAt(i, dummy.matrix);
      }
      if (mistMatRef.current) {
        mistMatRef.current.opacity = Math.min(0.24, maxRemaining * 0.28);
      }
      mMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh
        ref={dropletsRef}
        args={[undefined, undefined, DROPLET_COUNT]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 8, 8]} />
        <meshPhysicalMaterial
          color="#f4ffea"
          emissive="#d5f7b0"
          emissiveIntensity={0.4}
          roughness={0.08}
          metalness={0.05}
        />
      </instancedMesh>

      <instancedMesh
        ref={mistRef}
        args={[undefined, undefined, MIST_COUNT]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial
          ref={mistMatRef}
          color="#f7fff2"
          transparent
          opacity={0.22}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}
