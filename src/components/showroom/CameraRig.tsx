'use client';

import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import type { CameraPresetId } from '@/types/configurator';
import type { CameraFocusTarget } from '@/store/useConfiguratorStore';
import { CAMERA_PRESETS } from './camera-presets';

interface CameraRigProps {
  preset: CameraPresetId;
  trigger: number;
  customFocus?: CameraFocusTarget | null;
  autoRotate?: boolean;
  onUserInteract?: () => void;
}

export function CameraRig({
  preset,
  trigger,
  customFocus = null,
  autoRotate = false,
  onUserInteract,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const hasMountedRef = useRef(false);
  const activeTweensRef = useRef<gsap.core.Tween[]>([]);

  // Auto-pause turntable immediately when the user starts dragging/zooming
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !onUserInteract) return;

    const handleStart = () => {
      onUserInteract();
    };
    controls.addEventListener('start', handleStart);
    return () => {
      controls.removeEventListener('start', handleStart);
    };
  }, [onUserInteract]);

  useEffect(() => {
    const targetConfig = customFocus ?? CAMERA_PRESETS[preset];
    const controls = controlsRef.current;

    activeTweensRef.current.forEach((tween) => tween.kill());
    activeTweensRef.current = [];

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      camera.position.set(...targetConfig.position);
      if (controls) {
        controls.target.set(...targetConfig.target);
        controls.update();
      }
      if ('fov' in camera && targetConfig.fov) {
        camera.fov = targetConfig.fov;
        camera.updateProjectionMatrix();
      }
      return;
    }

    if (controls) {
      controls.enabled = false;
    }

    const positionTween = gsap.to(camera.position, {
      x: targetConfig.position[0],
      y: targetConfig.position[1],
      z: targetConfig.position[2],
      duration: 1.05,
      ease: 'power3.inOut',
      onUpdate: () => {
        controls?.update();
      },
      onComplete: () => {
        if (controls) {
          controls.enabled = true;
          controls.update();
        }
      },
    });

    activeTweensRef.current.push(positionTween);

    if (controls) {
      const targetTween = gsap.to(controls.target, {
        x: targetConfig.target[0],
        y: targetConfig.target[1],
        z: targetConfig.target[2],
        duration: 1.05,
        ease: 'power3.inOut',
        onUpdate: () => {
          controls.update();
        },
      });
      activeTweensRef.current.push(targetTween);
    }

    if ('fov' in camera && targetConfig.fov) {
      const fovTween = gsap.to(camera, {
        fov: targetConfig.fov,
        duration: 0.9,
        ease: 'power2.inOut',
        onUpdate: () => {
          camera.updateProjectionMatrix();
        },
      });
      activeTweensRef.current.push(fovTween);
    }

    return () => {
      activeTweensRef.current.forEach((tween) => tween.kill());
      activeTweensRef.current = [];
      if (controls) {
        controls.enabled = true;
      }
    };
  }, [preset, trigger, customFocus, camera]);

  // Detect inside-cabin mode both for the main 'interior' preset and interior sub-views
  const isInterior =
    preset === 'interior' ||
    Boolean(
      customFocus &&
        Math.abs(customFocus.position[0]) < 0.85 &&
        Math.abs(customFocus.position[2]) < 1.1 &&
        customFocus.position[1] > 0.65 &&
        customFocus.position[1] < 1.35
    );

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={isInterior ? 0.08 : 0.06}
      enablePan={false}
      rotateSpeed={isInterior ? -0.48 : 0.85}
      autoRotate={autoRotate && !isInterior}
      autoRotateSpeed={1.35}
      minDistance={isInterior ? 0.05 : 2.1}
      maxDistance={isInterior ? 0.95 : 11.5}
      minPolarAngle={isInterior ? 0.28 : 0.18}
      maxPolarAngle={isInterior ? Math.PI - 0.35 : Math.PI / 2 - 0.035}
    />
  );
}
