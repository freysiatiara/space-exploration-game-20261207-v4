// Galaxy generation (seeded) + the discovery codex. All names/descriptions original.
import { CFG, ARCHETYPES } from './config.js';
import { mulberry32, pick, range, irange } from './random.js';

// 18 discoveries: id, name, rarity, data value, one-line original description.
export const DISCOVERIES = [
  { id: 'd01', name: 'Choir Spires of Vell', rarity: 'rare', data: 140, text: 'Crystal spires hum a five-note chord when the wind crosses them.' },
  { id: 'd02', name: 'The Drowned Cartographer', rarity: 'legendary', data: 260, text: 'A drowned star-chart etched in glass, marking systems that do not exist yet.' },
  { id: 'd03', name: 'Ashen Seed Vault', rarity: 'uncommon', data: 90, text: 'Seeds from a dead garden, still warm, still waiting for rain.' },
  { id: 'd04', name: 'Signal Choir Fragment I', rarity: 'legendary', data: 200, text: 'First echo of the Signal: a voice counting down in a language of light.' },
  { id: 'd05', name: 'Signal Choir Fragment II', rarity: 'legendary', data: 200, text: 'Second echo: the same voice, now answering a question nobody asked.' },
  { id: 'd06', name: 'Signal Choir Fragment III', rarity: 'legendary', data: 200, text: 'Third echo: coordinates. The Signal has been calling itself home.' },
  { id: 'd07', name: 'Ferric Bloom Fields', rarity: 'common', data: 60, text: 'Iron flowers that open at dawn and fold into ore by dusk.' },
  { id: 'd08', name: 'The Pale Navigator', rarity: 'rare', data: 150, text: 'A derelict probe whose last log is a poem about a star it never reached.' },
  { id: 'd09', name: 'Glass Tide Pools', rarity: 'common', data: 55, text: 'Pools that freeze mid-wave and remember the shape of every tide.' },
  { id: 'd10', name: 'Hollow Choir Beacon', rarity: 'rare', data: 160, text: 'A beacon broadcasting silence on every band — except one.' },
  { id: 'd11', name: 'Marrowstone Veins', rarity: 'common', data: 50, text: 'Veins of warm stone that pulse like a slow heartbeat underfoot.' },
  { id: 'd12', name: 'The Unburnt Library', rarity: 'legendary', data: 240, text: 'Books that survived their sun going out. The ink still glows.' },
  { id: 'd13', name: 'Salt Cathedral', rarity: 'uncommon', data: 95, text: 'A cathedral grown, not built, from salt that sings at low tide.' },
  { id: 'd14', name: 'Wreck of the Meridian', rarity: 'uncommon', data: 100, text: 'A freighter split open like a fruit; its cargo bay still smells of rain.' },
  { id: 'd15', name: 'Spore Lanterns', rarity: 'common', data: 45, text: 'Floating spores that light in sequence, spelling nothing, beautifully.' },
  { id: 'd16', name: 'The Listening Stone', rarity: 'rare', data: 170, text: 'A monolith that repeats, a day late, everything whispered near it.' },
  { id: 'd17', name: 'Ember Moth Swarm', rarity: 'common', data: 40, text: 'Moths with wings of cooling lava, migrating between dying stars.' },
  { id: 'd18', name: 'The Source of the Signal', rarity: 'legendary', data: 400, text: 'The Signal was never a distress call. It was an invitation, left open.' },
];
export function discoveryById(id) { return DISCOVERIES.find((d) => d.id === id); }

const NODE_DEFS = [
  { name: 'Home Base — Kestrel Dock', kind: 'base', arch: 'barren', disc: null },
  { name: 'Aurelia Prime', kind: 'planet', arch: 'ember', disc: 'd07' },
  { name: 'Voss-9', kind: 'planet', arch: 'frost', disc: 'd09' },
  { name: 'Tarnmoor', kind: 'planet', arch: 'verdant', disc: 'd15' },
  { name: 'Kessik Belt', kind: 'belt', arch: 'barren', disc: 'd11' },
  { name: 'The Hollow Choir', kind: 'anomaly', arch: 'hollow', disc: 'd10' },
  { name: 'Ilya Comet Trail', kind: 'comet', arch: 'frost', disc: 'd08' },
  { name: 'Meridian Wreck', kind: 'wreck', arch: 'barren', disc: 'd14' },
  { name: 'Salt Cathedral', kind: 'ruin', arch: 'tide', disc: 'd13' },
  { name: 'Vell Spires', kind: 'planet', arch: 'ember', disc: 'd01' },
  { name: 'Ashen Vault', kind: 'ruin', arch: 'verdant', disc: 'd03' },
  { name: 'The Listening Stone', kind: 'ruin', arch: 'hollow', disc: 'd16' },
  { name: 'Unburnt Library', kind: 'ruin', arch: 'frost', disc: 'd12' },
  { name: 'Drowned Chart', kind: 'anomaly', arch: 'tide', disc: 'd02' },
  { name: 'Echo Shrine Alpha', kind: 'ruin', arch: 'hollow', disc: 'd04', fragment: true },
  { name: 'Echo Shrine Beta', kind: 'ruin', arch: 'ember', disc: 'd05', fragment: true },
  { name: 'Echo Shrine Gamma', kind: 'ruin', arch: 'verdant', disc: 'd06', fragment: true },
  { name: 'The Veil — Signal Source', kind: 'source', arch: 'hollow', disc: 'd18', hidden: true },
];

export function buildGalaxy() {
  const rng = mulberry32(CFG.seed);
  const nodes = [];
  const placed = [];
  // Home base fixed near the left edge; the rest spread with min spacing.
  NODE_DEFS.forEach((def, i) => {
    let x, y, tries = 0;
    do {
      x = i === 0 ? 320 : range(rng, 300, CFG.worldW - 300);
      y = i === 0 ? CFG.worldH / 2 : range(rng, 260, CFG.worldH - 260);
      tries += 1;
    } while (tries < 60 && placed.some((p) => Math.hypot(p.x - x, p.y - y) < 430));
    placed.push({ x, y });
    const arch = ARCHETYPES[def.arch];
    nodes.push({
      id: i, name: def.name, kind: def.kind, arch: def.arch,
      x, y, r: def.kind === 'base' ? 46 : def.kind === 'source' ? 52 : irange(rng, 34, 44),
      color: arch.accent, discovery: def.disc, fragment: !!def.fragment,
      hidden: !!def.hidden, revealed: !def.hidden,
      visited: false, scanned: false, surveyDone: false,
    });
  });
  // Starfield + nebulae, seeded and static. Denser field so the mid-field
  // between locations is never an empty black void.
  const stars = [];
  for (let i = 0; i < 900; i += 1) stars.push({ x: rng() * CFG.worldW, y: rng() * CFG.worldH, r: range(rng, 0.6, 2.2), tw: range(rng, 0, 6.28), c: ['#ffffff', '#cfe4ff', '#ffe9c4', '#ffb3a0'][irange(rng, 0, 3)] });
  const nebulae = [];
  for (let i = 0; i < 9; i += 1) nebulae.push({ x: rng() * CFG.worldW, y: rng() * CFG.worldH, r: range(rng, 260, 520), hue: irange(rng, 0, 3) });
  // 3 faint nebula blobs in the central mid-field (kept subtle on purpose).
  for (let i = 0; i < 3; i += 1) nebulae.push({ x: range(rng, 1200, 2400), y: range(rng, 700, 1700), r: range(rng, 300, 460), hue: irange(rng, 0, 3) });
  // Asteroid hazards drifting in two belts.
  const hazards = [];
  for (let i = 0; i < 26; i += 1) hazards.push({ x: range(rng, 200, CFG.worldW - 200), y: range(rng, 200, CFG.worldH - 200), r: range(rng, 10, 22), vx: range(rng, -14, 14), vy: range(rng, -10, 10) });
  return { nodes, stars, nebulae, hazards, rng };
}
export function nodeById(galaxy, id) { return galaxy.nodes[id]; }
export function hiddenCount(galaxy) { return galaxy.nodes.filter((n) => n.hidden && !n.revealed).length; }
