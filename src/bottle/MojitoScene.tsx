import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ExperiencePhase, MojitoBottle } from './MojitoBottle';

interface MojitoSceneProps {
  phase: ExperiencePhase;
  burstKey: number;
  resetSignal: number;
  onRotationProgress: (progress: number, unlocked: boolean) => void;
}

const SECTOR_COUNT = 24;
const UNLOCK_SECTORS = 21; // ~315+ deg coverage of all sides

function SceneContent({
  phase,
  burstKey,
  resetSignal,
  onRotationProgress
}: MojitoSceneProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const orbitImpulseRef = useRef({ x: 0, z: 0 });
  const visitedSectorsRef = useRef<Set<number>>(new Set([0, 1, SECTOR_COUNT - 1]));
  const cumulativeYawRef = useRef(0);
  const unlockedRef = useRef(false);
  const lastAnglesRef = useRef<{ theta: number; phi: number } | null>(null);
  const lastReportedProgressRef = useRef(0);

  const { camera } = useThree();

  // Handle responsive camera distance on narrow mobile viewports vs desktop
  useEffect(() => {
    const updateCameraForViewport = () => {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const targetDist = aspect < 0.72 ? 5.1 : aspect < 1.0 ? 4.6 : 4.2;
      const dir = camera.position.clone().normalize();
      if (dir.lengthSq() < 0.01) dir.set(0, 0.14, 1).normalize();
      camera.position.copy(dir.multiplyScalar(targetDist));
      controlsRef.current?.update();
    };
    updateCameraForViewport();
  }, [camera]);

  // Reset camera & rotation tracker cleanly on Replay/Reset
  useEffect(() => {
    if (resetSignal === 0) return;
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const targetDist = aspect < 0.72 ? 5.1 : aspect < 1.0 ? 4.6 : 4.2;
    camera.position.set(0, 0.45, targetDist);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0.02, 0);
      controlsRef.current.update();
    }
    lastAnglesRef.current = null;
  }, [resetSignal, camera]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const dt = Math.max(0.001, Math.min(delta, 0.05));
    const theta = controls.getAzimuthalAngle(); // [-PI, PI]
    const phi = controls.getPolarAngle(); // [0, PI]

    if (lastAnglesRef.current === null) {
      lastAnglesRef.current = { theta, phi };
      return;
    }

    // Wrapped angular delta
    let dTheta = theta - lastAnglesRef.current.theta;
    if (dTheta > Math.PI) dTheta -= Math.PI * 2;
    if (dTheta < -Math.PI) dTheta += Math.PI * 2;

    const dPhi = phi - lastAnglesRef.current.phi;
    lastAnglesRef.current.theta = theta;
    lastAnglesRef.current.phi = phi;

    // Convert orbit angular velocity into realistic liquid slosh impulse
    const omegaTheta = dTheta / dt;
    const omegaPhi = dPhi / dt;

    if (Math.abs(omegaTheta) > 0.02 || Math.abs(omegaPhi) > 0.02) {
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      // Tangential + polar tilt impulse mapped to bottle local XZ
      const tangential = THREE.MathUtils.clamp(omegaTheta * 2.1, -14, 14);
      const polarTilt = THREE.MathUtils.clamp(omegaPhi * 2.8, -14, 14);

      orbitImpulseRef.current.x = THREE.MathUtils.clamp(
        orbitImpulseRef.current.x + (cosT * tangential - sinT * polarTilt) * dt * 22,
        -12,
        12
      );
      orbitImpulseRef.current.z = THREE.MathUtils.clamp(
        orbitImpulseRef.current.z + (-sinT * tangential - cosT * polarTilt) * dt * 22,
        -12,
        12
      );
    }

    // Track 360-degree exploration coverage
    if (!unlockedRef.current) {
      cumulativeYawRef.current += Math.abs(dTheta);
      const normTheta = (theta + Math.PI * 2) % (Math.PI * 2);
      const sector = Math.floor((normTheta / (Math.PI * 2)) * SECTOR_COUNT) % SECTOR_COUNT;
      visitedSectorsRef.current.add(sector);

      const sectorProg = visitedSectorsRef.current.size / UNLOCK_SECTORS;
      const yawProg = cumulativeYawRef.current / (Math.PI * 2);
      const progress = Math.min(1, Math.max(sectorProg, yawProg * 0.92));

      if (visitedSectorsRef.current.size >= UNLOCK_SECTORS || cumulativeYawRef.current >= Math.PI * 2) {
        unlockedRef.current = true;
        onRotationProgress(1, true);
      } else if (Math.abs(progress - lastReportedProgressRef.current) > 0.02) {
        lastReportedProgressRef.current = progress;
        onRotationProgress(progress, false);
      }
    }
  });

  return (
    <>
      {/* Soft, bright studio lighting */}
      <ambientLight intensity={0.75} color="#ffffff" />
      <directionalLight position={[4.5, 6.5, 5.0]} intensity={1.35} color="#fffef7" />
      <directionalLight position={[-4.5, 3.0, -3.5]} intensity={0.85} color="#eefce8" />
      <pointLight position={[0, 1.2, -3.5]} intensity={2.6} color="#f5ffe6" distance={9} />

      {/* Studio softbox reflections for realistic PET specular highlights */}
      <Environment resolution={128}>
        <group rotation={[0, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#ffffff"
            position={[3.2, 2.0, 2.5]}
            scale={[2.2, 5.5, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.0}
            color="#f3ffeb"
            position={[-3.6, 1.5, 1.5]}
            scale={[1.8, 5.2, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.8}
            color="#ffffff"
            position={[0, 4.5, -1.5]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[6, 3, 1]}
          />
          <Lightformer
            form="ring"
            intensity={1.4}
            color="#ebffd9"
            position={[0, 0.2, -4]}
            scale={[4, 4, 1]}
            target={[0, 0, 0]}
          />
        </group>
      </Environment>

      {/* Center 160ml Jodhpuri Mojito PET Bottle */}
      <MojitoBottle
        phase={phase}
        burstKey={burstKey}
        orbitImpulseRef={orbitImpulseRef}
      />

      {/* Soft grounded studio contact shadow */}
      <ContactShadows
        position={[0, -1.43, 0]}
        opacity={0.28}
        scale={3.8}
        blur={2.5}
        far={2.4}
        resolution={256}
        frames={1}
        color="#1d3320"
      />

      {/* Smooth 360-degree orbit + pinch/scroll zoom */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.075}
        rotateSpeed={0.9}
        zoomSpeed={0.85}
        minDistance={2.7}
        maxDistance={6.8}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI - 0.2}
        target={[0, 0.02, 0]}
      />
    </>
  );
}

export function MojitoScene(props: MojitoSceneProps) {
  return (
    <Canvas
      className="canvas-layer"
      dpr={[1, 2]}
      camera={{ position: [0, 0.45, 4.5], fov: 38, near: 0.1, far: 40 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06
      }}
    >
      <SceneContent {...props} />
    </Canvas>
  );
}
