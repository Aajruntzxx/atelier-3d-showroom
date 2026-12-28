'use client';

import { useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useConfiguratorStore, getActiveOptionByCategory } from '@/store/useConfiguratorStore';
import { CarModel } from './CarModel';
import { CarHotspots } from './CarHotspots';
import { CameraRig } from './CameraRig';
import { ShowroomEnvironment } from './ShowroomEnvironment';
import type { WheelVariant } from '@/types/configurator';

function ScreenshotBridge({ bgTop, bgBottom }: { bgTop: string; bgBottom: string }) {
  const { gl, scene, camera } = useThree();
  const registerScreenshotFn = useConfiguratorStore((s) => s.registerScreenshotFn);

  useEffect(() => {
    const capture = () => {
      try {
        gl.render(scene, camera);
        const src = gl.domElement;
        const w = src.width;
        const h = src.height;
        if (w <= 0 || h <= 0) return src.toDataURL('image/png', 1.0);

        const out = document.createElement('canvas');
        out.width = w;
        out.height = h;
        const ctx = out.getContext('2d');
        if (!ctx) return src.toDataURL('image/png', 1.0);

        // Composite active studio radial gradient behind transparent WebGL canvas
        const grad = ctx.createRadialGradient(
          w * 0.5,
          h * 0.44,
          Math.min(w, h) * 0.05,
          w * 0.5,
          h * 0.44,
          Math.max(w, h) * 0.8
        );
        grad.addColorStop(0, bgBottom);
        grad.addColorStop(1, bgTop);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Draw rendered 3D showroom layer on top
        ctx.drawImage(src, 0, 0, w, h);
        return out.toDataURL('image/png', 1.0);
      } catch {
        return null;
      }
    };
    registerScreenshotFn(capture);
    return () => registerScreenshotFn(null);
  }, [gl, scene, camera, registerScreenshotFn, bgTop, bgBottom]);

  return null;
}

/** Refined Klaten Heritage Showroom Backdrop (architectural ribs, mandala arcs, Merapi & Candi Plaosan) */
function StudioBackdropArt({
  isLight,
  isSunset,
  brand,
  year,
  headline,
  subline,
  isPanelCollapsed,
}: {
  isLight: boolean;
  isSunset: boolean;
  brand: string;
  year: number;
  headline: string;
  subline: string;
  isPanelCollapsed: boolean;
}) {
  const stroke = isLight ? '#121417' : '#F2EFE9';
  const accentStroke = '#C96846';
  const umbulStroke = '#3AA09A';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 select-none overflow-hidden transition-all duration-500 ${
        isPanelCollapsed ? '' : 'lg:pr-[372px]'
      }`}
    >
      {/* Subtle overhead showroom soft-cone light ray */}
      <div
        className="absolute left-1/2 top-0 h-[72%] w-[78%] -translate-x-1/2"
        style={{
          background: isLight
            ? 'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.12) 0%, transparent 65%)'
            : isSunset
            ? 'radial-gradient(ellipse at 50% 10%, rgba(201,104,70,0.16) 0%, transparent 65%)'
            : 'radial-gradient(ellipse at 50% 0%, rgba(242,239,233,0.065) 0%, transparent 65%)',
        }}
      />

      {/* Corner ambient Klaten accent glow halos (zero GPU cost) */}
      <div
        className="absolute -left-24 bottom-10 h-72 w-72 rounded-full blur-3xl"
        style={{
          background: isLight
            ? 'rgba(58,160,154,0.08)'
            : 'rgba(58,160,154,0.075)',
        }}
      />
      <div
        className="absolute -right-20 top-12 h-64 w-64 rounded-full blur-3xl"
        style={{
          background: isLight
            ? 'rgba(201,104,70,0.07)'
            : isSunset
            ? 'rgba(201,104,70,0.16)'
            : 'rgba(201,104,70,0.07)',
        }}
      />

      {/* Subtle architectural vertical stone slat ribs */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: isLight
            ? 'repeating-linear-gradient(90deg, rgba(18,20,23,0.03) 0px, rgba(18,20,23,0.03) 1px, transparent 1px, transparent 64px)'
            : 'repeating-linear-gradient(90deg, rgba(242,239,233,0.028) 0px, rgba(242,239,233,0.028) 1px, transparent 1px, transparent 64px)',
          maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.15) 65%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.15) 65%, transparent 100%)',
        }}
      />

      {/* Centered Editorial Title (NEVER clipped — responsive clamp + wrapped safely) */}
      <div className="relative flex h-full flex-col items-center justify-start px-6 pt-20 text-center sm:pt-[4.75rem]">
        <div className="mb-2 flex items-center gap-3">
          <span
            className="h-px w-8 sm:w-12"
            style={{ backgroundColor: isLight ? 'rgba(18,20,23,0.18)' : 'rgba(242,239,233,0.18)' }}
          />
          <span
            className={`text-[9px] font-semibold uppercase tracking-[0.34em] sm:text-[10px] ${
              isLight ? 'text-[#121417]/40' : 'text-[#F2EFE9]/35'
            }`}
          >
            {brand} · {year} · Klaten Atelier
          </span>
          <span
            className="h-px w-8 sm:w-12"
            style={{ backgroundColor: isLight ? 'rgba(18,20,23,0.18)' : 'rgba(242,239,233,0.18)' }}
          />
        </div>

        <h2
          className={`font-display max-w-full font-bold uppercase leading-[1.02] tracking-[0.12em] transition-colors duration-300 ${
            isLight ? 'text-[#121417]/[0.11]' : 'text-[#F2EFE9]/[0.085]'
          }`}
          style={{ fontSize: 'clamp(1.75rem, 4.4vw, 4.25rem)' }}
        >
          {headline}
        </h2>

        {subline && (
          <p
            className={`font-display mt-1 font-medium uppercase tracking-[0.42em] transition-colors duration-300 ${
              isLight ? 'text-[#121417]/[0.14]' : 'text-[#F2EFE9]/[0.1]'
            }`}
            style={{ fontSize: 'clamp(0.7rem, 1.15vw, 1.05rem)' }}
          >
            {subline}
          </p>
        )}

        {/* Architectural Mandala Arc + Merapi Horizon + Candi Plaosan Twin-Temple Silhouette */}
        <svg
          viewBox="0 0 1000 320"
          fill="none"
          className="mt-1 h-auto w-[min(860px,92vw)]"
        >
          {/* Concentric Showroom Halo Arcs */}
          <circle
            cx="500"
            cy="255"
            r="225"
            stroke={stroke}
            strokeOpacity={isLight ? 0.09 : 0.06}
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <circle
            cx="500"
            cy="255"
            r="175"
            stroke={accentStroke}
            strokeOpacity={isLight ? 0.16 : 0.12}
            strokeWidth="1"
          />
          <circle
            cx="500"
            cy="255"
            r="128"
            stroke={umbulStroke}
            strokeOpacity={isLight ? 0.14 : 0.1}
            strokeWidth="0.9"
          />

          {/* Subtle Mount Merapi distant silhouette */}
          <path
            d="M40 255 L220 232 L345 198 L445 128 L500 94 L558 130 L660 202 L795 234 L960 255"
            stroke={stroke}
            strokeOpacity={isLight ? 0.1 : 0.065}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />

          {/* Left Temple Silhouette (Candi Plaosan Utara) */}
          <path
            d="M170 255 L170 218 L196 218 L196 202 L212 202 L212 188 L228 188 L228 172 L242 172 L242 154 L250 154 L250 140 L254 130 L258 140 L258 154 L266 154 L266 172 L280 172 L280 188 L296 188 L296 202 L312 202 L312 218 L338 218 L338 255"
            stroke={stroke}
            strokeOpacity={isLight ? 0.12 : 0.08}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />

          {/* Right Temple Silhouette (Candi Plaosan Selatan) */}
          <path
            d="M662 255 L662 218 L688 218 L688 202 L704 202 L704 188 L720 188 L720 172 L734 172 L734 154 L742 154 L742 140 L746 130 L750 140 L750 154 L758 154 L758 172 L772 172 L772 188 L788 188 L788 202 L804 202 L804 218 L830 218 L830 255"
            stroke={stroke}
            strokeOpacity={isLight ? 0.12 : 0.08}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />

          {/* Minimalist Horizontal Plinth Line & Framing Diamonds */}
          <line
            x1="40"
            y1="255"
            x2="960"
            y2="255"
            stroke={stroke}
            strokeOpacity={isLight ? 0.12 : 0.075}
            strokeWidth="1"
          />
          <polygon
            points="500,248 506,255 500,262 494,255"
            fill={accentStroke}
            fillOpacity={0.35}
          />
          <circle cx="354" cy="255" r="2.5" fill={umbulStroke} fillOpacity={0.4} />
          <circle cx="646" cy="255" r="2.5" fill={umbulStroke} fillOpacity={0.4} />
        </svg>
      </div>

      {/* Subtle architectural corner frame ticks */}
      <div
        className={`absolute bottom-24 left-6 hidden flex-col gap-1 text-[9px] font-medium uppercase tracking-[0.28em] sm:flex ${
          isLight ? 'text-[#121417]/30' : 'text-[#F2EFE9]/25'
        }`}
      >
        <span>7°42&apos;S · 110°36&apos;E</span>
        <span className="h-px w-10 bg-current opacity-50" />
        <span>ANDESIT · BAYAT · UMBUL</span>
      </div>
    </div>
  );
}

function CinematicLoadingOverlay({
  brand,
  vehicleName,
}: {
  brand: string;
  vehicleName: string;
}) {
  const { active, progress } = useProgress();
  const [mounted, setMounted] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!active) {
      setFading(true);
      const timeout = window.setTimeout(() => setMounted(false), 600);
      return () => window.clearTimeout(timeout);
    }
    setMounted(true);
    setFading(false);
  }, [active]);

  if (!mounted) return null;

  const pct = Math.min(100, Math.max(progress > 0 ? Math.round(progress) : 10, 0));

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#121417] text-[#F2EFE9] transition-opacity duration-500 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="w-72 max-w-[82vw] space-y-5 text-center">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#9A9DA0]">
            {brand} · Klaten Heritage
          </p>
          <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-tight text-[#F2EFE9]">
            {vehicleName}
          </h2>
        </div>

        <div className="space-y-2">
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-[#C96846] transition-all duration-300 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-[#9A9DA0]">
            <span>Menyiapkan Showroom</span>
            <span className="font-mono text-[#F2EFE9]">{pct}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Scene() {
  const vehicles = useConfiguratorStore((s) => s.vehicles);
  const options = useConfiguratorStore((s) => s.options);
  const activeVehicleId = useConfiguratorStore((s) => s.activeVehicleId);
  const selectedOptions = useConfiguratorStore((s) => s.selectedOptions);
  const customLab = useConfiguratorStore((s) => s.customLab);
  const graphicsQuality = useConfiguratorStore((s) => s.graphicsQuality);
  const cameraPreset = useConfiguratorStore((s) => s.cameraPreset);
  const cameraTrigger = useConfiguratorStore((s) => s.cameraTrigger);
  const customCameraFocus = useConfiguratorStore((s) => s.customCameraFocus);
  const lightsOn = useConfiguratorStore((s) => s.lightsOn);
  const autoRotate = useConfiguratorStore((s) => s.autoRotate);
  const setAutoRotate = useConfiguratorStore((s) => s.setAutoRotate);
  const markInteracted = useConfiguratorStore((s) => s.markInteracted);
  const isPanelCollapsed = useConfiguratorStore((s) => s.isPanelCollapsed);
  const modelSource = useConfiguratorStore((s) => s.modelSource);
  const customModelUrl = useConfiguratorStore((s) => s.customModelUrl);
  const uploadedModelName = useConfiguratorStore((s) => s.uploadedModelName);
  const setGlbError = useConfiguratorStore((s) => s.setGlbError);
  const showToast = useConfiguratorStore((s) => s.showToast);

  const activeVehicle = vehicles.find((v) => v.id === activeVehicleId) ?? vehicles[0];
  const paintOpt = getActiveOptionByCategory(options, selectedOptions, 'paint');
  const finishOpt = getActiveOptionByCategory(options, selectedOptions, 'finish');
  const wheelOpt = getActiveOptionByCategory(options, selectedOptions, 'wheel');
  const caliperOpt = getActiveOptionByCategory(options, selectedOptions, 'caliper');
  const seatOpt = getActiveOptionByCategory(options, selectedOptions, 'interior_seat');
  const studioOpt = getActiveOptionByCategory(options, selectedOptions, 'studio');

  const lightingMeta = studioOpt?.metadata ?? {};
  const isLight = lightingMeta.theme === 'light';
  const lightingKey = studioOpt?.code ?? 'dark-studio';
  const isSunset = lightingKey === 'sunset-loft';
  const bgTop = lightingMeta.bgTop ?? '#08090c';
  const bgBottom = lightingMeta.bgBottom ?? '#14171c';

  const rawModelUrl = customModelUrl || activeVehicle?.model_url || '';
  const resolvedModelUrl = rawModelUrl.includes('YOUR_PROJECT_REF') ? '' : rawModelUrl;

  const handleGlbError = (message: string) => {
    setGlbError(message);
    showToast('Model .glb dari Supabase belum tersedia — menampilkan fallback 3D', 'info');
  };

  const resolvedPaintColor = customLab.paintHex ?? paintOpt?.metadata.hex ?? '#ebe8e1';
  const resolvedMetalness = customLab.metalness ?? finishOpt?.metadata.metalness ?? 0.08;
  const resolvedRoughness = customLab.roughness ?? finishOpt?.metadata.roughness ?? 0.14;
  const resolvedClearcoat = customLab.clearcoat ?? finishOpt?.metadata.clearcoat ?? 0.92;
  const resolvedRimColor = customLab.rimHex ?? wheelOpt?.metadata.rimColor ?? '#14171c';
  const resolvedCaliperColor =
    customLab.caliperHex ?? caliperOpt?.metadata.hex ?? wheelOpt?.metadata.caliperColor ?? '#d92626';
  const resolvedSeatColor =
    customLab.seatHex ?? seatOpt?.metadata.seatColor ?? seatOpt?.metadata.hex ?? '#1e2128';

  const shadowKey = `${activeVehicleId}-${modelSource}-${resolvedModelUrl}-${graphicsQuality}-${lightingKey}`;

  // Smart two-line display headline so long names like "BMW 3 Series Touring (F31)" never clip!
  const rawName = uploadedModelName
    ? uploadedModelName.replace(/\.(glb|gltf)$/i, '')
    : activeVehicle?.name ?? 'Showroom';
  const isBmwF31 = /bmw\s+3\s+series/i.test(rawName);
  const headline = isBmwF31 ? 'BMW 3 SERIES' : rawName;
  const subline = isBmwF31 ? 'TOURING F31' : '';

  return (
    <div
      className="relative h-full w-full overflow-hidden transition-colors duration-500"
      style={{
        background: `radial-gradient(ellipse at 50% 44%, ${bgBottom} 0%, ${bgTop} 80%)`,
      }}
    >
      {/* Decorated Klaten Heritage Studio Backdrop + Unclipped Watermark */}
      <StudioBackdropArt
        isLight={isLight}
        isSunset={isSunset}
        brand={activeVehicle?.brand ?? 'BMW'}
        year={activeVehicle?.year ?? 2019}
        headline={headline}
        subline={subline}
        isPanelCollapsed={isPanelCollapsed}
      />

      {/* Transparent WebGL Canvas */}
      <div className="relative z-10 h-full w-full">
        <Canvas
          shadows={graphicsQuality !== 'performance'}
          dpr={
            graphicsQuality === 'performance'
              ? [1, 1]
              : graphicsQuality === 'balanced'
              ? [1, 1.5]
              : [1, 2]
          }
          camera={{ position: [4.65, 1.58, 5.05], fov: 38, near: 0.1, far: 80 }}
          gl={{
            alpha: true,
            antialias: graphicsQuality !== 'performance',
            powerPreference: 'high-performance',
            preserveDrawingBuffer: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 0.78,
          }}
        >
          <ShowroomEnvironment
            lightingMeta={lightingMeta}
            lightingKey={lightingKey}
            graphicsQuality={graphicsQuality}
            shadowKey={shadowKey}
            underglowEnabled={customLab.underglowEnabled}
            underglowColor={customLab.underglowColor}
            underglowIntensity={customLab.underglowIntensity}
          />

          <CarModel
            modelSource={modelSource}
            modelUrl={resolvedModelUrl}
            materialMap={uploadedModelName ? undefined : activeVehicle?.specs.materialMap}
            onGlbError={handleGlbError}
            paintColor={resolvedPaintColor}
            metalness={resolvedMetalness}
            roughness={resolvedRoughness}
            clearcoat={resolvedClearcoat}
            clearcoatRoughness={finishOpt?.metadata.clearcoatRoughness ?? 0.06}
            wheelVariant={(wheelOpt?.code as WheelVariant) ?? 'five-spoke'}
            rimColor={resolvedRimColor}
            caliperColor={resolvedCaliperColor}
            seatColor={resolvedSeatColor}
            trimColor={seatOpt?.metadata.trimColor ?? '#2b303a'}
            accentColor={seatOpt?.metadata.accentColor ?? '#C96846'}
            interiorRoughness={seatOpt?.metadata.roughness ?? 0.85}
            windowTint={customLab.windowTint}
            rideHeight={customLab.rideHeight}
            wheelScale={customLab.wheelScale}
            lightsOn={lightsOn}
            headlightColor={customLab.headlightColor}
            headlightIntensity={customLab.headlightIntensity}
            headlightBeam={customLab.headlightBeam}
            fogLightsOn={customLab.fogLightsOn}
            smokedLights={customLab.smokedLights}
            twoToneRoof={customLab.twoToneRoof}
            chromeDelete={customLab.chromeDelete}
            tireTexture={customLab.tireTexture}
            frontLip={customLab.frontLip}
            sideSkirts={customLab.sideSkirts}
            rearDiffuser={customLab.rearDiffuser}
            spoilerStyle={customLab.spoilerStyle}
            exhaustStyle={customLab.exhaustStyle}
            dashTrim={customLab.dashTrim}
            seatMaterial={customLab.seatMaterial}
            steeringStyle={customLab.steeringStyle}
            seatbeltHex={customLab.seatbeltHex}
            ambientInteriorEnabled={customLab.ambientInteriorEnabled}
            ambientInteriorColor={customLab.ambientInteriorColor}
            bodyStyle={activeVehicle?.specs.bodyStyle ?? 'coupe'}
            isLightStudio={isLight}
          />

          <CarHotspots />

          <CameraRig
            preset={cameraPreset}
            trigger={cameraTrigger}
            customFocus={customCameraFocus}
            autoRotate={autoRotate}
            onUserInteract={() => {
              markInteracted();
              if (autoRotate) setAutoRotate(false);
            }}
          />

          <ScreenshotBridge bgTop={bgTop} bgBottom={bgBottom} />

          {graphicsQuality !== 'performance' && (
            <EffectComposer multisampling={0}>
              <Bloom
                mipmapBlur
                luminanceThreshold={1.1}
                intensity={graphicsQuality === 'high' ? 0.24 : 0.18}
                levels={graphicsQuality === 'high' ? 6 : 4}
              />
              <Vignette eskil={false} offset={0.28} darkness={0.48} />
            </EffectComposer>
          )}
        </Canvas>
      </div>

      <CinematicLoadingOverlay
        brand={activeVehicle?.brand ?? 'BMW'}
        vehicleName={activeVehicle?.name ?? 'BMW 3 Series Touring (F31)'}
      />
    </div>
  );
}
