'use client';

import { useEffect, useMemo } from 'react';
import { ContactShadows, Environment } from '@react-three/drei';
import * as THREE from 'three';
import type { GraphicsQuality, OptionMetadata } from '@/types/configurator';

interface ShowroomEnvironmentProps {
  lightingMeta: OptionMetadata;
  lightingKey: string;
  graphicsQuality: GraphicsQuality;
  shadowKey: string;
  underglowEnabled: boolean;
  underglowColor: string;
  underglowIntensity: number;
}

function createGlowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(128, 256, 20, 128, 256, 210);
  grad.addColorStop(0, 'rgba(255,255,255,0.92)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.42)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function ShowroomEnvironment({
  lightingMeta,
  lightingKey,
  graphicsQuality,
  shadowKey,
  underglowEnabled,
  underglowColor,
  underglowIntensity,
}: ShowroomEnvironmentProps) {
  const isLight = lightingMeta.theme === 'light';
  const isSunset = lightingKey === 'sunset-loft';
  const floorColor = isLight ? '#9ca3aa' : isSunset ? '#20191c' : '#12151c';
  const envPreset = lightingMeta.envPreset ?? 'studio';
  const baseEnvIntensity = isLight ? 0.18 : isSunset ? 0.24 : 0.22;

  const isPerf = graphicsQuality === 'performance';
  const isHigh = graphicsQuality === 'high';
  const shadowMapSize = isPerf ? 512 : isHigh ? 2048 : 1024;
  const envResolution = isPerf ? 128 : 256;

  const glowTexture = useMemo(() => createGlowTexture(), []);
  useEffect(() => {
    return () => {
      glowTexture?.dispose();
    };
  }, [glowTexture]);

  return (
    <>
      {/* Soft, even ambient fill so the car body stays well-defined without harsh reflections */}
      <ambientLight
        intensity={isLight ? 0.58 : isSunset ? 0.42 : 0.46}
        color={isLight ? '#e8eaed' : isSunset ? '#e6c9b3' : '#d2dae6'}
      />

      <hemisphereLight
        args={[
          isLight ? '#dfe3e7' : isSunset ? '#d4a37d' : '#9eb1cc',
          isLight ? '#7a8188' : '#14171d',
          isLight ? 0.48 : 0.34,
        ]}
      />

      <directionalLight
        position={isSunset ? [7, 4.5, -3] : [6, 9, 6]}
        intensity={isLight ? 0.72 : isSunset ? 1.05 : 0.95}
        color={isSunset ? '#ebb286' : isLight ? '#eceae4' : '#e2e8f0'}
        castShadow={!isPerf}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      <directionalLight
        position={[-6, 4.5, -6]}
        intensity={isLight ? 0.34 : isSunset ? 0.48 : 0.52}
        color={isSunset ? '#9e7aa8' : '#85a0c4'}
      />

      {/* Soft low-intensity environment without bright Lightformer softbox reflection strips */}
      <Environment
        key={`env-${lightingKey}-${envResolution}`}
        preset={envPreset}
        resolution={envResolution}
        frames={1}
        environmentIntensity={baseEnvIntensity}
      />

      {/* Clean Matte-Satin Showroom Floor (zero harsh glare streak & faster FPS) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <circleGeometry args={[34, 56]} />
        <meshStandardMaterial
          color={floorColor}
          roughness={isLight ? 0.94 : 0.82}
          metalness={isLight ? 0.02 : 0.12}
        />
      </mesh>

      {/* Subtle Architectural Turntable Rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <ringGeometry args={[3.15, 3.2, 72]} />
        <meshBasicMaterial
          color={isLight ? '#747c84' : isSunset ? '#b8825a' : '#334155'}
          transparent
          opacity={isLight ? 0.32 : 0.45}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <ringGeometry args={[4.45, 4.47, 72]} />
        <meshBasicMaterial
          color={isLight ? '#8a929a' : '#475569'}
          transparent
          opacity={isLight ? 0.24 : 0.22}
        />
      </mesh>

      {/* Zero-Lag Underglow Neon Halo */}
      {underglowEnabled && glowTexture && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
          <planeGeometry args={[2.9, 5.4]} />
          <meshBasicMaterial
            map={glowTexture}
            color={underglowColor}
            transparent
            opacity={Math.min(0.95, 0.38 * underglowIntensity)}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Baked ContactShadows under the tires for crisp grounding */}
      <ContactShadows
        key={shadowKey}
        frames={1}
        position={[0, 0.003, 0]}
        opacity={isLight ? 0.42 : 0.72}
        scale={10}
        blur={2.1}
        far={4.2}
        resolution={isPerf ? 256 : 512}
        color={isLight ? '#1e293b' : '#020408'}
      />
    </>
  );
}
