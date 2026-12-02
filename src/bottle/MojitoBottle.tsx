import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BOTTLE_DIMS,
  createCapGeometry,
  createInnerLiquidBodyGeometry,
  createLabelGeometry,
  createLiquidSurfaceGeometry,
  createOuterPetGeometry
} from './bottleGeometry';
import { createLabelTexture } from './labelTexture';
import { createCondensationBumpTexture } from './condensationTexture';
import { createLiquidBodyMaterial, createLiquidSurfaceMaterial } from './liquidShader';
import { InternalParticles, SloshStateRef } from './InternalParticles';
import { FizzSpray } from './FizzSpray';

export type ExperiencePhase = 'explore' | 'shaking' | 'burst' | 'revealed';

interface MojitoBottleProps {
  phase: ExperiencePhase;
  burstKey: number;
  orbitImpulseRef: React.MutableRefObject<{ x: number; z: number }>;
}

export function MojitoBottle({ phase, burstKey, orbitImpulseRef }: MojitoBottleProps) {
  const bottleGroupRef = useRef<THREE.Group>(null);
  const capGroupRef = useRef<THREE.Group>(null);

  const outerPetGeo = useMemo(() => createOuterPetGeometry(), []);
  const innerLiquidGeo = useMemo(() => createInnerLiquidBodyGeometry(), []);
  const surfaceGeo = useMemo(() => createLiquidSurfaceGeometry(), []);
  const labelGeo = useMemo(() => createLabelGeometry(), []);
  const capGeo = useMemo(() => createCapGeometry(), []);

  const labelTexture = useMemo(() => createLabelTexture(), []);
  const condensationTexture = useMemo(() => createCondensationBumpTexture(), []);

  const liquidBackMat = useMemo(() => createLiquidBodyMaterial(THREE.BackSide), []);
  const liquidFrontMat = useMemo(() => createLiquidBodyMaterial(THREE.FrontSide), []);
  const liquidSurfaceMat = useMemo(() => createLiquidSurfaceMaterial(), []);

  // Dispose procedural GPU resources on unmount
  useEffect(() => {
    return () => {
      outerPetGeo.dispose();
      innerLiquidGeo.dispose();
      surfaceGeo.dispose();
      labelGeo.dispose();
      capGeo.dispose();
      labelTexture.dispose();
      condensationTexture.dispose();
      liquidBackMat.dispose();
      liquidFrontMat.dispose();
      liquidSurfaceMat.dispose();
    };
  }, [
    outerPetGeo,
    innerLiquidGeo,
    surfaceGeo,
    labelGeo,
    capGeo,
    labelTexture,
    condensationTexture,
    liquidBackMat,
    liquidFrontMat,
    liquidSurfaceMat
  ]);

  // Physics state refs (updated at 60fps with zero React re-renders)
  const sloshPhysics = useRef({
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    foam: 0
  });
  const sloshUniformRef = useRef<SloshStateRef>({
    sloshX: 0,
    sloshZ: 0,
    waveAmp: 0.006,
    foam: 0
  });
  const shakeBoostRef = useRef(0);
  const phaseTimerRef = useRef(0);
  const prevPhaseRef = useRef<ExperiencePhase>(phase);

  // Spring state for cap pop animation
  const capSpring = useRef({
    y: BOTTLE_DIMS.Y_CAP_BASE,
    vy: 0,
    x: 0,
    vx: 0,
    rotZ: 0,
    vRotZ: 0,
    rotX: 0,
    vRotX: 0
  });

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.04);
    const t = clock.elapsedTime;

    if (prevPhaseRef.current !== phase) {
      prevPhaseRef.current = phase;
      phaseTimerRef.current = 0;
    } else {
      phaseTimerRef.current += dt;
    }

    const pt = phaseTimerRef.current;
    const bGroup = bottleGroupRef.current;
    const cGroup = capGroupRef.current;

    // 1. Bottle Shake Motion
    let shakeImpX = 0;
    let shakeImpZ = 0;

    if (bGroup) {
      if (phase === 'shaking') {
        const ramp = Math.min(1, pt / 0.16) * Math.min(1, (1.2 - pt) / 0.16 + 0.35);
        const env = Math.max(0.2, ramp);
        bGroup.position.x = Math.sin(pt * 34) * 0.07 * env;
        bGroup.position.y = Math.sin(pt * 42) * 0.14 * env;
        bGroup.rotation.z = Math.sin(pt * 28) * 0.17 * env;
        bGroup.rotation.x = Math.cos(pt * 24) * 0.12 * env;

        shakeImpX = Math.cos(pt * 28) * 18.0 * env;
        shakeImpZ = Math.sin(pt * 24) * 16.0 * env;
        shakeBoostRef.current = THREE.MathUtils.lerp(shakeBoostRef.current, 1.0, dt * 8);
        sloshPhysics.current.foam = THREE.MathUtils.lerp(sloshPhysics.current.foam, 1.0, dt * 3.5);
      } else {
        // Gentle floating idle breath or smooth return to rest
        const idleY = phase === 'explore' ? Math.sin(t * 1.4) * 0.015 : 0;
        bGroup.position.x = THREE.MathUtils.lerp(bGroup.position.x, 0, dt * 10);
        bGroup.position.y = THREE.MathUtils.lerp(bGroup.position.y, idleY, dt * 10);
        bGroup.rotation.z = THREE.MathUtils.lerp(bGroup.rotation.z, 0, dt * 10);
        bGroup.rotation.x = THREE.MathUtils.lerp(bGroup.rotation.x, 0, dt * 10);

        if (phase === 'burst') {
          shakeBoostRef.current = THREE.MathUtils.lerp(shakeBoostRef.current, 0.85, dt * 4);
          sloshPhysics.current.foam = THREE.MathUtils.lerp(sloshPhysics.current.foam, 0.92, dt * 3);
        } else {
          shakeBoostRef.current = THREE.MathUtils.lerp(shakeBoostRef.current, 0.0, dt * 0.9);
          sloshPhysics.current.foam = THREE.MathUtils.lerp(sloshPhysics.current.foam, 0.04, dt * 0.45);
        }
      }
    }

    // 2. Cap Pop-Off Spring Physics
    const isPopped = phase === 'burst' || phase === 'revealed';
    const targetCapY = isPopped ? BOTTLE_DIMS.Y_CAP_BASE + 0.44 : BOTTLE_DIMS.Y_CAP_BASE;
    const targetCapX = isPopped ? 0.19 : 0;
    const targetRotZ = isPopped ? -0.52 : 0;
    const targetRotX = isPopped ? 0.2 : 0;

    const cs = capSpring.current;
    const capStiff = isPopped ? 130 : 160;
    const capDamp = isPopped ? 11.5 : 16;

    cs.vy += ((targetCapY - cs.y) * capStiff - cs.vy * capDamp) * dt;
    cs.y += cs.vy * dt;

    cs.vx += ((targetCapX - cs.x) * capStiff - cs.vx * capDamp) * dt;
    cs.x += cs.vx * dt;

    cs.vRotZ += ((targetRotZ - cs.rotZ) * capStiff - cs.vRotZ * capDamp) * dt;
    cs.rotZ += cs.vRotZ * dt;

    cs.vRotX += ((targetRotX - cs.rotX) * capStiff - cs.vRotX * capDamp) * dt;
    cs.rotX += cs.vRotX * dt;

    if (cGroup) {
      const hover = isPopped ? Math.sin(t * 2.4) * 0.018 : 0;
      cGroup.position.set(cs.x, cs.y + hover, 0);
      cGroup.rotation.set(cs.rotX, 0, cs.rotZ);
    }

    // 3. Liquid Slosh Spring-Damper Physics (orbit impulse + shake impulse)
    const phys = sloshPhysics.current;
    const imp = orbitImpulseRef.current;
    const totalImpX = imp.x + shakeImpX;
    const totalImpZ = imp.z + shakeImpZ;
    // Decay consumed orbit impulse
    imp.x *= Math.pow(0.05, dt);
    imp.z *= Math.pow(0.05, dt);

    const sloshStiff = 32.0;
    const sloshDamp = 3.1;
    phys.vx += (-sloshStiff * phys.x - sloshDamp * phys.vx + totalImpX) * dt;
    phys.vz += (-sloshStiff * phys.z - sloshDamp * phys.vz + totalImpZ) * dt;
    phys.x = THREE.MathUtils.clamp(phys.x + phys.vx * dt, -0.34, 0.34);
    phys.z = THREE.MathUtils.clamp(phys.z + phys.vz * dt, -0.34, 0.34);

    const speed = Math.hypot(phys.vx, phys.vz);
    const waveAmp = THREE.MathUtils.clamp(
      0.005 + speed * 0.024 + shakeBoostRef.current * 0.036,
      0.005,
      0.058
    );

    sloshUniformRef.current.sloshX = phys.x;
    sloshUniformRef.current.sloshZ = phys.z;
    sloshUniformRef.current.waveAmp = waveAmp;
    sloshUniformRef.current.foam = phys.foam;

    // Push uniforms to all liquid shaders
    [liquidBackMat, liquidFrontMat, liquidSurfaceMat].forEach((mat) => {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uSlosh.value.set(phys.x, phys.z);
      mat.uniforms.uWaveAmp.value = waveAmp;
      mat.uniforms.uFoam.value = phys.foam;
    });
  });

  return (
    <group ref={bottleGroupRef}>
      {/* 1. Internal Liquid Back Wall (for translucent depth) */}
      <mesh geometry={innerLiquidGeo} material={liquidBackMat} renderOrder={1} />

      {/* 2. Rising CO2 Micro-Bubbles & Floating Mint Particles inside liquid */}
      <group renderOrder={2}>
        <InternalParticles sloshRef={sloshUniformRef} shakeBoostRef={shakeBoostRef} />
      </group>

      {/* 3. Internal Liquid Front Wall & Wavy Meniscus Cap */}
      <mesh geometry={innerLiquidGeo} material={liquidFrontMat} renderOrder={3} />
      <mesh geometry={surfaceGeo} material={liquidSurfaceMat} renderOrder={4} />

      {/* 4. Clear CSD-Grade PET Bottle Shell with Specular Highlights & Condensation */}
      <mesh geometry={outerPetGeo} renderOrder={5}>
        <meshPhysicalMaterial
          color="#f4fff2"
          transparent
          opacity={0.22}
          depthWrite={false}
          ior={1.49}
          reflectivity={1.0}
          roughness={0.055}
          metalness={0.04}
          clearcoat={1.0}
          clearcoatRoughness={0.04}
          envMapIntensity={2.35}
          bumpMap={condensationTexture}
          bumpScale={0.0042}
        />
      </mesh>

      {/* 5. Full 360-Degree Wrap-Around Label + Opaque Cream Inner Backing */}
      <mesh geometry={labelGeo} renderOrder={6}>
        <meshStandardMaterial
          map={labelTexture}
          roughness={0.34}
          metalness={0.02}
          envMapIntensity={0.65}
        />
      </mesh>
      <mesh geometry={labelGeo} renderOrder={6}>
        <meshStandardMaterial
          color="#eef5e2"
          roughness={0.6}
          side={THREE.BackSide}
        />
      </mesh>

      {/* 5. Ribbed Green Plastic Cap */}
      <group ref={capGroupRef} position={[0, BOTTLE_DIMS.Y_CAP_BASE, 0]}>
        <mesh geometry={capGeo}>
          <meshStandardMaterial
            color="#26732e"
            roughness={0.32}
            metalness={0.05}
            envMapIntensity={0.95}
          />
        </mesh>
      </group>

      {/* 6. Fizz & CO2 Mist Spray Burst from Bottle Neck */}
      <FizzSpray burstKey={burstKey} />
    </group>
  );
}
