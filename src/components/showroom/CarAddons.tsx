'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getCarbonTexture } from '@/lib/procedural-textures';
import type {
  ExhaustStyle,
  SpoilerStyle,
  SteeringStyle,
} from '@/types/configurator';

export interface CarAddonsProps {
  forwardSignZ: 1 | -1;
  carWidth: number;
  carLength: number;
  carHeight: number;
  wheelPositions: Array<[number, number, number]>;
  rideHeight: number;
  twoToneRoof: boolean;
  frontLip: boolean;
  sideSkirts: boolean;
  rearDiffuser: boolean;
  spoilerStyle: SpoilerStyle;
  exhaustStyle: ExhaustStyle;
  hasFactoryExhaust?: boolean;
  caliperColor: string;
  ambientInteriorEnabled: boolean;
  ambientInteriorColor: string;
  seatbeltHex: string;
  steeringStyle: SteeringStyle;
  lightsOn: boolean;
  isLightStudio: boolean;
}

export function CarAddons({
  forwardSignZ,
  carWidth,
  carLength,
  carHeight,
  wheelPositions,
  rideHeight,
  twoToneRoof,
  frontLip,
  sideSkirts,
  rearDiffuser,
  spoilerStyle,
  exhaustStyle,
  hasFactoryExhaust = false,
  caliperColor,
  ambientInteriorEnabled,
  ambientInteriorColor,
  seatbeltHex,
  steeringStyle,
  lightsOn,
  isLightStudio,
}: CarAddonsProps) {
  const carbonTex = useMemo(() => getCarbonTexture(), []);
  const materials = useMemo(() => {
    const carbon = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#22262e'),
      map: carbonTex ?? undefined,
      metalness: 0.32,
      roughness: 0.34,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
    });

    const glossBlack = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0c0e12'),
      metalness: 0.38,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });

    const titanium = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#cfd6df'),
      metalness: 0.96,
      roughness: 0.18,
    });

    const exhaustInner = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#07080a'),
      roughness: 0.92,
      metalness: 0.2,
    });

    const caliper = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(caliperColor),
      metalness: 0.42,
      roughness: 0.26,
      clearcoat: 0.9,
    });

    const seatbelt = new THREE.MeshStandardMaterial({
      color: new THREE.Color(seatbeltHex),
      roughness: 0.78,
      metalness: 0.06,
    });

    const ambientLed = new THREE.MeshStandardMaterial({
      color: new THREE.Color(ambientInteriorColor),
      emissive: new THREE.Color(ambientInteriorColor),
      emissiveIntensity: 1.8,
      toneMapped: false,
      roughness: 0.2,
    });

    const sportMarker = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#C96846'),
      roughness: 0.35,
      metalness: 0.2,
    });

    return {
      carbon,
      glossBlack,
      titanium,
      exhaustInner,
      caliper,
      seatbelt,
      ambientLed,
      sportMarker,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carbonTex]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  useEffect(() => {
    materials.caliper.color.set(caliperColor);
    materials.seatbelt.color.set(seatbeltHex);
    materials.ambientLed.color.set(ambientInteriorColor);
    materials.ambientLed.emissive.set(ambientInteriorColor);
    materials.ambientLed.emissiveIntensity =
      ambientInteriorEnabled && (lightsOn || !isLightStudio)
        ? isLightStudio
          ? 0.9
          : 1.9
        : 0;
  }, [
    materials,
    caliperColor,
    seatbeltHex,
    ambientInteriorColor,
    ambientInteriorEnabled,
    lightsOn,
    isLightStudio,
  ]);

  // Use chassis body width (excluding side mirrors!) so lips, skirts, and diffuser sit flush
  const bodyW = Math.min(1.68, carWidth * 0.78);
  const halfW = bodyW * 0.5;
  const halfL = carLength * 0.455;
  const frontZ = forwardSignZ * halfL;
  const rearZ = -forwardSignZ * halfL;

  const exhaustXs: number[] =
    exhaustStyle === 'single'
      ? [-0.52]
      : exhaustStyle === 'dual'
      ? [-0.54, 0.54]
      : [-0.62, -0.46, 0.46, 0.62];

  return (
    <group name="BMW_Custom_Addons">
      {/* Sprung Body Add-ons (shift smoothly with Ride Height / Stance!) */}
      <group position={[0, rideHeight, 0]}>
        {/* Two-Tone Contrast Gloss Black Roof */}
        {twoToneRoof && (
          <mesh
            position={[0, carHeight * 0.955, -forwardSignZ * 0.34]}
            material={materials.glossBlack}
            castShadow
            name="Body_TwoTone_Roof"
          >
            <boxGeometry args={[carWidth * 0.68, 0.032, carLength * 0.44]} />
          </mesh>
        )}

        {/* Front Lip Splitter (tucked flush beneath front bumper) */}
        {frontLip && (
          <group position={[0, 0.148, frontZ - forwardSignZ * 0.04]} name="Addon_Front_Lip">
            <mesh material={materials.carbon} castShadow>
              <boxGeometry args={[bodyW * 0.94, 0.03, 0.2]} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * (bodyW * 0.47), 0.025, -forwardSignZ * 0.03]}
                material={materials.carbon}
                castShadow
              >
                <boxGeometry args={[0.03, 0.068, 0.18]} />
              </mesh>
            ))}
          </group>
        )}

        {/* Side Skirts (flush along lower rocker sills) */}
        {sideSkirts &&
          [-1, 1].map((side) => (
            <group
              key={side}
              position={[side * (halfW + 0.03), 0.148, 0]}
              name={`Addon_Side_Skirt_${side > 0 ? 'L' : 'R'}`}
            >
              <mesh material={materials.carbon} castShadow>
                <boxGeometry args={[0.08, 0.028, carLength * 0.44]} />
              </mesh>
              <mesh
                position={[side * 0.032, 0.026, -forwardSignZ * (carLength * 0.19)]}
                material={materials.carbon}
              >
                <boxGeometry args={[0.022, 0.068, 0.14]} />
              </mesh>
            </group>
          ))}

        {/* Slim Flush Rear Diffuser (never sticks out past bumper corners!) */}
        {rearDiffuser && (
          <group position={[0, 0.205, rearZ + forwardSignZ * 0.22]} name="Addon_Rear_Diffuser">
            <mesh material={materials.carbon} castShadow>
              <boxGeometry args={[bodyW * 0.72, 0.075, 0.14]} />
            </mesh>
            {[-0.28, -0.1, 0.1, 0.28].map((fx, i) => (
              <mesh
                key={i}
                position={[fx, -0.015, -forwardSignZ * 0.05]}
                material={materials.glossBlack}
              >
                <boxGeometry args={[0.02, 0.085, 0.1]} />
              </mesh>
            ))}
          </group>
        )}

        {/* Fallback Rear Exhaust Tips ONLY when a model has no factory exhaust pipes */}
        {!hasFactoryExhaust && (
          <group position={[0, 0.195, rearZ - forwardSignZ * 0.03]} name="Addon_Exhaust">
            {exhaustXs.map((exX, i) => (
              <group key={i} position={[exX, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <mesh material={materials.titanium} castShadow>
                  <cylinderGeometry args={[0.044, 0.048, 0.16, 18]} />
                </mesh>
                <mesh position={[0, -forwardSignZ * 0.05, 0]} material={materials.exhaustInner}>
                  <cylinderGeometry args={[0.034, 0.034, 0.07, 16]} />
                </mesh>
              </group>
            ))}
          </group>
        )}

        {/* Rear Spoiler / GT Wing */}
        {spoilerStyle === 'ducktail' && (
          <mesh
            position={[0, carHeight * 0.94, rearZ + forwardSignZ * 0.38]}
            rotation={[forwardSignZ * 0.28, 0, 0]}
            material={materials.carbon}
            castShadow
            name="Addon_Spoiler_Ducktail"
          >
            <boxGeometry args={[carWidth * 0.64, 0.04, 0.22]} />
          </mesh>
        )}

        {spoilerStyle === 'gt-wing' && (
          <group position={[0, carHeight * 1.05, rearZ + forwardSignZ * 0.36]} name="Addon_GT_Wing">
            {[-0.44, 0.44].map((px, i) => (
              <mesh
                key={i}
                position={[px, -0.1, forwardSignZ * 0.03]}
                rotation={[-forwardSignZ * 0.18, 0, 0]}
                material={materials.glossBlack}
                castShadow
              >
                <boxGeometry args={[0.036, 0.22, 0.16]} />
              </mesh>
            ))}
            <mesh material={materials.carbon} castShadow rotation={[forwardSignZ * 0.06, 0, 0]}>
              <boxGeometry args={[carWidth * 0.88, 0.034, 0.28]} />
            </mesh>
            {[-carWidth * 0.44, carWidth * 0.44].map((ex, i) => (
              <mesh key={i} position={[ex, -0.01, 0]} material={materials.glossBlack}>
                <boxGeometry args={[0.025, 0.15, 0.34]} />
              </mesh>
            ))}
          </group>
        )}

        {/* Interior Ambient LED Strips (Dashboard & Doors) */}
        {ambientInteriorEnabled && (
          <group name="Interior_Ambient_LEDs">
            <mesh
              position={[0, carHeight * 0.6, forwardSignZ * 0.62]}
              material={materials.ambientLed}
            >
              <boxGeometry args={[carWidth * 0.68, 0.014, 0.018]} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * (carWidth * 0.35), carHeight * 0.56, forwardSignZ * 0.08]}
                material={materials.ambientLed}
              >
                <boxGeometry args={[0.016, 0.012, 0.96]} />
              </mesh>
            ))}
            {ambientInteriorEnabled && (
              <pointLight
                position={[0, carHeight * 0.72, forwardSignZ * 0.18]}
                color={ambientInteriorColor}
                intensity={lightsOn ? 0.85 : 0.45}
                distance={3.0}
                decay={2}
              />
            )}
          </group>
        )}

        {/* Neutral Soft Cabin Dome Light so leather, wood/carbon trim & seatbelts pop inside */}
        <pointLight
          position={[0, carHeight * 0.82, -forwardSignZ * 0.08]}
          color="#f4efe6"
          intensity={isLightStudio ? 0.6 : 0.95}
          distance={2.9}
          decay={2}
        />

        {/* Seatbelts (visible inside cabin) */}
        <group name="Interior_Seatbelts">
          {[-0.38, 0.38].map((sx, i) => (
            <mesh
              key={i}
              position={[sx, carHeight * 0.56, -forwardSignZ * 0.18]}
              rotation={[forwardSignZ * 0.35, 0, i === 0 ? -0.14 : 0.14]}
              material={materials.seatbelt}
            >
              <boxGeometry args={[0.048, 0.42, 0.014]} />
            </mesh>
          ))}
        </group>

        {/* Sport Flat-Bottom Steering Accent Ring (visible when camera enters cabin) */}
        {steeringStyle === 'sport-flat' && (
          <group
            position={[0.36, carHeight * 0.62, forwardSignZ * 0.34]}
            rotation={[-forwardSignZ * 0.35, 0, 0]}
            name="Interior_Sport_Steering_Accent"
          >
            <mesh position={[0, 0.135, 0]} material={materials.sportMarker}>
              <boxGeometry args={[0.026, 0.032, 0.036]} />
            </mesh>
            <mesh position={[0, -0.125, 0]} material={materials.carbon}>
              <boxGeometry args={[0.14, 0.024, 0.028]} />
            </mesh>
          </group>
        )}
      </group>

      {/* 4 Painted Brake Calipers placed inside the wheel hubs */}
      <group name="Brake_Calipers">
        {wheelPositions.map(([wx, wy, wz], idx) => {
          const side = wx >= 0 ? 1 : -1;
          return (
            <mesh
              key={idx}
              position={[wx - side * 0.045, wy + 0.03, wz + (wz > 0 ? -0.14 : 0.14)]}
              material={materials.caliper}
              name={`Caliper_${idx}`}
            >
              <boxGeometry args={[0.055, 0.125, 0.088]} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
