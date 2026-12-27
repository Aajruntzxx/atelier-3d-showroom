'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { BodyStyle, WheelVariant } from '@/types/configurator';

export interface CarMaterialProps {
  paintColor: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  wheelVariant: WheelVariant;
  rimColor: string;
  caliperColor: string;
  seatColor: string;
  trimColor: string;
  accentColor: string;
  interiorRoughness: number;
  windowTint?: number;
  rideHeight?: number;
  wheelScale?: number;
  lightsOn?: boolean;
  headlightColor?: string;
  headlightIntensity?: number;
  headlightBeam?: boolean;
  bodyStyle?: BodyStyle;
  isLightStudio?: boolean;
}

const WHEEL_RADIUS = 0.365;
const TIRE_WIDTH = 0.27;
const FRONT_Z = 1.36;
const REAR_Z = -1.36;
const TRACK_X = 0.86;

const WHEEL_POSITIONS: Array<{
  key: 'FL' | 'FR' | 'RL' | 'RR';
  position: [number, number, number];
  side: 1 | -1;
}> = [
  { key: 'FL', position: [TRACK_X, WHEEL_RADIUS, FRONT_Z], side: 1 },
  { key: 'FR', position: [-TRACK_X, WHEEL_RADIUS, FRONT_Z], side: -1 },
  { key: 'RL', position: [TRACK_X, WHEEL_RADIUS, REAR_Z], side: 1 },
  { key: 'RR', position: [-TRACK_X, WHEEL_RADIUS, REAR_Z], side: -1 },
];

function createBodyProfileGeometry(bodyStyle: BodyStyle): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const roofPeak = bodyStyle === 'hyper' ? 1.15 : bodyStyle === 'gt' ? 1.19 : 1.2;
  const noseHeight = bodyStyle === 'hyper' ? 0.56 : 0.62;
  const rearDeck = bodyStyle === 'hyper' ? 0.88 : 0.84;

  shape.moveTo(-2.16, 0.24);
  shape.lineTo(-2.22, 0.44);
  shape.quadraticCurveTo(-2.2, 0.78, -1.96, rearDeck);
  shape.lineTo(-1.38, 0.89);
  shape.bezierCurveTo(-0.98, 1.12, -0.58, roofPeak, -0.1, roofPeak);
  shape.bezierCurveTo(0.28, roofPeak, 0.56, 1.0, 0.92, 0.78);
  shape.bezierCurveTo(1.36, 0.72, 1.88, 0.68, 2.15, noseHeight);
  shape.quadraticCurveTo(2.26, 0.42, 2.18, 0.23);
  shape.lineTo(1.74, 0.22);
  shape.lineTo(-1.74, 0.22);
  shape.closePath();

  const width = bodyStyle === 'hyper' ? 1.78 : 1.72;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.08,
    bevelThickness: 0.1,
    curveSegments: 18,
  });

  geo.translate(0, 0, -width / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createHoodShoulderGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-2.1, 0.26);
  shape.lineTo(-2.15, 0.68);
  shape.quadraticCurveTo(-1.72, 0.95, -1.06, 0.9);
  shape.lineTo(-0.6, 0.78);
  shape.lineTo(0.88, 0.74);
  shape.quadraticCurveTo(1.36, 0.86, 1.78, 0.74);
  shape.quadraticCurveTo(2.1, 0.62, 2.12, 0.3);
  shape.lineTo(-2.1, 0.26);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.06,
    bevelThickness: 0.08,
    curveSegments: 14,
  });
  geo.translate(0, 0, -0.08);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createGreenhouseGeometry(bodyStyle: BodyStyle): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const peak = bodyStyle === 'hyper' ? 1.14 : 1.18;

  shape.moveTo(-1.02, 0.86);
  shape.bezierCurveTo(-0.74, 1.09, -0.35, peak, 0.02, peak);
  shape.bezierCurveTo(0.32, peak, 0.6, 0.99, 0.88, 0.8);
  shape.lineTo(-1.02, 0.86);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.54,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.035,
    bevelThickness: 0.05,
    curveSegments: 14,
  });
  geo.translate(0, 0, -0.77);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

interface WheelAssemblyProps {
  nameSuffix: 'FL' | 'FR' | 'RL' | 'RR';
  position: [number, number, number];
  side: 1 | -1;
  variant: WheelVariant;
  wheelScale: number;
  rimMaterial: THREE.MeshPhysicalMaterial;
  caliperMaterial: THREE.MeshPhysicalMaterial;
  tireMaterial: THREE.MeshStandardMaterial;
  rotorMaterial: THREE.MeshStandardMaterial;
  darkAlloyMaterial: THREE.MeshStandardMaterial;
}

function WheelAssembly({
  nameSuffix,
  position,
  side,
  variant,
  wheelScale,
  rimMaterial,
  caliperMaterial,
  tireMaterial,
  rotorMaterial,
  darkAlloyMaterial,
}: WheelAssemblyProps) {
  const outerOffset = side * (TIRE_WIDTH / 2 - 0.02);
  const spokeAngles = useMemo(() => {
    if (variant === 'five-spoke') {
      return [0, 1, 2, 3, 4].map((i) => (i * Math.PI * 2) / 5);
    }
    if (variant === 'turbine') {
      return Array.from({ length: 10 }, (_, i) => (i * Math.PI * 2) / 10);
    }
    return Array.from({ length: 12 }, (_, i) => (i * Math.PI * 2) / 12);
  }, [variant]);

  const scaledY = WHEEL_RADIUS * wheelScale;

  return (
    <group
      position={[position[0], scaledY, position[2]]}
      scale={wheelScale}
      name={`Wheel_Group_${nameSuffix}`}
    >
      {/* Tire */}
      <mesh
        rotation={[0, 0, Math.PI / 2]}
        material={tireMaterial}
        castShadow
        receiveShadow
        name={`Tire_${nameSuffix}`}
      >
        <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, TIRE_WIDTH, 28]} />
      </mesh>
      <mesh
        rotation={[0, Math.PI / 2, 0]}
        position={[side * (TIRE_WIDTH / 2 - 0.015), 0, 0]}
        material={tireMaterial}
      >
        <torusGeometry args={[WHEEL_RADIUS - 0.055, 0.05, 10, 28]} />
      </mesh>

      {/* Inner wheel barrel */}
      <mesh rotation={[0, 0, Math.PI / 2]} material={darkAlloyMaterial}>
        <cylinderGeometry args={[0.258, 0.258, TIRE_WIDTH - 0.015, 24]} />
      </mesh>

      {/* Outer rim lip */}
      <mesh
        rotation={[0, Math.PI / 2, 0]}
        position={[outerOffset, 0, 0]}
        material={rimMaterial}
        castShadow
      >
        <torusGeometry args={[0.256, 0.02, 10, 32]} />
      </mesh>

      {/* Brake rotor */}
      <mesh rotation={[0, 0, Math.PI / 2]} position={[side * 0.03, 0, 0]} material={rotorMaterial}>
        <cylinderGeometry args={[0.195, 0.195, 0.03, 22]} />
      </mesh>

      {/* Brake caliper */}
      <group
        position={[side * 0.055, 0.02, position[2] > 0 ? -0.155 : 0.155]}
        rotation={[position[2] > 0 ? 0.18 : -0.18, 0, 0]}
        name={`Caliper_${nameSuffix}`}
      >
        <mesh material={caliperMaterial} castShadow>
          <boxGeometry args={[0.075, 0.145, 0.095]} />
        </mesh>
      </group>

      {/* Swappable Rim Variant */}
      <group name={`Rim_${nameSuffix}`} position={[outerOffset, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={rimMaterial}>
          <cylinderGeometry args={[0.068, 0.074, 0.052, 16]} />
        </mesh>
        <mesh
          rotation={[0, 0, Math.PI / 2]}
          position={[side * 0.026, 0, 0]}
          material={variant === 'mesh' ? caliperMaterial : darkAlloyMaterial}
        >
          <cylinderGeometry args={[0.028, 0.034, 0.02, 12]} />
        </mesh>

        {variant === 'five-spoke' &&
          spokeAngles.map((angle, i) => (
            <group key={i} rotation={[angle, 0, 0]}>
              <mesh position={[side * 0.004, 0.145, 0.022]} rotation={[0.1, 0, 0]} material={rimMaterial}>
                <boxGeometry args={[0.022, 0.21, 0.024]} />
              </mesh>
              <mesh position={[side * 0.004, 0.145, -0.022]} rotation={[-0.1, 0, 0]} material={rimMaterial}>
                <boxGeometry args={[0.022, 0.21, 0.024]} />
              </mesh>
            </group>
          ))}

        {variant === 'turbine' &&
          spokeAngles.map((angle, i) => (
            <group key={i} rotation={[angle, 0, 0]}>
              <mesh
                position={[side * 0.005, 0.148, 0.015]}
                rotation={[0.42, 0.26 * side, 0]}
                material={rimMaterial}
              >
                <boxGeometry args={[0.016, 0.22, 0.032]} />
              </mesh>
            </group>
          ))}

        {variant === 'mesh' &&
          spokeAngles.map((angle, i) => {
            const pair = i % 2 === 0 ? 1 : -1;
            return (
              <group key={i} rotation={[angle, 0, 0]}>
                <mesh
                  position={[side * 0.006, 0.148, pair * 0.016]}
                  rotation={[pair * 0.28, 0, 0]}
                  material={rimMaterial}
                >
                  <boxGeometry args={[0.018, 0.225, 0.014]} />
                </mesh>
              </group>
            );
          })}
      </group>
    </group>
  );
}

export function ProceduralCar({
  paintColor,
  metalness,
  roughness,
  clearcoat,
  clearcoatRoughness,
  wheelVariant,
  rimColor,
  caliperColor,
  seatColor,
  trimColor,
  accentColor,
  interiorRoughness,
  windowTint = 0.55,
  rideHeight = 0,
  wheelScale = 1,
  lightsOn = true,
  headlightColor = '#e8f4ff',
  headlightIntensity = 2.6,
  bodyStyle = 'coupe',
  isLightStudio = false,
}: CarMaterialProps) {
  const carGroupRef = useRef<THREE.Group>(null);
  const sprungBodyRef = useRef<THREE.Group>(null);
  const paintMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const targetColorRef = useRef(new THREE.Color(paintColor));
  const targetRimColorRef = useRef(new THREE.Color(rimColor));
  const targetCaliperColorRef = useRef(new THREE.Color(caliperColor));
  const targetSeatColorRef = useRef(new THREE.Color(seatColor));
  const targetHeadlightColorRef = useRef(new THREE.Color(headlightColor));
  const targetFinishRef = useRef({
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness,
    interiorRoughness,
    windowOpacity: Math.max(0.22, Math.min(0.95, 0.22 + windowTint * 0.72)),
    headlightEmissive: lightsOn ? (isLightStudio ? headlightIntensity * 0.6 : headlightIntensity) : 0,
    taillightEmissive: lightsOn ? (isLightStudio ? 1.6 : 2.8) : 0,
    ambientEmissive: lightsOn ? 1.25 : 0.08,
  });

  const bodyGeo = useMemo(() => createBodyProfileGeometry(bodyStyle), [bodyStyle]);
  const shoulderGeo = useMemo(() => createHoodShoulderGeometry(), []);
  const greenhouseGeo = useMemo(() => createGreenhouseGeometry(bodyStyle), [bodyStyle]);

  const materials = useMemo(() => {
    const bodyPaint = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(paintColor),
      metalness,
      roughness,
      clearcoat,
      clearcoatRoughness,
      envMapIntensity: 1.25,
    });

    const carbonTrim = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#14171e'),
      metalness: 0.32,
      roughness: 0.36,
      clearcoat: 0.4,
      clearcoatRoughness: 0.28,
    });

    // Fast reflective automotive glass (avoids expensive extra transmission render pass per frame!)
    const glass = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#090d14'),
      metalness: 0.2,
      roughness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: Math.max(0.22, Math.min(0.95, 0.22 + windowTint * 0.72)),
      envMapIntensity: 1.6,
      depthWrite: false,
    });

    const tire = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#181a1f'),
      roughness: 0.88,
      metalness: 0.05,
    });

    const darkAlloy = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1c2028'),
      roughness: 0.45,
      metalness: 0.72,
    });

    const rotor = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#707782'),
      roughness: 0.35,
      metalness: 0.9,
    });

    const rim = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(rimColor),
      metalness: 0.92,
      roughness: 0.2,
      clearcoat: 0.6,
      clearcoatRoughness: 0.14,
    });

    const caliper = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(caliperColor),
      metalness: 0.4,
      roughness: 0.28,
      clearcoat: 0.9,
    });

    const seat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(seatColor),
      roughness: interiorRoughness,
      metalness: 0.06,
    });

    const interiorTrim = new THREE.MeshStandardMaterial({
      color: new THREE.Color(trimColor),
      roughness: 0.56,
      metalness: 0.18,
    });

    const accent = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentColor),
      emissive: new THREE.Color(accentColor),
      emissiveIntensity: lightsOn ? 1.15 : 0.08,
      roughness: 0.32,
      metalness: 0.25,
      toneMapped: false,
    });

    const headlight = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f8fbff'),
      emissive: new THREE.Color('#dceeff'),
      emissiveIntensity: isLightStudio ? 1.3 : 2.6,
      roughness: 0.1,
      toneMapped: false,
    });

    const taillight = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ff2233'),
      emissive: new THREE.Color('#e11d2e'),
      emissiveIntensity: isLightStudio ? 1.6 : 2.9,
      roughness: 0.15,
      toneMapped: false,
    });

    const chrome = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c9d0d8'),
      metalness: 0.96,
      roughness: 0.16,
    });

    return {
      bodyPaint,
      carbonTrim,
      glass,
      tire,
      darkAlloy,
      rotor,
      rim,
      caliper,
      seat,
      interiorTrim,
      accent,
      headlight,
      taillight,
      chrome,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    paintMatRef.current = materials.bodyPaint;
    return () => {
      bodyGeo.dispose();
      shoulderGeo.dispose();
      greenhouseGeo.dispose();
    };
  }, [bodyGeo, shoulderGeo, greenhouseGeo, materials.bodyPaint]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((mat) => mat.dispose());
    };
  }, [materials]);

  // Update lerp target refs (ZERO shader recompilation & smooth transitions!)
  useEffect(() => {
    targetColorRef.current.set(paintColor);
    targetRimColorRef.current.set(rimColor);
    targetCaliperColorRef.current.set(caliperColor);
    targetSeatColorRef.current.set(seatColor);
    targetHeadlightColorRef.current.set(headlightColor);
    targetFinishRef.current = {
      metalness,
      roughness,
      clearcoat,
      clearcoatRoughness,
      interiorRoughness,
      windowOpacity: Math.max(0.22, Math.min(0.95, 0.22 + windowTint * 0.72)),
      headlightEmissive: lightsOn ? (isLightStudio ? headlightIntensity * 0.6 : headlightIntensity) : 0,
      taillightEmissive: lightsOn ? (isLightStudio ? 1.6 : 2.8) : 0,
      ambientEmissive: lightsOn ? 1.2 : 0.08,
    };

    materials.interiorTrim.color.set(trimColor);
    materials.accent.color.set(accentColor);
    materials.accent.emissive.set(accentColor);
  }, [
    materials,
    paintColor,
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness,
    windowTint,
    rimColor,
    caliperColor,
    seatColor,
    trimColor,
    accentColor,
    interiorRoughness,
    lightsOn,
    isLightStudio,
  ]);

  // Smooth ~0.3s paint transition + subtle chassis idle breathing (wheels stay planted on Y = 0!)
  useFrame((state, delta) => {
    const dt = Math.min(1, delta * 10);
    const finishDt = Math.min(1, delta * 7);
    const t = targetFinishRef.current;

    if (sprungBodyRef.current) {
      sprungBodyRef.current.position.y =
        rideHeight + Math.sin(state.clock.elapsedTime * 1.15) * 0.006;
    }

    if (paintMatRef.current) {
      paintMatRef.current.color.lerp(targetColorRef.current, dt);
      paintMatRef.current.metalness = THREE.MathUtils.lerp(
        paintMatRef.current.metalness,
        t.metalness,
        finishDt
      );
      paintMatRef.current.roughness = THREE.MathUtils.lerp(
        paintMatRef.current.roughness,
        t.roughness,
        finishDt
      );
      paintMatRef.current.clearcoat = THREE.MathUtils.lerp(
        paintMatRef.current.clearcoat,
        t.clearcoat,
        finishDt
      );
      paintMatRef.current.clearcoatRoughness = THREE.MathUtils.lerp(
        paintMatRef.current.clearcoatRoughness,
        t.clearcoatRoughness,
        finishDt
      );
    }

    materials.glass.opacity = THREE.MathUtils.lerp(materials.glass.opacity, t.windowOpacity, dt);
    materials.rim.color.lerp(targetRimColorRef.current, dt);
    materials.caliper.color.lerp(targetCaliperColorRef.current, dt);
    materials.seat.color.lerp(targetSeatColorRef.current, dt);
    materials.seat.roughness = THREE.MathUtils.lerp(
      materials.seat.roughness,
      t.interiorRoughness,
      dt
    );
    materials.headlight.color.lerp(targetHeadlightColorRef.current, dt);
    materials.headlight.emissive.lerp(targetHeadlightColorRef.current, dt);
    materials.headlight.emissiveIntensity = THREE.MathUtils.lerp(
      materials.headlight.emissiveIntensity,
      t.headlightEmissive,
      dt
    );
    materials.taillight.emissiveIntensity = THREE.MathUtils.lerp(
      materials.taillight.emissiveIntensity,
      t.taillightEmissive,
      dt
    );
    materials.accent.emissiveIntensity = THREE.MathUtils.lerp(
      materials.accent.emissiveIntensity,
      t.ambientEmissive,
      dt
    );
  });

  return (
    <group ref={carGroupRef} name="Procedural_Sports_Car" position={[0, 0, 0]}>
      {/* Sprung Body Group (shifts independently for Stance / Ride Height + idle breathing!) */}
      <group ref={sprungBodyRef} position={[0, rideHeight, 0]}>
        <mesh
          geometry={bodyGeo}
          material={materials.bodyPaint}
          castShadow
          receiveShadow
          name="Body_Paint"
        />

        <mesh
          geometry={shoulderGeo}
          material={materials.bodyPaint}
          position={[0.82, 0, 0]}
          castShadow
          receiveShadow
          name="Body_Paint_Shoulder_L"
        />
        <mesh
          geometry={shoulderGeo}
          material={materials.bodyPaint}
          position={[-0.82, 0, 0]}
          castShadow
          receiveShadow
          name="Body_Paint_Shoulder_R"
        />

        <mesh position={[0, 0.21, 0]} material={materials.carbonTrim} castShadow receiveShadow>
          <boxGeometry args={[1.92, 0.1, 4.18]} />
        </mesh>
        <mesh position={[0, 0.18, 2.18]} material={materials.carbonTrim} castShadow receiveShadow>
          <boxGeometry args={[1.94, 0.055, 0.42]} />
        </mesh>
        <mesh position={[0, 0.34, 2.24]} material={materials.darkAlloy}>
          <boxGeometry args={[1.38, 0.19, 0.08]} />
        </mesh>
        <mesh position={[0.96, 0.22, 0.02]} material={materials.carbonTrim} castShadow>
          <boxGeometry args={[0.1, 0.08, 1.98]} />
        </mesh>
        <mesh position={[-0.96, 0.22, 0.02]} material={materials.carbonTrim} castShadow>
          <boxGeometry args={[0.1, 0.08, 1.98]} />
        </mesh>

        {WHEEL_POSITIONS.map(({ key, position, side }) => (
          <mesh
            key={`well-${key}`}
            position={[position[0] - side * 0.11, position[1] + 0.02, position[2]]}
            rotation={[0, 0, Math.PI / 2]}
            material={materials.carbonTrim}
          >
            <cylinderGeometry args={[0.42, 0.42, 0.28, 18]} />
          </mesh>
        ))}

        <mesh geometry={greenhouseGeo} material={materials.glass} name="Glass" />

        <mesh
          position={[0, bodyStyle === 'hyper' ? 1.18 : 1.23, -0.18]}
          scale={[1, 0.16, 1.1]}
          material={materials.bodyPaint}
          castShadow
          name="Body_Paint_Roof"
        >
          <boxGeometry args={[1.34, 0.5, 1.05]} />
        </mesh>

        {/* Interior Cockpit */}
        <group name="Interior_Cockpit">
          <mesh position={[0, 0.32, 0.05]} material={materials.interiorTrim}>
            <boxGeometry args={[1.38, 0.08, 1.65]} />
          </mesh>
          <mesh position={[0, 0.74, 0.78]} material={materials.interiorTrim} name="Interior_Trim">
            <boxGeometry args={[1.42, 0.26, 0.44]} />
          </mesh>
          <mesh position={[0, 0.5, 0.18]} material={materials.interiorTrim} name="Interior_Trim_Console">
            <boxGeometry args={[0.24, 0.28, 1.18]} />
          </mesh>
          <mesh position={[0, 0.79, 0.57]} material={materials.accent}>
            <boxGeometry args={[1.36, 0.024, 0.025]} />
          </mesh>
          <mesh position={[0.36, 0.84, 0.59]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[0.38, 0.12, 0.02]} />
            <meshStandardMaterial color="#0b1220" emissive="#2563eb" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[0, 0.78, 0.56]} rotation={[-0.28, 0, 0]}>
            <boxGeometry args={[0.24, 0.16, 0.02]} />
            <meshStandardMaterial color="#0b1220" emissive="#38bdf8" emissiveIntensity={0.35} />
          </mesh>

          <group position={[0.36, 0.77, 0.44]} rotation={[-0.36, 0, 0]}>
            <mesh material={materials.interiorTrim}>
              <torusGeometry args={[0.145, 0.02, 10, 22]} />
            </mesh>
            <mesh position={[0, 0.145, 0]} material={materials.accent}>
              <boxGeometry args={[0.028, 0.032, 0.044]} />
            </mesh>
            <mesh position={[0, -0.02, 0]} material={materials.darkAlloy}>
              <boxGeometry args={[0.24, 0.028, 0.02]} />
            </mesh>
            <mesh position={[0, -0.08, 0]} material={materials.darkAlloy}>
              <boxGeometry args={[0.03, 0.11, 0.02]} />
            </mesh>
          </group>

          {[0.37, -0.37].map((seatX, idx) => (
            <group
              key={idx}
              position={[seatX, 0.42, -0.1]}
              name={idx === 0 ? 'Interior_Seat' : 'Interior_Seat_Pass'}
            >
              <mesh position={[0, 0.04, 0.12]} rotation={[-0.08, 0, 0]} material={materials.seat}>
                <boxGeometry args={[0.46, 0.11, 0.48]} />
              </mesh>
              <mesh position={[0.21, 0.11, 0.12]} material={materials.seat}>
                <boxGeometry args={[0.08, 0.12, 0.46]} />
              </mesh>
              <mesh position={[-0.21, 0.11, 0.12]} material={materials.seat}>
                <boxGeometry args={[0.08, 0.12, 0.46]} />
              </mesh>
              <mesh position={[0, 0.36, -0.14]} rotation={[-0.22, 0, 0]} material={materials.seat}>
                <boxGeometry args={[0.44, 0.56, 0.11]} />
              </mesh>
              <mesh position={[0, 0.69, -0.22]} rotation={[-0.14, 0, 0]} material={materials.seat}>
                <boxGeometry args={[0.22, 0.18, 0.095]} />
              </mesh>
              <mesh position={[0, 0.52, -0.08]} rotation={[-0.22, 0, 0]} material={materials.accent}>
                <boxGeometry args={[0.18, 0.04, 0.025]} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Side Mirrors */}
        {[1, -1].map((side) => (
          <group key={`mirror-${side}`} position={[side * 0.94, 0.85, 0.68]}>
            <mesh rotation={[0, 0, side * 0.4]} material={materials.carbonTrim}>
              <boxGeometry args={[0.14, 0.04, 0.08]} />
            </mesh>
            <mesh
              position={[side * 0.09, 0.03, -0.03]}
              material={materials.bodyPaint}
              castShadow
              name={`Body_Paint_Mirror_${side > 0 ? 'L' : 'R'}`}
            >
              <boxGeometry args={[0.18, 0.085, 0.12]} />
            </mesh>
          </group>
        ))}

        {/* Headlights */}
        <group name="Headlight">
          {[1, -1].map((side) => (
            <group key={`hl-${side}`} position={[side * 0.64, 0.58, 2.13]} rotation={[0.18, side * 0.2, 0]}>
              <mesh material={materials.carbonTrim}>
                <boxGeometry args={[0.42, 0.1, 0.16]} />
              </mesh>
              <mesh position={[0, 0.015, 0.065]} material={materials.headlight}>
                <boxGeometry args={[0.38, 0.038, 0.05]} />
              </mesh>
              <mesh position={[side * 0.12, -0.022, 0.072]} material={materials.headlight}>
                <boxGeometry args={[0.12, 0.024, 0.04]} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Taillight Bar */}
        <group name="Taillight">
          <mesh position={[0, 0.67, -2.23]} material={materials.taillight}>
            <boxGeometry args={[1.66, 0.042, 0.055]} />
          </mesh>
          {[0.68, -0.68].map((x, idx) => (
            <mesh key={idx} position={[x, 0.67, -2.22]} material={materials.taillight}>
              <boxGeometry args={[0.32, 0.078, 0.065]} />
            </mesh>
          ))}
        </group>

        {/* Rear Diffuser & Exhaust */}
        <mesh position={[0, 0.29, -2.2]} material={materials.carbonTrim} castShadow>
          <boxGeometry args={[1.68, 0.24, 0.18]} />
        </mesh>
        {[-0.42, -0.14, 0.14, 0.42].map((finX, idx) => (
          <mesh key={idx} position={[finX, 0.26, -2.29]} material={materials.carbonTrim}>
            <boxGeometry args={[0.032, 0.19, 0.16]} />
          </mesh>
        ))}
        {[-0.64, -0.52, 0.52, 0.64].map((exX, idx) => (
          <mesh
            key={idx}
            position={[exX, 0.27, -2.29]}
            rotation={[Math.PI / 2, 0, 0]}
            material={materials.chrome}
          >
            <cylinderGeometry args={[0.044, 0.044, 0.12, 14]} />
          </mesh>
        ))}

        {/* Rear Wing */}
        {bodyStyle !== 'gt' && (
          <group position={[0, bodyStyle === 'hyper' ? 1.01 : 0.99, -2.02]}>
            {[-0.48, 0.48].map((px, idx) => (
              <mesh key={idx} position={[px, -0.09, 0.03]} rotation={[-0.22, 0, 0]} material={materials.carbonTrim}>
                <boxGeometry args={[0.045, 0.22, 0.18]} />
              </mesh>
            ))}
            <mesh position={[0, 0.02, -0.02]} rotation={[0.08, 0, 0]} material={materials.carbonTrim} castShadow>
              <boxGeometry args={[bodyStyle === 'hyper' ? 1.84 : 1.64, 0.038, 0.26]} />
            </mesh>
            {[bodyStyle === 'hyper' ? -0.92 : -0.82, bodyStyle === 'hyper' ? 0.92 : 0.82].map((epX, idx) => (
              <mesh key={idx} position={[epX, 0.015, -0.02]} material={materials.bodyPaint} castShadow>
                <boxGeometry args={[0.028, 0.14, 0.3]} />
              </mesh>
            ))}
          </group>
        )}
        {bodyStyle === 'gt' && (
          <mesh
            position={[0, 0.89, -2.09]}
            rotation={[0.35, 0, 0]}
            material={materials.bodyPaint}
            castShadow
            name="Body_Paint_Ducktail"
          >
            <boxGeometry args={[1.56, 0.055, 0.22]} />
          </mesh>
        )}
      </group>

      {/* Unsprung Wheels (Always stay planted flush on Y = 0!) */}
      {WHEEL_POSITIONS.map(({ key, position, side }) => (
        <WheelAssembly
          key={key}
          nameSuffix={key}
          position={position}
          side={side}
          variant={wheelVariant}
          wheelScale={wheelScale}
          rimMaterial={materials.rim}
          caliperMaterial={materials.caliper}
          tireMaterial={materials.tire}
          rotorMaterial={materials.rotor}
          darkAlloyMaterial={materials.darkAlloy}
        />
      ))}
    </group>
  );
}
