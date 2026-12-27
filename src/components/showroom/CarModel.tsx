'use client';

import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { ProceduralCar, type CarMaterialProps } from './ProceduralCar';
import { CarAddons } from './CarAddons';
import {
  getBrushedAluminumTexture,
  getCarbonTexture,
  getWoodVeneerTexture,
} from '@/lib/procedural-textures';
import type {
  ChromeTrimStyle,
  DashTrimStyle,
  ExhaustStyle,
  MaterialMap,
  ModelSource,
  SeatMaterialStyle,
  SpoilerStyle,
  SteeringStyle,
  TireTextureStyle,
  WheelVariant,
} from '@/types/configurator';

interface CarModelProps extends CarMaterialProps {
  modelSource: ModelSource;
  modelUrl: string;
  materialMap?: MaterialMap;
  twoToneRoof?: boolean;
  chromeDelete?: ChromeTrimStyle;
  tireTexture?: TireTextureStyle;
  frontLip?: boolean;
  sideSkirts?: boolean;
  rearDiffuser?: boolean;
  spoilerStyle?: SpoilerStyle;
  exhaustStyle?: ExhaustStyle;
  dashTrim?: DashTrimStyle;
  seatMaterial?: SeatMaterialStyle;
  steeringStyle?: SteeringStyle;
  seatbeltHex?: string;
  ambientInteriorEnabled?: boolean;
  ambientInteriorColor?: string;
  fogLightsOn?: boolean;
  smokedLights?: boolean;
  onGlbError?: (message: string) => void;
}

const DRACO_DECODER_PATH = '/draco/gltf/';
const WHEEL_VARIANTS: WheelVariant[] = ['five-spoke', 'turbine', 'mesh'];
const TARGET_CAR_LENGTH = 4.55;

type MaterialRole =
  | 'paint'
  | 'rim'
  | 'caliper'
  | 'chrome'
  | 'seat'
  | 'trim'
  | 'tire'
  | 'glass'
  | 'taillight'
  | 'headlight'
  | 'foglight'
  | 'preserve';

function matchesExactOrSub(value: string, list?: string[]): boolean {
  if (!list?.length) return false;
  return list.some((entry) => {
    const target = entry.toLowerCase();
    return value === target || value.includes(target);
  });
}

function classifyMaterial(
  materialName: string,
  meshName: string,
  materialMap?: MaterialMap
): MaterialRole {
  const mat = materialName.toLowerCase();
  const node = meshName.toLowerCase();
  const nodeClean = node.replace(/[.\s_-]/g, '');

  // Explicit headlight/taillight node names (handles GLTFLoader stripping '.' from lamp.001)
  if (
    nodeClean === 'lamp' ||
    nodeClean === 'lamp001' ||
    node.startsWith('headlight') ||
    (materialMap?.headlight &&
      materialMap.headlight.some(
        (entry) => nodeClean === entry.toLowerCase().replace(/[.\s_-]/g, '')
      ))
  ) {
    return 'headlight';
  }
  if (
    nodeClean === 'lamp002' ||
    nodeClean === 'lamp003' ||
    node.startsWith('taillight') ||
    (materialMap?.taillight &&
      materialMap.taillight.some(
        (entry) => nodeClean === entry.toLowerCase().replace(/[.\s_-]/g, '')
      ))
  ) {
    return 'taillight';
  }

  // Front round fog lights (glass03 & glass04 in BMW F31)
  if (nodeClean.startsWith('glass03') || nodeClean.startsWith('glass04')) {
    return 'foglight';
  }

  // Chrome Delete (window trim, grille, mirror accents, roof rails)
  if (mat === 'f31_chrome' || mat.includes('chrome')) {
    return 'chrome';
  }

  // Interior dash, console & glossy black trim pieces
  if (
    mat === 'f31_interior1' ||
    mat === 'f31_interior2' ||
    mat === 'f31_interior3' ||
    mat === 'f31_black_m'
  ) {
    return 'trim';
  }

  if (materialMap) {
    if (matchesExactOrSub(mat, materialMap.paint)) return 'paint';
    if (matchesExactOrSub(mat, materialMap.tire)) return 'tire';
    if (matchesExactOrSub(mat, materialMap.rim)) return 'rim';
    if (matchesExactOrSub(mat, materialMap.caliper)) return 'caliper';
    if (matchesExactOrSub(mat, materialMap.seat)) return 'seat';
    if (matchesExactOrSub(mat, materialMap.trim)) return 'trim';
    if (matchesExactOrSub(mat, materialMap.taillight)) return 'taillight';
    if (matchesExactOrSub(mat, materialMap.headlight)) return 'headlight';
    if (matchesExactOrSub(mat, materialMap.glass)) return 'glass';
  }

  if (
    mat === 'f31_body' ||
    mat.includes('body_paint') ||
    mat.includes('car_paint') ||
    mat.includes('carpaint') ||
    mat === 'paint' ||
    mat === 'body'
  ) {
    return 'paint';
  }
  if (mat === 'f31_gum' || mat.includes('tire') || mat.includes('tyre') || mat.includes('rubber')) {
    return 'tire';
  }
  if (
    mat === 'f31_silver' ||
    mat.includes('rim') ||
    mat.includes('wheel_alloy') ||
    mat.includes('alloy')
  ) {
    return 'rim';
  }
  if (mat.includes('caliper') || mat.includes('brake')) {
    return 'caliper';
  }
  if (mat === 'f31_leather' || mat.includes('seat') || mat.includes('leather')) {
    return 'seat';
  }
  if (mat === 'f31_r_glass' || mat.includes('taillight') || mat.includes('tail_light')) {
    return 'taillight';
  }
  if (mat.includes('headlight') || mat.includes('head_light')) {
    return 'headlight';
  }
  if (
    mat === 'f31_glass' ||
    mat === 'f31_d_glass' ||
    mat === 'f31_w_glass' ||
    mat.includes('glass') ||
    mat.includes('window')
  ) {
    return 'glass';
  }
  if (
    mat === 'f31_black' ||
    mat === 'f31_black_m' ||
    mat === 'f31_mirror' ||
    mat === 'f31_plate' ||
    mat.startsWith('material_')
  ) {
    return 'preserve';
  }

  if (node.startsWith('body_paint')) return 'paint';
  if (/^rim_(fl|fr|rl|rr)/.test(node)) return 'rim';
  if (/^caliper_(fl|fr|rl|rr)/.test(node)) return 'caliper';
  if (node.startsWith('interior_seat')) return 'seat';
  if (node.startsWith('interior_trim')) return 'trim';
  if (node.startsWith('glass')) return 'glass';

  return 'preserve';
}

function createBeamConeTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 512);
  const grad = ctx.createLinearGradient(128, 512, 128, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.18, 'rgba(255,255,255,0.52)');
  grad.addColorStop(0.65, 'rgba(255,255,255,0.14)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(96, 512);
  ctx.lineTo(160, 512);
  ctx.lineTo(256, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();

  ctx.globalCompositeOperation = 'destination-in';
  const sideFade = ctx.createRadialGradient(128, 430, 12, 128, 220, 260);
  sideFade.addColorStop(0, 'rgba(255,255,255,1)');
  sideFade.addColorStop(0.75, 'rgba(255,255,255,0.65)');
  sideFade.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sideFade;
  ctx.fillRect(0, 0, 256, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createLampHaloTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface NormalizedGLBResult {
  root: THREE.Group;
  scale: number;
  position: [number, number, number];
  rotationY: number;
  carWidth: number;
  carLength: number;
  carHeight: number;
  materialsByRole: Record<MaterialRole, THREE.Material[]>;
  allClonedMaterials: THREE.Material[];
  lensPositions: Array<[number, number, number]>;
  fogLensPositions: Array<[number, number, number]>;
  wheelPositions: Array<[number, number, number]>;
  forwardSignZ: 1 | -1;
  factoryExhausts: {
    left: THREE.Object3D | null;
    right: THREE.Object3D | null;
    mirroredRightGroup: THREE.Group | null;
  };
}

function buildNormalizedGLB(
  sourceScene: THREE.Group,
  materialMap?: MaterialMap
): NormalizedGLBResult {
  const root = sourceScene.clone(true);
  root.updateMatrixWorld(true);

  const materialsByRole: Record<MaterialRole, THREE.Material[]> = {
    paint: [],
    rim: [],
    caliper: [],
    chrome: [],
    seat: [],
    trim: [],
    tire: [],
    glass: [],
    taillight: [],
    headlight: [],
    foglight: [],
    preserve: [],
  };

  const clonedMap = new Map<string, THREE.Material>();
  const allClonedMaterials: THREE.Material[] = [];
  const rawHeadlightMeshes: THREE.Mesh[] = [];
  const rawFogLightMeshes: THREE.Mesh[] = [];
  const rawWheelMeshes: THREE.Mesh[] = [];
  let factoryExhaustL: THREE.Mesh | null = null;
  let factoryExhaustR: THREE.Mesh | null = null;

  const getClonedMaterial = (orig: THREE.Material, role: MaterialRole): THREE.Material => {
    const cacheKey = `${role}::${orig.uuid}`;
    const existing = clonedMap.get(cacheKey);
    if (existing) return existing;

    let next: THREE.Material;
    if (role === 'paint') {
      const baseColor =
        orig instanceof THREE.MeshStandardMaterial ? orig.color.clone() : new THREE.Color('#b84d32');
      next = new THREE.MeshPhysicalMaterial({
        name: orig.name,
        color: baseColor,
        metalness: 0.35,
        roughness: 0.42,
        clearcoat: 0.12,
        clearcoatRoughness: 0.45,
        envMapIntensity: 0.1,
      });
    } else if (role === 'chrome') {
      next = new THREE.MeshPhysicalMaterial({
        name: `${orig.name}_chrome`,
        color: new THREE.Color('#bfc6d0'),
        metalness: 0.82,
        roughness: 0.32,
        clearcoat: 0.15,
        envMapIntensity: 0.2,
      });
    } else if (role === 'rim' || role === 'caliper') {
      next = new THREE.MeshPhysicalMaterial({
        name: orig.name,
        metalness: role === 'rim' ? 0.75 : 0.28,
        roughness: role === 'rim' ? 0.36 : 0.42,
        clearcoat: 0.12,
        envMapIntensity: 0.2,
      });
    } else if (role === 'seat') {
      const seatCloned = orig.clone();
      seatCloned.side = THREE.DoubleSide;
      if (seatCloned instanceof THREE.MeshStandardMaterial) {
        seatCloned.envMapIntensity = 0.12;
      }
      next = seatCloned;
    } else if (role === 'trim') {
      next = new THREE.MeshPhysicalMaterial({
        name: `${orig.name}_trim`,
        color: new THREE.Color('#14171c'),
        metalness: 0.2,
        roughness: 0.36,
        clearcoat: 0.15,
        envMapIntensity: 0.15,
        side: THREE.DoubleSide,
      });
    } else if (role === 'tire') {
      const tireMat = orig.clone();
      if (tireMat instanceof THREE.MeshStandardMaterial) {
        tireMat.color.set('#171a20');
        tireMat.roughness = 0.9;
        tireMat.metalness = 0.04;
        tireMat.envMapIntensity = 0.1;
      }
      next = tireMat;
    } else if (role === 'glass') {
      next = new THREE.MeshPhysicalMaterial({
        name: orig.name,
        color: new THREE.Color('#090d14'),
        metalness: 0.1,
        roughness: 0.24,
        clearcoat: 0.12,
        clearcoatRoughness: 0.35,
        transparent: true,
        opacity: 0.56,
        envMapIntensity: 0.15,
        side: THREE.DoubleSide,
      });
    } else if (role === 'headlight' || role === 'foglight') {
      // Crystal-clear transparent glass lens when OFF (reveals BMW projectors inside!),
      // smoothly brightening into glowing emissive DRL/Xenon/Fog when ON!
      next = new THREE.MeshPhysicalMaterial({
        name: `${orig.name}_${role}`,
        color: new THREE.Color('#1c2128'),
        emissive: new THREE.Color('#e8f4ff'),
        emissiveIntensity: 0,
        roughness: 0.22,
        metalness: 0.12,
        clearcoat: 0.12,
        clearcoatRoughness: 0.3,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        envMapIntensity: 0.15,
        toneMapped: false,
      });
    } else if (role === 'taillight') {
      next = new THREE.MeshPhysicalMaterial({
        name: `${orig.name}_taillight`,
        color: new THREE.Color('#6e1118'),
        emissive: new THREE.Color('#ff1f3d'),
        emissiveIntensity: 0,
        roughness: 0.24,
        metalness: 0.1,
        clearcoat: 0.12,
        clearcoatRoughness: 0.3,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        envMapIntensity: 0.15,
        toneMapped: false,
      });
    } else {
      const cloned = orig.clone();
      if (cloned instanceof THREE.MeshStandardMaterial) {
        cloned.envMapIntensity = 0.15;
      }
      next = cloned;
    }

    clonedMap.set(cacheKey, next);
    allClonedMaterials.push(next);
    materialsByRole[role].push(next);
    return next;
  };

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;

    let meshHasHeadlight = false;
    let meshHasFogLight = false;
    let skipsShadowCast = false;
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map((m) => {
        const role = classifyMaterial(m.name || '', obj.name || '', materialMap);
        if (role === 'headlight') meshHasHeadlight = true;
        if (role === 'foglight') meshHasFogLight = true;
        if (
          role === 'glass' ||
          role === 'headlight' ||
          role === 'foglight' ||
          role === 'taillight' ||
          role === 'seat' ||
          role === 'trim'
        ) {
          skipsShadowCast = true;
        }
        return getClonedMaterial(m, role);
      });
    } else if (obj.material) {
      const role = classifyMaterial(obj.material.name || '', obj.name || '', materialMap);
      if (role === 'headlight') meshHasHeadlight = true;
      if (role === 'foglight') meshHasFogLight = true;
      if (
        role === 'glass' ||
        role === 'headlight' ||
        role === 'foglight' ||
        role === 'taillight' ||
        role === 'seat' ||
        role === 'trim'
      ) {
        skipsShadowCast = true;
      }
      obj.material = getClonedMaterial(obj.material, role);
    }

    // Skip shadow casting on transparent lenses, glass, and cabin interior meshes to cut GPU cost
    obj.castShadow = !skipsShadowCast;
    obj.receiveShadow = true;

    if (meshHasHeadlight) rawHeadlightMeshes.push(obj);
    if (meshHasFogLight) rawFogLightMeshes.push(obj);
    if (/^rim_(fl|fr|rl|rr)|^gum61|^gum67/i.test(obj.name)) {
      rawWheelMeshes.push(obj);
    }
    // Capture BMW factory exhaust pipes (brongL & brongR)
    const cleanName = obj.name.toLowerCase();
    if (cleanName === 'brongl') factoryExhaustL = obj;
    if (cleanName === 'brongr') factoryExhaustR = obj;
  });

  // Create exact X-mirrored pair for genuine BMW M-Performance QUAD exhaust (no fake floating cylinders!)
  let mirroredRightGroup: THREE.Group | null = null;
  if (factoryExhaustL || factoryExhaustR) {
    const mirror = new THREE.Group();
    mirror.name = 'BMW_Exhaust_Quad_Mirror';
    const addMirrored = (src: THREE.Mesh | null) => {
      if (!src || !src.parent) return;
      const clone = src.clone(true);
      clone.name = `${src.name}_quad_mirror`;
      clone.position.copy(src.position);
      clone.position.x = -src.position.x;
      clone.scale.x = -Math.abs(src.scale.x);
      // Mirroring with negative scale inverts triangle winding; DoubleSide keeps normals visible
      if (clone.material instanceof THREE.Material) {
        const doubleMat = clone.material.clone();
        doubleMat.side = THREE.DoubleSide;
        clone.material = doubleMat;
        allClonedMaterials.push(doubleMat);
        materialsByRole.chrome.push(doubleMat);
      }
      mirror.add(clone);
      src.parent.add(mirror);
    };
    addMirrored(factoryExhaustL);
    addMirrored(factoryExhaustR);
    mirror.visible = false;
    mirroredRightGroup = mirror;
  }

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const rotateY = size.x > size.z ? Math.PI / 2 : 0;
  const maxHorizontal = Math.max(size.x, size.z);
  const scale = maxHorizontal > 0.0001 ? TARGET_CAR_LENGTH / maxHorizontal : 1;

  const offset = new THREE.Vector3(-center.x, -box.min.y, -center.z);
  if (rotateY !== 0) {
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotateY);
  }
  offset.multiplyScalar(scale);

  const toNormalized = (v: THREE.Vector3): [number, number, number] => {
    const p = v.clone().sub(center);
    p.y += center.y - box.min.y;
    if (rotateY !== 0) p.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotateY);
    p.multiplyScalar(scale);
    return [p.x, p.y, p.z];
  };

  const lensPositions: Array<[number, number, number]> = rawHeadlightMeshes.map((mesh) => {
    const lc = new THREE.Vector3();
    new THREE.Box3().setFromObject(mesh).getCenter(lc);
    return toNormalized(lc);
  });

  const fogLensPositions: Array<[number, number, number]> = rawFogLightMeshes.map((mesh) => {
    const fc = new THREE.Vector3();
    new THREE.Box3().setFromObject(mesh).getCenter(fc);
    return toNormalized(fc);
  });

  const wheelPositions: Array<[number, number, number]> = rawWheelMeshes
    .map((mesh) => {
      const wc = new THREE.Vector3();
      new THREE.Box3().setFromObject(mesh).getCenter(wc);
      return toNormalized(wc);
    })
    .slice(0, 4);

  const avgZ =
    lensPositions.length > 0
      ? lensPositions.reduce((acc, p) => acc + p[2], 0) / lensPositions.length
      : 2.0;
  const forwardSignZ: 1 | -1 = avgZ >= 0 ? 1 : -1;

  const scaledW = (rotateY !== 0 ? size.z : size.x) * scale;
  const scaledL = (rotateY !== 0 ? size.x : size.z) * scale;
  const scaledH = size.y * scale;

  return {
    root,
    scale,
    position: [offset.x, offset.y, offset.z],
    rotationY: rotateY,
    carWidth: scaledW,
    carLength: scaledL,
    carHeight: scaledH,
    materialsByRole,
    allClonedMaterials,
    lensPositions:
      lensPositions.length > 0
        ? lensPositions
        : [
            [0.64, 0.68, forwardSignZ * 2.05],
            [-0.64, 0.68, forwardSignZ * 2.05],
          ],
    fogLensPositions,
    wheelPositions:
      wheelPositions.length === 4
        ? wheelPositions
        : [
            [0.78, 0.34, 1.32],
            [-0.78, 0.34, 1.32],
            [0.78, 0.34, -1.32],
            [-0.78, 0.34, -1.32],
          ],
    forwardSignZ,
    factoryExhausts: {
      left: factoryExhaustL,
      right: factoryExhaustR,
      mirroredRightGroup,
    },
  };
}

function GLBCar({
  modelUrl,
  materialMap,
  paintColor,
  metalness,
  roughness,
  clearcoat,
  clearcoatRoughness,
  wheelVariant,
  rimColor,
  caliperColor,
  seatColor,
  interiorRoughness,
  windowTint = 0.45,
  rideHeight = 0,
  lightsOn = true,
  headlightColor = '#e8f4ff',
  headlightIntensity = 2.8,
  headlightBeam = true,
  fogLightsOn = true,
  smokedLights = false,
  twoToneRoof = false,
  chromeDelete = 'chrome',
  tireTexture = 'street',
  frontLip = false,
  sideSkirts = false,
  rearDiffuser = false,
  spoilerStyle = 'none',
  exhaustStyle = 'dual',
  dashTrim = 'piano-black',
  seatMaterial = 'leather',
  steeringStyle = 'standard',
  seatbeltHex = '#17191e',
  ambientInteriorEnabled = true,
  ambientInteriorColor = '#3AA09A',
  isLightStudio,
}: CarMaterialProps & {
  modelUrl: string;
  materialMap?: MaterialMap;
  twoToneRoof?: boolean;
  chromeDelete?: ChromeTrimStyle;
  tireTexture?: TireTextureStyle;
  frontLip?: boolean;
  sideSkirts?: boolean;
  rearDiffuser?: boolean;
  spoilerStyle?: SpoilerStyle;
  exhaustStyle?: ExhaustStyle;
  dashTrim?: DashTrimStyle;
  seatMaterial?: SeatMaterialStyle;
  steeringStyle?: SteeringStyle;
  seatbeltHex?: string;
  ambientInteriorEnabled?: boolean;
  ambientInteriorColor?: string;
  fogLightsOn?: boolean;
  smokedLights?: boolean;
}) {
  const gltf = useGLTF(modelUrl, DRACO_DECODER_PATH);
  const normalized = useMemo(
    () => buildNormalizedGLB(gltf.scene, materialMap),
    [gltf.scene, materialMap]
  );

  const beamTexture = useMemo(() => createBeamConeTexture(), []);
  const haloTexture = useMemo(() => createLampHaloTexture(), []);
  const carbonTex = useMemo(() => getCarbonTexture(), []);
  const brushedTex = useMemo(() => getBrushedAluminumTexture(), []);
  const woodTex = useMemo(() => getWoodVeneerTexture(), []);

  const groupRef = useRef<THREE.Group>(null);
  const beamMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const haloMatsRef = useRef<Array<THREE.SpriteMaterial | null>>([]);
  const fogHaloMatsRef = useRef<Array<THREE.SpriteMaterial | null>>([]);
  const targetPaintRef = useRef(new THREE.Color(paintColor));
  const targetRimRef = useRef(new THREE.Color(rimColor));
  const targetCaliperRef = useRef(new THREE.Color(caliperColor));
  const targetSeatRef = useRef(new THREE.Color(seatColor));
  const targetHeadlightColorRef = useRef(
    new THREE.Color(lightsOn ? headlightColor : '#1c2128')
  );
  const targetHeadlightEmissiveColorRef = useRef(new THREE.Color(headlightColor));
  const fogActiveRef = useRef(fogLightsOn);
  const fogOffColorRef = useRef(new THREE.Color(smokedLights ? '#0b0d11' : '#1c2128'));
  const blackEmissiveRef = useRef(new THREE.Color('#000000'));

  const smokeFactor = smokedLights ? 0.58 : 1;
  const seatRoughVal =
    seatMaterial === 'alcantara' ? 0.94 : seatMaterial === 'contrast-stitch' ? 0.62 : interiorRoughness;

  const targetFinishRef = useRef({
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness,
    interiorRoughness: seatRoughVal,
    windowOpacity: Math.max(0.2, Math.min(0.95, 0.2 + windowTint * 0.74)),
    headlightOpacity: lightsOn ? (smokedLights ? 0.68 : 0.84) : smokedLights ? 0.52 : 0.22,
    headlightEmissive: lightsOn
      ? (isLightStudio ? headlightIntensity * 0.55 : headlightIntensity) * smokeFactor
      : 0,
    fogOpacity: fogLightsOn ? (smokedLights ? 0.68 : 0.88) : smokedLights ? 0.52 : 0.22,
    fogEmissive: fogLightsOn
      ? (isLightStudio ? headlightIntensity * 0.55 : headlightIntensity * 0.95) * smokeFactor
      : 0,
    fogHaloOpacity: fogLightsOn
      ? (isLightStudio ? 0.16 : Math.min(0.62, headlightIntensity * 0.18)) * smokeFactor
      : 0,
    taillightOpacity: lightsOn ? (smokedLights ? 0.76 : 0.88) : smokedLights ? 0.56 : 0.42,
    taillightEmissive: lightsOn ? (isLightStudio ? 1.1 : 1.9) * smokeFactor : 0,
    beamOpacity:
      lightsOn && headlightBeam
        ? (isLightStudio ? 0.12 : Math.min(0.45, headlightIntensity * 0.11)) * smokeFactor
        : 0,
    haloOpacity: lightsOn
      ? (isLightStudio ? 0.18 : Math.min(0.68, headlightIntensity * 0.2)) * smokeFactor
      : 0,
  });

  useEffect(() => {
    return () => {
      normalized.allClonedMaterials.forEach((mat) => mat.dispose());
      beamTexture?.dispose();
      haloTexture?.dispose();
    };
  }, [normalized, beamTexture, haloTexture]);

  // Apply Chrome Delete, Tire Texture, Dash Trim & Smoke Lens Updates
  useEffect(() => {
    normalized.materialsByRole.chrome.forEach((mat) => {
      if (!(mat instanceof THREE.MeshPhysicalMaterial)) return;
      if (chromeDelete === 'chrome') {
        mat.map = null;
        mat.color.set('#d4dae2');
        mat.metalness = 0.98;
        mat.roughness = 0.14;
        mat.clearcoat = 0.9;
      } else if (chromeDelete === 'gloss-black') {
        mat.map = null;
        mat.color.set('#0e1014');
        mat.metalness = 0.35;
        mat.roughness = 0.1;
        mat.clearcoat = 1.0;
      } else {
        mat.map = carbonTex;
        mat.color.set('#2b303a');
        mat.metalness = 0.32;
        mat.roughness = 0.32;
        mat.clearcoat = 0.75;
      }
      mat.needsUpdate = true;
    });

    normalized.materialsByRole.tire.forEach((mat) => {
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;
      if (tireTexture === 'street') {
        mat.color.set('#181a1f');
        mat.roughness = 0.86;
        mat.metalness = 0.06;
      } else if (tireTexture === 'semi-slick') {
        mat.color.set('#121316');
        mat.roughness = 0.97;
        mat.metalness = 0.02;
      } else {
        mat.color.set('#0e1014');
        mat.roughness = 0.36;
        mat.metalness = 0.18;
      }
    });

    normalized.materialsByRole.trim.forEach((mat) => {
      if (!(mat instanceof THREE.MeshPhysicalMaterial)) return;
      if (dashTrim === 'piano-black') {
        mat.map = null;
        mat.color.set('#0b0d11');
        mat.metalness = 0.3;
        mat.roughness = 0.08;
        mat.clearcoat = 1.0;
      } else if (dashTrim === 'brushed-aluminum') {
        mat.map = brushedTex;
        mat.color.set('#cbd2da');
        mat.metalness = 0.88;
        mat.roughness = 0.3;
        mat.clearcoat = 0.4;
      } else if (dashTrim === 'carbon') {
        mat.map = carbonTex;
        mat.color.set('#2e333d');
        mat.metalness = 0.32;
        mat.roughness = 0.34;
        mat.clearcoat = 0.72;
      } else {
        mat.map = woodTex;
        mat.color.set('#a36e48');
        mat.metalness = 0.08;
        mat.roughness = 0.36;
        mat.clearcoat = 0.8;
      }
      mat.needsUpdate = true;
    });

    normalized.materialsByRole.taillight.forEach((mat) => {
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.color.set(
          lightsOn
            ? smokedLights
              ? '#4a1118'
              : '#b91c1c'
            : smokedLights
            ? '#1b0b0e'
            : '#6e1118'
        );
      }
    });
  }, [normalized, chromeDelete, tireTexture, dashTrim, smokedLights, lightsOn, carbonTex, brushedTex, woodTex]);

  useEffect(() => {
    targetPaintRef.current.set(paintColor);
    targetRimRef.current.set(rimColor);
    targetCaliperRef.current.set(caliperColor);
    targetSeatRef.current.set(seatColor);
    targetHeadlightEmissiveColorRef.current.set(headlightColor);
    // When OFF: clear dark glass revealing BMW twin projectors inside!
    targetHeadlightColorRef.current.set(
      lightsOn ? headlightColor : smokedLights ? '#0b0d11' : '#1c2128'
    );
    fogActiveRef.current = fogLightsOn;
    fogOffColorRef.current.set(smokedLights ? '#0b0d11' : '#1c2128');

    targetFinishRef.current = {
      metalness,
      roughness,
      clearcoat,
      clearcoatRoughness,
      interiorRoughness: seatRoughVal,
      windowOpacity: Math.max(0.2, Math.min(0.95, 0.2 + windowTint * 0.74)),
      headlightOpacity: lightsOn ? (smokedLights ? 0.68 : 0.84) : smokedLights ? 0.52 : 0.22,
      headlightEmissive: lightsOn
        ? (isLightStudio ? headlightIntensity * 0.55 : headlightIntensity) * smokeFactor
        : 0,
      fogOpacity: fogLightsOn ? (smokedLights ? 0.68 : 0.88) : smokedLights ? 0.52 : 0.22,
      fogEmissive: fogLightsOn
        ? (isLightStudio ? headlightIntensity * 0.55 : headlightIntensity * 0.95) * smokeFactor
        : 0,
      fogHaloOpacity: fogLightsOn
        ? (isLightStudio ? 0.16 : Math.min(0.62, headlightIntensity * 0.18)) * smokeFactor
        : 0,
      taillightOpacity: lightsOn ? (smokedLights ? 0.76 : 0.88) : smokedLights ? 0.56 : 0.42,
      taillightEmissive: lightsOn ? (isLightStudio ? 1.1 : 1.9) * smokeFactor : 0,
      beamOpacity:
        lightsOn && headlightBeam
          ? (isLightStudio ? 0.12 : Math.min(0.45, headlightIntensity * 0.11)) * smokeFactor
          : 0,
      haloOpacity: lightsOn
        ? (isLightStudio ? 0.18 : Math.min(0.68, headlightIntensity * 0.2)) * smokeFactor
        : 0,
    };

    // Toggle REAL BMW factory exhaust tips (brongL / brongR + mirrored quad pair)
    const { left, right, mirroredRightGroup } = normalized.factoryExhausts;
    if (left) left.visible = true;
    if (right) right.visible = exhaustStyle !== 'single';
    if (mirroredRightGroup) mirroredRightGroup.visible = exhaustStyle === 'quad';

    normalized.root.traverse((obj) => {
      if (/^Rim_(FL|FR|RL|RR)_/.test(obj.name)) {
        const matchedVariant = WHEEL_VARIANTS.find((variant) => obj.name.includes(variant));
        if (matchedVariant) {
          obj.visible = matchedVariant === wheelVariant;
        }
      }
    });
  }, [
    normalized,
    exhaustStyle,
    paintColor,
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness,
    wheelVariant,
    rimColor,
    caliperColor,
    seatColor,
    seatRoughVal,
    windowTint,
    lightsOn,
    headlightColor,
    headlightIntensity,
    headlightBeam,
    fogLightsOn,
    smokedLights,
    smokeFactor,
    isLightStudio,
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(1, delta * 10);
    const finishDt = Math.min(1, delta * 7);
    const t = targetFinishRef.current;

    if (groupRef.current) {
      const baseY = Math.max(-0.04, normalized.position[1] + rideHeight);
      groupRef.current.position.y =
        baseY + Math.sin(state.clock.elapsedTime * 1.15) * 0.004;
    }

    normalized.materialsByRole.paint.forEach((mat) => {
      if (mat instanceof THREE.MeshPhysicalMaterial) {
        if (
          Math.abs(mat.color.r - targetPaintRef.current.r) > 0.001 ||
          Math.abs(mat.color.g - targetPaintRef.current.g) > 0.001 ||
          Math.abs(mat.color.b - targetPaintRef.current.b) > 0.001
        ) {
          mat.color.lerp(targetPaintRef.current, dt);
        }
        if (Math.abs(mat.metalness - t.metalness) > 0.001) {
          mat.metalness = THREE.MathUtils.lerp(mat.metalness, t.metalness, finishDt);
        }
        if (Math.abs(mat.roughness - t.roughness) > 0.001) {
          mat.roughness = THREE.MathUtils.lerp(mat.roughness, t.roughness, finishDt);
        }
        if (Math.abs(mat.clearcoat - t.clearcoat) > 0.001) {
          mat.clearcoat = THREE.MathUtils.lerp(mat.clearcoat, t.clearcoat, finishDt);
        }
        if (Math.abs(mat.clearcoatRoughness - t.clearcoatRoughness) > 0.001) {
          mat.clearcoatRoughness = THREE.MathUtils.lerp(
            mat.clearcoatRoughness,
            t.clearcoatRoughness,
            finishDt
          );
        }
      }
    });

    normalized.materialsByRole.rim.forEach((mat) => {
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.color.lerp(targetRimRef.current, dt);
      }
    });

    normalized.materialsByRole.caliper.forEach((mat) => {
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.color.lerp(targetCaliperRef.current, dt);
      }
    });

    normalized.materialsByRole.seat.forEach((mat) => {
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.color.lerp(targetSeatRef.current, dt);
        mat.roughness = THREE.MathUtils.lerp(mat.roughness, t.interiorRoughness, finishDt);
      }
    });

    normalized.materialsByRole.glass.forEach((mat) => {
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, t.windowOpacity, finishDt);
      }
    });

    normalized.materialsByRole.headlight.forEach((mat) => {
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.color.lerp(targetHeadlightColorRef.current, dt);
        mat.emissive.lerp(targetHeadlightEmissiveColorRef.current, dt);
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, t.headlightOpacity, finishDt);
        mat.emissiveIntensity = THREE.MathUtils.lerp(
          mat.emissiveIntensity,
          t.headlightEmissive,
          finishDt
        );
      }
    });

    normalized.materialsByRole.foglight.forEach((mat) => {
      if (mat instanceof THREE.MeshStandardMaterial) {
        const isFogOn = fogActiveRef.current;
        mat.color.lerp(
          isFogOn ? targetHeadlightEmissiveColorRef.current : fogOffColorRef.current,
          dt
        );
        mat.emissive.lerp(
          isFogOn ? targetHeadlightEmissiveColorRef.current : blackEmissiveRef.current,
          dt
        );
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, t.fogOpacity, finishDt);
        mat.emissiveIntensity = THREE.MathUtils.lerp(
          mat.emissiveIntensity,
          t.fogEmissive,
          finishDt
        );
      }
    });

    normalized.materialsByRole.taillight.forEach((mat) => {
      if (mat instanceof THREE.MeshStandardMaterial) {
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, t.taillightOpacity, finishDt);
        mat.emissiveIntensity = THREE.MathUtils.lerp(
          mat.emissiveIntensity,
          t.taillightEmissive,
          finishDt
        );
      }
    });

    if (beamMatRef.current) {
      beamMatRef.current.color.lerp(targetHeadlightColorRef.current, dt);
      beamMatRef.current.opacity = THREE.MathUtils.lerp(
        beamMatRef.current.opacity,
        t.beamOpacity,
        finishDt
      );
    }

    haloMatsRef.current.forEach((sMat) => {
      if (sMat) {
        sMat.color.lerp(targetHeadlightColorRef.current, dt);
        sMat.opacity = THREE.MathUtils.lerp(sMat.opacity, t.haloOpacity, finishDt);
      }
    });

    fogHaloMatsRef.current.forEach((sMat) => {
      if (sMat) {
        sMat.color.lerp(targetHeadlightEmissiveColorRef.current, dt);
        sMat.opacity = THREE.MathUtils.lerp(sMat.opacity, t.fogHaloOpacity, finishDt);
      }
    });
  });

  const yPosition = Math.max(-0.04, normalized.position[1] + rideHeight);
  const { lensPositions, fogLensPositions, forwardSignZ } = normalized;
  const frontZ = lensPositions.reduce(
    (m, p) => (forwardSignZ > 0 ? Math.max(m, p[2]) : Math.min(m, p[2])),
    forwardSignZ * 1.9
  );

  return (
    <>
      <group
        ref={groupRef}
        position={[normalized.position[0], yPosition, normalized.position[2]]}
        rotation={[0, normalized.rotationY, 0]}
        scale={normalized.scale}
      >
        <primitive object={normalized.root} />
      </group>

      {/* Factory-fit BMW Aero Body Kit, Two-Tone Roof, Exhaust, Calipers & Cabin Add-ons */}
      <CarAddons
        forwardSignZ={forwardSignZ}
        carWidth={normalized.carWidth}
        carLength={normalized.carLength}
        carHeight={normalized.carHeight}
        wheelPositions={normalized.wheelPositions}
        rideHeight={rideHeight}
        twoToneRoof={twoToneRoof}
        frontLip={frontLip}
        sideSkirts={sideSkirts}
        rearDiffuser={rearDiffuser}
        spoilerStyle={spoilerStyle}
        exhaustStyle={exhaustStyle}
        hasFactoryExhaust={Boolean(
          normalized.factoryExhausts.left || normalized.factoryExhausts.right
        )}
        caliperColor={caliperColor}
        ambientInteriorEnabled={ambientInteriorEnabled}
        ambientInteriorColor={ambientInteriorColor}
        seatbeltHex={seatbeltHex}
        steeringStyle={steeringStyle}
        lightsOn={lightsOn}
        isLightStudio={Boolean(isLightStudio)}
      />

      {haloTexture &&
        lensPositions.slice(0, 4).map(([lx, ly, lz], i) => (
          <sprite
            key={i}
            position={[lx, ly + rideHeight, lz + forwardSignZ * 0.08]}
            scale={[0.58, 0.36, 1]}
          >
            <spriteMaterial
              ref={(el) => {
                haloMatsRef.current[i] = el;
              }}
              map={haloTexture}
              color={headlightColor}
              transparent
              opacity={lightsOn ? 0.5 : 0}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
        ))}

      {/* Subtle Soft Fog Light Halos (auto-aligned to BMW glass03 & glass04!) */}
      {haloTexture &&
        fogLensPositions.map(([fx, fy, fz], i) => (
          <sprite
            key={`fog-${i}`}
            position={[fx, fy + rideHeight, fz + forwardSignZ * 0.05]}
            scale={[0.32, 0.32, 1]}
          >
            <spriteMaterial
              ref={(el) => {
                fogHaloMatsRef.current[i] = el;
              }}
              map={haloTexture}
              color={headlightColor}
              transparent
              opacity={fogLightsOn ? 0.5 : 0}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
        ))}

      {beamTexture && (
        <mesh
          rotation={[-Math.PI / 2, 0, forwardSignZ > 0 ? Math.PI : 0]}
          position={[0, 0.012, frontZ + forwardSignZ * 2.15]}
        >
          <planeGeometry args={[3.4, 4.3]} />
          <meshBasicMaterial
            ref={beamMatRef}
            map={beamTexture}
            color={headlightColor}
            transparent
            opacity={lightsOn && headlightBeam ? 0.28 : 0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class GLBErrorBoundary extends Component<
  {
    fallback: ReactNode;
    resetKey: string;
    onError?: (message: string) => void;
    children: ReactNode;
  },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    this.props.onError?.(
      error.message || 'Could not load GLB model. Showing procedural fallback.'
    );
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function CarModel({
  modelSource,
  modelUrl,
  materialMap,
  onGlbError,
  ...materialProps
}: CarModelProps) {
  const prevUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const prevUrl = prevUrlRef.current;
    if (prevUrl && prevUrl !== modelUrl) {
      try {
        useGLTF.clear(prevUrl);
      } catch {
        // Ignore clear errors for uncached or revoked blob URLs
      }
    }
    prevUrlRef.current = modelUrl || null;
  }, [modelUrl]);

  useEffect(() => {
    return () => {
      const current = prevUrlRef.current;
      if (current && current.startsWith('blob:')) {
        try {
          useGLTF.clear(current);
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const proceduralFallback = <ProceduralCar {...materialProps} />;

  if (modelSource !== 'glb' || !modelUrl) {
    return proceduralFallback;
  }

  return (
    <GLBErrorBoundary
      resetKey={`${modelUrl}-${modelSource}`}
      onError={onGlbError}
      fallback={proceduralFallback}
    >
      <Suspense fallback={proceduralFallback}>
        <GLBCar modelUrl={modelUrl} materialMap={materialMap} {...materialProps} />
      </Suspense>
    </GLBErrorBoundary>
  );
}
