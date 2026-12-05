# Custom 3D GLB Model Guide — Hearth & Pour

By default, every dish in **Hearth & Pour** renders a real-time procedural 3D model (`pizza`, `coffee`, `burger`, `pastry`, `beverage`) with live animated add-on toppings. You can swap any dish to a bespoke `.glb` scan or Blender model at any time without changing code.

---

## 1. Preparing & Compressing Your `.glb`

Keep mobile first-paint fast and frame rates at 60fps:

- **Target file size:** under `1.5 MB` (ideally `250–800 KB`).
- **Textures:** resize embedded textures to `1024×1024` max (WebP or JPEG).
- **Compression (Draco or Meshopt):** both decoders are enabled automatically in `CustomGlbModel.tsx` via `@react-three/drei`'s `useGLTF(url, true, true)`.

Compress a raw export using `gltf-transform`:

```bash
npx @gltf-transform/cli optimize raw-pizza.glb margherita-draco.glb \
  --compress draco \
  --texture-compress webp
```

Or with Meshopt:

```bash
npx @gltf-transform/cli optimize raw-cortado.glb cortado-meshopt.glb \
  --compress meshopt \
  --texture-compress webp
```

---

## 2. Hosting in Supabase Storage

1. Open your Supabase project -> **Storage** -> bucket **`cafe-assets`** (created automatically by `supabase/schema.sql` with public read access).
2. Upload `margherita-draco.glb` into `models/margherita-draco.glb`.
3. Copy the public URL:
   `https://<your-project-id>.supabase.co/storage/v1/object/public/cafe-assets/models/margherita-draco.glb`

---

## 3. Attaching to a Dish

1. Open `/admin` -> **Menu Management** -> Edit dish (or run an update in Supabase).
2. Paste the `.glb` URL into **3D Model URL (`model_url`)** and save.
3. The spotlight 3D stage (`DishThreeCanvas.tsx`) automatically:
   - Lazy-loads the `.glb` on demand (`ssr: false`).
   - Auto-centers and scales the bounding box cleanly onto the wooden/ceramic stage.
   - Falls back smoothly to the dish's procedural 3D model (or `image_url` / 2.5D preview on low-power phones) if the file fails to fetch or WebGL is unavailable.
