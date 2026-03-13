#!/usr/bin/env node
/**
 * generate-assets.mjs
 *
 * Generates game art assets for Star Foundry using Stability AI or Pollinations (free).
 *
 * Usage:
 *   node scripts/generate-assets.mjs --provider=pollinations              # Free, no key
 *   node scripts/generate-assets.mjs --provider=stability --key=<KEY>     # Stability AI
 *   node scripts/generate-assets.mjs --dry-run                            # Print prompts only
 *   node scripts/generate-assets.mjs --force                              # Regenerate existing
 *   node scripts/generate-assets.mjs --category=resources                 # Only one category
 */

import https from 'https';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'public/assets');

const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const DRY_RUN = args.includes('--dry-run');
const PROVIDER = (args.find(a => a.startsWith('--provider='))?.split('=')[1]) ?? 'pollinations';
const API_KEY = (args.find(a => a.startsWith('--key='))?.split('=')[1]) ?? process.env.STABILITY_API_KEY ?? '';
const CATEGORY = (args.find(a => a.startsWith('--category='))?.split('=')[1]) ?? 'all';

// ── Style suffixes ───────────────────────────────────────────────────────────

const ICON_STYLE = 'sci-fi industrial game icon, isolated on pure black background, clean lines, glowing accents, metallic textures, no text, no watermark';
const BUILDING_STYLE = 'sci-fi industrial facility, isometric view, dark space colony aesthetic, metallic construction, glowing operational lights, isolated on pure black background, no text, no watermark';
const TECH_STYLE = 'sci-fi technology holographic blueprint icon, glowing cyan wireframe on dark background, clean geometric design, no text, no watermark';
const BG_STYLE = 'sci-fi space colony landscape, cinematic wide shot, dramatic lighting, detailed concept art, atmospheric, no text, no watermark, no UI elements';
const DEPT_STYLE = 'sci-fi industrial department icon, minimalist, bold silhouette, single accent color glow, isolated on pure black background, no text, no watermark';

// ── Resource Icons (10) ──────────────────────────────────────────────────────

const RESOURCES = [
  {
    id: 'iron_ore',
    prompt: `chunk of raw iron ore with reddish-brown oxidized surface, rough crystalline structure, faint metallic glint, industrial mining material, ${ICON_STYLE}`,
  },
  {
    id: 'coal',
    prompt: `lump of black coal with glossy facets, subtle orange-red ember glow from internal heat fractures, dark carbon material, ${ICON_STYLE}`,
  },
  {
    id: 'iron_ingot',
    prompt: `polished iron ingot bar with clean rectangular form, brushed silver-grey metal surface, foundry stamp marking, industrial smelted metal, ${ICON_STYLE}`,
  },
  {
    id: 'iron_gear',
    prompt: `precision machined iron gear cog with clean teeth, brushed blue-steel finish, interlocking mechanical component, ${ICON_STYLE}`,
  },
  {
    id: 'copper_ore',
    prompt: `raw copper ore nugget with distinctive green-blue patina and exposed orange copper veins, rough mineral surface, ${ICON_STYLE}`,
  },
  {
    id: 'copper_ingot',
    prompt: `polished copper ingot bar with warm orange-amber metallic sheen, clean rectangular form, industrial smelted copper, ${ICON_STYLE}`,
  },
  {
    id: 'steel_ingot',
    prompt: `hardened steel ingot with bright chrome-like reflective surface, precision cast rectangular bar, stronger than iron, ${ICON_STYLE}`,
  },
  {
    id: 'circuit',
    prompt: `advanced electronic circuit board with glowing green traces and micro-components, emerald LED indicators, compact technology module, ${ICON_STYLE}`,
  },
  {
    id: 'steel_plate',
    prompt: `flat steel armor plate with reinforced edges and mounting holes, brushed silver surface with subtle machining marks, ${ICON_STYLE}`,
  },
  {
    id: 'automation_unit',
    prompt: `compact robotic automation module with purple LED status lights, servo actuators and sensor array, self-contained robot brain unit, ${ICON_STYLE}`,
  },
];

// ── Building Icons (6) ───────────────────────────────────────────────────────

const BUILDINGS = [
  {
    id: 'coal_plant',
    prompt: `coal-fired power plant with twin smokestacks, industrial furnace glow from intake, dark steel construction with orange operational lights, ${BUILDING_STYLE}`,
  },
  {
    id: 'solar_array',
    prompt: `deployable solar panel array on articulated mounting arm, blue photovoltaic cells with golden sunlight reflection, clean energy collector, ${BUILDING_STYLE}`,
  },
  {
    id: 'nuclear_reactor',
    prompt: `nuclear fission reactor with cooling towers and containment dome, cyan Cherenkov radiation glow from reactor core, heavy reinforced construction, ${BUILDING_STYLE}`,
  },
  {
    id: 'fusion_plant',
    prompt: `compact fusion reactor with magnetic containment rings, brilliant white-blue plasma glow from tokamak core, advanced energy technology, ${BUILDING_STYLE}`,
  },
  {
    id: 'antimatter_engine',
    prompt: `antimatter containment engine with swirling purple-violet energy field, magnetic trap arrays, most powerful energy source, ${BUILDING_STYLE}`,
  },
  {
    id: 'lab_equipment',
    prompt: `research laboratory equipment rack with holographic displays, microscope array, and data terminals, blue-purple scientific lighting, ${BUILDING_STYLE}`,
  },
];

// ── Department Icons (16) ────────────────────────────────────────────────────

const DEPARTMENTS = [
  {
    id: 'dept_mining',
    prompt: `mining pickaxe striking rock with blue energy sparks, industrial extraction tool, blue accent glow, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_smelting',
    prompt: `industrial furnace crucible pouring molten metal, orange flame and heat glow, smelting foundry, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_fabrication',
    prompt: `precision gear mechanism with interlocking cogs turning, silver-white mechanical engineering, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_assembly',
    prompt: `robotic assembly arm placing components on production line, purple automation glow, factory manufacturing, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_colony',
    prompt: `cluster of dome habitats on alien terrain, green life support glow from biodomes, space colony settlement, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_inventory',
    prompt: `cargo container crate with inventory manifest hologram, yellow-gold storage indicator, warehouse logistics, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_power',
    prompt: `lightning bolt energy symbol with crackling electrical arcs, green power indicator glow, energy systems, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_research',
    prompt: `scientific microscope with holographic data readout floating above eyepiece, purple research light, laboratory instrument, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_planets',
    prompt: `ringed planet with orbital rings and small colony lights visible on surface, cyan-sky blue space glow, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_logistics',
    prompt: `conveyor belt system with packages moving through sorting junction, yellow operational indicators, supply chain, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_defense',
    prompt: `shield generator projecting protective energy barrier, red defense alert glow, military fortification, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_exploration',
    prompt: `deep space telescope scanning distant stars, sky-blue sensor sweep beam, astronomical observation, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_prestige',
    prompt: `ascending star burst with golden expansion rings radiating outward, transcendence and power, yellow-gold prestige glow, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_achievements',
    prompt: `trophy cup with holographic achievement stars orbiting above it, amber-gold reward glow, accomplishment symbol, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_galaxy',
    prompt: `spiral galaxy with billions of stars and nebula clouds, deep indigo-purple cosmic glow, galactic scale, ${DEPT_STYLE}`,
  },
  {
    id: 'dept_challenge',
    prompt: `crossed energy swords with red combat sparks at intersection point, battle challenge symbol, red combat glow, ${DEPT_STYLE}`,
  },
];

// ── Tech Tree Node Icons (23) ────────────────────────────────────────────────

const TECH_NODES = [
  // Frontier Era
  { id: 'tech_mining_yield_1', prompt: `drill bit with enhanced cutting edges, blue energy enhancement lines, improved extraction, ${TECH_STYLE}` },
  { id: 'tech_coal_cadence_1', prompt: `layered geological coal seam cross-section, dark strata with exposed coal deposits, frequency pattern, ${TECH_STYLE}` },
  { id: 'tech_miner_slot_2', prompt: `two worker helmet silhouettes side by side, expanded crew roster, workforce addition, ${TECH_STYLE}` },
  // Industrial Era
  { id: 'tech_fabrication_speed_1', prompt: `precision caliper tool with speed lines, faster machining, improved tooling blueprint, ${TECH_STYLE}` },
  { id: 'tech_gear_value_1', prompt: `gear with quality certification star stamp, premium alloy grade, value enhancement, ${TECH_STYLE}` },
  { id: 'tech_coal_plant_upgrade', prompt: `power grid tower with upgraded transformer, expanded electrical capacity lines, ${TECH_STYLE}` },
  // Electric Era
  { id: 'tech_copper_mining', prompt: `copper vein deposit with mining laser target overlay, mineral discovery scan, ${TECH_STYLE}` },
  { id: 'tech_steel_alloy', prompt: `molecular lattice structure of steel alloy, crystal grid with strengthened bonds, ${TECH_STYLE}` },
  { id: 'tech_solar_panel', prompt: `solar panel array schematic with sun rays and energy conversion arrows, clean power, ${TECH_STYLE}` },
  { id: 'tech_circuit_fab', prompt: `circuit board layout with component placement markers, electronic fabrication blueprint, ${TECH_STYLE}` },
  { id: 'tech_assembly_dept', prompt: `assembly line conveyor with robotic arm stations, production flow diagram, ${TECH_STYLE}` },
  { id: 'tech_research_lab', prompt: `laboratory flask with accelerated particle trails inside, research speed enhancement, ${TECH_STYLE}` },
  { id: 'tech_colony_expansion_1', prompt: `habitat dome blueprint with expansion wing addition, population growth indicator, ${TECH_STYLE}` },
  // Automation Era
  { id: 'tech_robotics_lab', prompt: `robot arm schematic with articulated joint markers, autonomous worker blueprint, ${TECH_STYLE}` },
  { id: 'tech_drone_mining', prompt: `autonomous mining drone with scanning laser array, unmanned extraction vehicle, ${TECH_STYLE}` },
  { id: 'tech_fabrication_auto', prompt: `self-operating fabrication cell with sensor feedback loops, automated manufacturing, ${TECH_STYLE}` },
  { id: 'tech_auto_defense', prompt: `AI-controlled turret with targeting reticle overlay, autonomous defense system, ${TECH_STYLE}` },
  // Space Era
  { id: 'tech_orbital_station', prompt: `orbital space station with docking rings and solar arrays, production boost platform, ${TECH_STYLE}` },
  { id: 'tech_research_satellite', prompt: `research satellite with dish antenna array orbiting planet, data transmission beams, ${TECH_STYLE}` },
  { id: 'tech_nuclear_reactor', prompt: `nuclear fission reactor cross-section with fuel rod array and coolant flow, ${TECH_STYLE}` },
  { id: 'tech_multi_planet_link', prompt: `quantum communication relay connecting two planets with data stream, interplanetary link, ${TECH_STYLE}` },
  // Stellar Era
  { id: 'tech_dyson_sphere', prompt: `partial Dyson sphere framework around a star, mega-engineering structure harvesting stellar energy, ${TECH_STYLE}` },
  { id: 'tech_stellar_forge', prompt: `stellar forge using concentrated star energy to transmute matter, stellar-powered production, ${TECH_STYLE}` },
  { id: 'tech_endgame_ascension', prompt: `transcendence portal with ascending energy spiral, beyond physical limits, ascension protocol, ${TECH_STYLE}` },
];

// ── Background Art (4) ───────────────────────────────────────────────────────

const BACKGROUNDS = [
  {
    id: 'planet_surface',
    aspect: '16:9',
    prompt: `industrial colony on barren rocky planet surface, prefab metal buildings and mining rigs under alien sky with distant stars, frontier settlement atmosphere, ${BG_STYLE}`,
  },
  {
    id: 'space_view',
    aspect: '16:9',
    prompt: `view from orbital station looking down at industrialized planet, city lights and mining operations visible from orbit, cargo ships in transit, ${BG_STYLE}`,
  },
  {
    id: 'prestige_ceremony',
    aspect: '16:9',
    prompt: `moment of solar system expansion, golden energy wave radiating outward from planet as colony transcends to new tier, cosmic achievement, ${BG_STYLE}`,
  },
  {
    id: 'stellar_endgame',
    aspect: '16:9',
    prompt: `Dyson sphere under construction around a blazing star, massive engineering megastructure with scaffolding and energy collectors, end-game technology, ${BG_STYLE}`,
  },
];

// ── HTTP helpers ─────────────────────────────────────────────────────────────

function httpGet(url, options = {}) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    const req = protocol.get(url, options, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.setTimeout(60000, () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

function httpPost(url, headers, bodyBuf) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const options = {
      hostname: parsed.hostname,
      path: parsed.pathname + parsed.search,
      method: 'POST',
      headers: { ...headers, 'Content-Length': bodyBuf.length },
    };
    const req = https.request(options, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.setTimeout(90000, () => { req.destroy(); reject(new Error('Timeout')); });
    req.write(bodyBuf);
    req.end();
  });
}

// ── Provider implementations ─────────────────────────────────────────────────

async function generatePollinations(prompt, dest) {
  const encoded = encodeURIComponent(prompt);
  const url = `https://image.pollinations.ai/prompt/${encoded}?width=512&height=512&model=flux&nologo=true&enhance=true`;
  const res = await httpGet(url);
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  fs.writeFileSync(dest, res.body);
}

async function generateStability(prompt, dest, apiKey, aspectRatio = '1:1') {
  const boundary = `----FormBoundary${Math.random().toString(36).slice(2)}`;
  const parts = [
    `--${boundary}\r\nContent-Disposition: form-data; name="prompt"\r\n\r\n${prompt}`,
    `--${boundary}\r\nContent-Disposition: form-data; name="output_format"\r\n\r\npng`,
    `--${boundary}\r\nContent-Disposition: form-data; name="aspect_ratio"\r\n\r\n${aspectRatio}`,
    `--${boundary}--`,
  ];
  const body = Buffer.from(parts.join('\r\n'), 'utf8');
  const res = await httpPost(
    'https://api.stability.ai/v2beta/stable-image/generate/core',
    {
      'Authorization': `Bearer ${apiKey}`,
      'Accept': 'image/*',
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
    },
    body,
  );
  if (res.status !== 200) throw new Error(`HTTP ${res.status}: ${res.body.slice(0, 200)}`);
  fs.writeFileSync(dest, res.body);
}

// ── Generate one asset ───────────────────────────────────────────────────────

async function generateAsset(id, prompt, destPath, aspectRatio = '1:1') {
  if (!FORCE && fs.existsSync(destPath)) {
    console.log(`  \u2713 skip  ${id} (exists)`);
    return;
  }

  if (DRY_RUN) {
    console.log(`  [DRY] ${id}  [${aspectRatio}]`);
    console.log(`        ${prompt.slice(0, 120)}...`);
    return;
  }

  process.stdout.write(`  \u2192 gen  ${id} [${aspectRatio}] ... `);
  try {
    if (PROVIDER === 'stability') {
      if (!API_KEY) throw new Error('--key=<STABILITY_API_KEY> required');
      await generateStability(prompt, destPath, API_KEY, aspectRatio);
    } else {
      await generatePollinations(prompt, destPath);
    }
    console.log('done');
  } catch (err) {
    console.log(`FAILED: ${err.message}`);
    if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
  }

  // Rate limiting
  const delay = PROVIDER === 'stability' ? 500 : 1200;
  await new Promise((r) => setTimeout(r, delay));
}

// ── Main ─────────────────────────────────────────────────────────────────────

const CATEGORIES = { RESOURCES, BUILDINGS, DEPARTMENTS, TECH_NODES, BACKGROUNDS };

async function main() {
  const totalCount = RESOURCES.length + BUILDINGS.length + DEPARTMENTS.length + TECH_NODES.length + BACKGROUNDS.length;
  console.log(`\nStar Foundry Asset Generator`);
  console.log(`Provider: ${PROVIDER}${API_KEY ? ' (key provided)' : ' (no key)'}`);
  console.log(`Mode: ${DRY_RUN ? 'DRY RUN' : FORCE ? 'FORCE' : 'INCREMENTAL'}`);
  console.log(`Category: ${CATEGORY}`);
  console.log(`Total assets: ${totalCount}\n`);

  // Ensure directories exist
  for (const dir of ['resources', 'buildings', 'departments', 'tech', 'backgrounds']) {
    const dirPath = path.join(ASSETS, dir);
    if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
  }

  if (CATEGORY === 'all' || CATEGORY === 'resources') {
    console.log(`\u2500\u2500\u2500 Resource Icons (${RESOURCES.length}) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500`);
    for (const item of RESOURCES) {
      await generateAsset(item.id, item.prompt, path.join(ASSETS, 'resources', `${item.id}.png`));
    }
  }

  if (CATEGORY === 'all' || CATEGORY === 'buildings') {
    console.log(`\n\u2500\u2500\u2500 Building Icons (${BUILDINGS.length}) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500`);
    for (const item of BUILDINGS) {
      await generateAsset(item.id, item.prompt, path.join(ASSETS, 'buildings', `${item.id}.png`));
    }
  }

  if (CATEGORY === 'all' || CATEGORY === 'departments') {
    console.log(`\n\u2500\u2500\u2500 Department Icons (${DEPARTMENTS.length}) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500`);
    for (const item of DEPARTMENTS) {
      await generateAsset(item.id, item.prompt, path.join(ASSETS, 'departments', `${item.id}.png`));
    }
  }

  if (CATEGORY === 'all' || CATEGORY === 'tech') {
    console.log(`\n\u2500\u2500\u2500 Tech Node Icons (${TECH_NODES.length}) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500`);
    for (const item of TECH_NODES) {
      await generateAsset(item.id, item.prompt, path.join(ASSETS, 'tech', `${item.id}.png`));
    }
  }

  if (CATEGORY === 'all' || CATEGORY === 'backgrounds') {
    console.log(`\n\u2500\u2500\u2500 Background Art (${BACKGROUNDS.length}) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500`);
    for (const item of BACKGROUNDS) {
      await generateAsset(item.id, item.prompt, path.join(ASSETS, 'backgrounds', `${item.id}.png`), item.aspect ?? '16:9');
    }
  }

  if (!DRY_RUN) {
    const count = (dir) => fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.png')).length : 0;
    console.log(`\nDone: ${count(path.join(ASSETS, 'resources'))} resources + ${count(path.join(ASSETS, 'buildings'))} buildings + ${count(path.join(ASSETS, 'departments'))} departments + ${count(path.join(ASSETS, 'tech'))} tech + ${count(path.join(ASSETS, 'backgrounds'))} backgrounds`);
    console.log(`Assets at: public/assets/`);
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
