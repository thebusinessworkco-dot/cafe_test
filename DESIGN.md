# DESIGN.md — Hearth & Pour

> **Studio Brief:** Boutique editorial cafe menu & counter operations system for **Hearth & Pour** (8 stone-and-oak tables, `T1`–`T8`). Tactile like a letterpress menu stamped on unbleached cotton stock, alive like an open espresso bar.

---

## 1. Color System (Design Tokens)

We reject pure white `#FFFFFF`, cold gray `#111827`, neon glows, and multi-stop purple/pink gradients. Every surface feels like warm paper, roasted coffee, or kiln-fired clay.

| Token | Hex / Value | Role |
|---|---|---|
| `--bg-paper` | `#F6F1E7` | Primary unbleached oat paper canvas |
| `--bg-paper-deep` | `#EDE4D3` | Pressed linen wells, PIN keypad trays, table headers |
| `--bg-card` | `#FAF6EE` | Elevated parchment dish cards & order tickets |
| `--ink-espresso` | `#231914` | Primary headings, body ink, strong borders |
| `--ink-roast` | `#5C483B` | Tasting notes, secondary labels |
| `--ink-crumb` | `#8A7666` | Timestamps, muted metadata |
| `--accent-terracotta` | `#C4532E` | Primary actions, active category stamp, table tag |
| `--accent-terracotta-press` | `#9E3E1F` | Active press state |
| `--accent-sage` | `#4E6B53` | Available status, "Ready" order state, loyalty completion |
| `--accent-saffron` | `#D19428` | "Chef's Pick" ink stamp, "Preparing" state, loyalty coins |
| `--accent-bordeaux` | `#9E2F3B` | Errors, locked table warning, unavailable cross-out |
| `--border-ink` | `rgba(35, 25, 20, 0.14)` | Crisp 1px warm ink hairlines |
| `--border-ink-strong` | `rgba(35, 25, 20, 0.30)` | Tactile button edges & receipt rules |
| `--shadow-paper` | `0 10px 28px -10px rgba(35, 25, 20, 0.14), 0 2px 0 rgba(35, 25, 20, 0.06)` | Warm paper lift |

---

## 2. Typography Pairing

Four intentional voices loaded via `next/font/google`:

1. **Display Serif — `Fraunces`** (weights 500, 600, 700; soft/optical axes)
   - Used for cafe wordmark, category headers, dish names, modal titles, and hero prices.
   - Tight editorial tracking (`-0.025em`), line-height `1.08`–`1.18`.
2. **Body Sans — `Plus Jakarta Sans`** (weights 400, 500, 600, 700)
   - Used for descriptions, add-on labels, order statuses, and admin controls.
   - Comfortable reading scale (`15px` mobile base, `1.5` line-height).
3. **Handwritten Note — `Caveat`** (weights 500, 600)
   - Used strictly for special kitchen instructions ("extra crispy edges") and small margin stamps ("baker's favorite").
4. **Receipt & Code Mono — `JetBrains Mono`** (weights 500, 600)
   - Used for table badges (`T1`–`T8`), PIN digits, invoice serials, GSTIN, and tabular currency alignment (`tabular-nums`).

---

## 3. Layout Logic & Tactile Details

- **Customer Panel (Mobile-First Editorial Menu):**
  - Top bar feels like a stamped table tent: `T3 · Hearth & Pour` on the left, live table session pulse & order ticket pill on the right.
  - **Asymmetric Menu Grid:** The featured Chef's Pick dish spans full width or breaks the column rhythm with a subtle `-1.1deg` rotation, tape/stamp corner badge, and overlapping 3D stage frame.
  - **Category Strip:** Hand-drawn SVG underline glides beneath the active category (`Coffee`, `Wood-Fired Pizza`, `Burgers`, `Savory Snacks`, `Desserts`).
  - **Tactile Surfaces:** Fine SVG fractal noise paper grain (`3.5%` opacity), warm dashed receipt dividers, organic asymmetric border radii (`18px 22px 16px 20px`) on feature badges, and a single icon family (`lucide-react`, `strokeWidth={1.75}`). Zero emoji icons anywhere.
- **Admin & Counter Panel (Calm, High-Contrast Operations):**
  - Shares exact cream-and-espresso tokens for visual unity, flattened into denser cards with `48px+` tap targets built for busy counter staff on tablets or phones.
  - 8-table live status grid (`Free`, `Occupied`, `Bill Pending`, `Locked`) with 1-tap PIN regeneration and instant order queue.

---

## 4. Tone of Voice & Microcopy

Warm, grounded, slightly wry—never robotic or corporate SaaS.

- **PIN Gate:** *"Table T4 has a PIN today. Ask the counter—we don't bite."*
- **Wrong PIN:** *"Close, not quite. Give those digits another look."*
- **Locked Table (5 wrong tries):** *"Five misses put this table on pause. Wave at the counter for a fresh PIN."*
- **Empty Cart:** *"Your wooden board is empty. Spin a pizza or pour a cup to start."*
- **Unavailable Item:** *"Sold out for today—our dough ran dry."*
- **Order Placed:** *"Fired straight to the kitchen. Watch your ticket warm up below."*
- **5th Visit Loyalty Prompt:** *"Come again—your 6th visit gets a coffee on the house."*
- **404 Unknown Table:** *"We checked behind the espresso bar. Table T99 isn't on our floor plan."*

---

## 5. Motion Personality & The 10 Animation Principles

**Easing Tokens (`src/lib/motion.ts`):**
- `EASE_CRAFT`: `[0.22, 1, 0.36, 1]` (warm decelerating settle)
- `EASE_ANTICIPATE`: `[0.36, 0, 0.66, -0.56]` (wind-up pull back)
- `SPRING_SNAPPY`: `{ type: "spring", stiffness: 460, damping: 28, mass: 0.8 }` (UI taps, steppers: `150–280ms`)
- `SPRING_BOUNCY`: `{ type: "spring", stiffness: 380, damping: 18, mass: 0.9 }` (Add-to-cart impact, stamps)
- `SPRING_HERO`: `{ type: "spring", stiffness: 180, damping: 22, mass: 1.1 }` (3D staging & modal entrances: `500–850ms`)
- **Rule:** Zero `linear` easing anywhere except continuous slow ambient dish turntable rotation (`prefers-reduced-motion` pauses rotation and replaces springs with calm `180ms` opacity fades).

**Concrete Mapping of All 10 Principles:**
1. **Squash & Stretch:** Add-to-cart CTA squashes (`scaleX: 1.08, scaleY: 0.90`) on press/impact; cart badge stretches on item arrival; 3D mozzarella/capsicum toppings flatten slightly (`y` scale `0.68 -> 1.0`) when landing on pizza crust.
2. **Anticipation / Wind-up:** Before flying to the cart, the dish thumbnail dips `-10px` down/left; PIN keypad digits depress inward (`scale: 0.92`) before validating; 3D dish tilts back `-6deg` briefly before spinning into showcase angle.
3. **Staging the Focus:** Selecting a dish dims & blurs the menu behind a warm espresso scrim (`backdrop-blur-xs`), spotlights the 3D stage with key+rim lighting, and reveals add-on controls `180ms` after the model settles.
4. **Pose to Pose:** Explicit keyframe states (`idle`, `pressed`, `selected`, `added`, `error`, `locked`, `success`) defined identically across UI Framer Motion variants and Three.js dish rigs.
5. **Follow Through:** Sticky cart bar overshoots slightly (`y: -4px -> 0`) on first item; coffee steam ribbons drift asynchronously; whipped cream dollop wobbles once after drop; toppings micro-bounce on crust contact.
6. **Slow In, Slow Out:** Every UI and 3D tween uses `EASE_CRAFT`, `EASE_ANTICIPATE`, or physical springs—never raw linear timing on transitions.
7. **Moving in Arcs:** Flying-to-cart token travels along a cubic/quadratic parabolic Bezier arc into the cart pill; falling 3D toppings descend along slight radial spiral/parabolic arcs rather than stiff vertical lines.
8. **Secondary Action:** Coffee steam curls rise smoothly; pizza basil/oil sheen subtly catches light; cart icon rocks (`rotate: -12deg -> 10deg -> 0`) when receiving an item; a soft contact shadow scales gently beneath the hovering 3D dish.
9. **Snappy Timing:** Controls react in `150–260ms`; 3D staging transitions land in `500–850ms`; every animation is interruptible and never blocks user taps.
10. **Exaggerated Feedback:** "Added!" triggers a stamped ink pop + cart wobble; wrong PIN triggers an asymmetric horizontal shake (`[-10, 10, -7, 7, -3, 0]`); 5th failure snaps a brass padlock shut; order placement triggers a warm celebratory ticket stamp.
