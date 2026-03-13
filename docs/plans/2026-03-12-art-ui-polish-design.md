# Star Foundry Art & UI Polish Design

**Goal:** Replace emoji-driven UI with AI-generated art assets and polish the visual experience.

**Approach:** Use Stability AI (same provider used for idle-arpg item/zone art) to generate sci-fi industrial game icons, then integrate them into the React/Tailwind UI with consistent sizing, loading states, and fallbacks.

**Tech:** Stability AI Core API, PNG assets at `/public/assets/`, Tailwind CSS, React `<img>` components.

---

## 1. Art Asset Generation

### Script: `scripts/generate-assets.mjs`

Generates 59 total images across 5 categories:

| Category | Count | Size | Style | Output Dir |
|----------|-------|------|-------|------------|
| Resources | 10 | 512×512 | Metallic industrial icons on black | `public/assets/resources/` |
| Buildings | 6 | 512×512 | Isometric sci-fi facilities on black | `public/assets/buildings/` |
| Departments | 16 | 512×512 | Minimalist silhouette icons on black | `public/assets/departments/` |
| Tech Nodes | 23 | 512×512 | Holographic blueprint wireframes | `public/assets/tech/` |
| Backgrounds | 4 | 16:9 | Cinematic sci-fi landscapes | `public/assets/backgrounds/` |

### Visual Style Guide

- **Color palette:** Matches existing Tailwind department colors (blue=mining, orange=smelting, green=colony/power, purple=assembly/research, red=defense, sky=exploration, yellow=prestige/inventory, indigo=galaxy)
- **Background:** Pure black (#000000) for icons — composites cleanly onto the slate-900/800 UI
- **Lighting:** Single accent color glow matching department theme
- **Aesthetic:** Industrial sci-fi, clean lines, metallic textures, holographic elements

---

## 2. UI Component Changes

### 2a. ResourceIcon Component (NEW)

```tsx
// src/ui/shared/ResourceIcon.tsx
interface ResourceIconProps {
  resourceId: ResourceId;
  size?: 'sm' | 'md' | 'lg'; // 16px, 24px, 32px
  className?: string;
}
```

Used in: MiningPanel, SmeltingPanel, FabricationPanel, AssemblyPanel, InventoryPanel — anywhere a resource is displayed.

### 2b. DeptIcon Component (NEW)

```tsx
// src/ui/shared/DeptIcon.tsx
interface DeptIconProps {
  deptId: string; // e.g. 'mining', 'smelting'
  size?: 'sm' | 'md' | 'lg'; // 20px, 24px, 32px
  className?: string;
}
```

Replaces emoji in Sidebar nav items. Falls back to emoji if image not found.

### 2c. Sidebar Changes

- Replace `icon: '⛏'` emoji strings with `<DeptIcon deptId="mining" size="sm" />`
- Keep emoji as fallback via `onError` handler
- Icon size: 20×20px in sidebar buttons

### 2d. Panel Header Enhancement

- Add department icon next to panel title (32×32px)
- Subtle gradient background using department accent color
- Example: Mining panel header gets blue-tinted background with mining icon

### 2e. Tech Tree Visual Upgrade

- Each tech node gets its generated icon (24×24px)
- Unlocked nodes: full color icon
- Locked nodes: grayscale + opacity-50
- Era sections get subtle color-coded backgrounds

### 2f. Resource Display Rows

Current: `Iron Ore  5` (text only)
After: `[icon] Iron Ore  5` with 16×16px resource icon inline

---

## 3. Implementation Order

1. Generate all art assets via script (requires API key)
2. Create `ResourceIcon` and `DeptIcon` shared components
3. Update Sidebar to use `DeptIcon`
4. Update InventoryPanel + MiningPanel resource displays
5. Update SmeltingPanel + FabricationPanel + AssemblyPanel recipe displays
6. Update ResearchPanel tech tree nodes with icons
7. Update PowerPanel with building icons
8. Add panel header backgrounds with department icons
9. Polish: loading states, hover effects, subtle animations

---

## 4. Estimated Cost

- Stability AI Core: ~$0.03/image × 59 images = ~$1.77
- Free alternative (Pollinations): $0.00 but lower quality

---

## 5. File Changes Summary

**New files:**
- `scripts/generate-assets.mjs` (DONE)
- `src/ui/shared/ResourceIcon.tsx`
- `src/ui/shared/DeptIcon.tsx`

**Modified files:**
- `src/ui/layout/Sidebar.tsx` — emoji → DeptIcon
- `src/ui/panels/MiningPanel.tsx` — add resource icons
- `src/ui/panels/SmeltingPanel.tsx` — add resource icons to recipes
- `src/ui/panels/FabricationPanel.tsx` — add resource icons to recipes
- `src/ui/panels/AssemblyPanel.tsx` — add resource icons to recipes
- `src/ui/panels/InventoryPanel.tsx` — add resource icons to stockpile list
- `src/ui/panels/ResearchPanel.tsx` — add tech node icons
- `src/ui/panels/PowerPanel.tsx` — add building icons
