# Blender Export Guide — 3D Car Configurator

This guide documents the exact **3D asset contract** required to drop a real Blender-exported `.glb` / `.gltf` vehicle model into the Interactive Automotive Showroom and have all paint, finish, wheel, caliper, interior, and lighting controls work immediately.

---

## 1. Required Mesh Naming Conventions

Before exporting from Blender, ensure your meshes (or object names in the Outliner) use the exact names below. The loader in `src/components/showroom/CarModel.tsx` traverses the scene graph and binds dynamic PBR materials and visibility toggles by name (case-sensitive prefix match supported).

| Mesh / Object Name | Purpose | Controlled Properties |
|---|---|---|
| `Body_Paint` | Exterior painted body panels (hood, fenders, doors, roof, bumpers) | `color`, `metalness`, `roughness`, `clearcoat`, `clearcoatRoughness` |
| `Rim_FL`, `Rim_FR`, `Rim_RL`, `Rim_RR` | Front-left, front-right, rear-left, rear-right wheel rims | Swapped via visibility toggle or variant suffix (see below) |
| `Caliper_FL`, `Caliper_FR`, `Caliper_RL`, `Caliper_RR` | Brake calipers behind each rim | Accent `color` synchronized with wheel/trim choice |
| `Interior_Seat` | Seats, headrests, and bolsters | Interior `seatColor`, `roughness` |
| `Interior_Trim` | Dashboard, center console, door cards | Interior `trimColor`, subtle satin roughness |
| `Glass` | Windshield, side windows, rear glass | Tinted physical transmission/transparency |
| `Headlight` | Front headlight housings/DRL strips | Emissive white intensity (adapts to studio preset) |
| `Taillight` | Rear taillight bar/clusters | Emissive red intensity (adapts to studio preset) |

### Optional Wheel Variant Naming
To support swapping all 3 wheel designs natively inside a single `.glb`, suffix each rim group with the option `value` key:
- `Rim_FL_five-spoke`, `Rim_FR_five-spoke`, `Rim_RL_five-spoke`, `Rim_RR_five-spoke`
- `Rim_FL_turbine`, `Rim_FR_turbine`, `Rim_RL_turbine`, `Rim_RR_turbine`
- `Rim_FL_mesh`, `Rim_FR_mesh`, `Rim_RL_mesh`, `Rim_RR_mesh`

If only base `Rim_FL`..`Rim_RR` meshes exist, they remain visible and are unaffected by variant toggling.

---

## 2. Scene Scale, Orientation & Transforms

- **Units:** Metric (`1 unit = 1 meter`). Typical sports car length: `4.4 – 4.7 m`.
- **Up Axis:** `+Y` Up (enabled automatically by Blender's glTF exporter).
- **Forward Axis:** Face the front of the car toward **`+Z`** (so default camera presets at `[4.6, 1.55, 5.1]` frame the front 3/4 hero angle).
- **Floor Contact:** Place the bottom of all 4 tires at exactly `Y = 0.0`.
- **Apply Transforms:** Select all objects (`A`), then `Ctrl+A` → **Apply All Transforms (Scale & Rotation)** before export.
- **Origin:** World origin `(0, 0, 0)` centered horizontally beneath the wheelbase midpoint.

---

## 3. Recommended Blender glTF 2.0 Export Settings

`File → Export → glTF 2.0 (.glb/.gltf)`:

- **Format:** `glTF Binary (.glb)`
- **Include:** Check `Selected Objects` (exclude cameras, studio lights, and backdrops).
- **Transform:** Check `+Y Up`.
- **Geometry:**
  - Check `Apply Modifiers`
  - Check `UVs` and `Normals`
  - **Check `Compression` (Draco):**
    - Compression level: `6` (good balance of file size and geometry fidelity)
    - Quantization — Position: `14` bits
    - Quantization — Normal: `10` bits
    - Quantization — Tex coord: `12` bits
- **Materials:** `Export` (use Principled BSDF materials with PBR roughness/metalness).
- **Target File Size:** Keep total `.glb` under **8–12 MB** (resize textures to max `2048×2048`, prefer `1024×1024` for trim/interior).

---

## 4. Swapping the Procedural Placeholder for Your `.glb`

The app ships with a stylized procedural 3D sports car (`src/components/showroom/ProceduralCar.tsx`) implementing the exact same material and mesh hooks so every control works immediately without any external asset.

To load your real Blender export:

### Option A — Local `/public` file
1. Place your exported file at:
   ```text
   public/models/car.glb
   ```
2. Set in `.env.local`:
   ```env
   NEXT_PUBLIC_MODEL_URL=/models/car.glb
   ```
3. Restart `npm run dev` (or redeploy).

### Option B — Supabase Storage / CDN (Recommended for Vercel)
1. Upload `car.glb` to a **public** Supabase Storage bucket (e.g., `models`).
2. Copy the public URL, and either:
   - Set `NEXT_PUBLIC_MODEL_URL` in Vercel environment variables, **or**
   - Update `vehicles.model_url` in PostgreSQL to that URL.
3. In the showroom header, use the **Model Source** toggle (or default to GLB mode when `NEXT_PUBLIC_MODEL_URL` is configured).

> **Note on Draco Decoding:** `useGLTF` from `@react-three/drei` automatically downloads the Draco decoder from Google's CDN (`https://www.gstatic.com/draco/versioned/decoders/...`). For strict offline/CSP environments, copy `node_modules/three/examples/jsm/libs/draco/gltf/` into `public/draco/` and pass `"/draco/"` as the second argument to `useGLTF(url, "/draco/")`.
