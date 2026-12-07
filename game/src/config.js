// ECHOES OF THE VOID — config: every tuning number in one place.
export const CFG = {
  seed: 20261204,
  worldW: 3600, worldH: 2400,
  missionSeconds: 480,
  fuelMax: 100, energyMax: 100, hullMax: 100,
  thrust: 260, thrustFuel: 2.4, drag: 0.35, maxSpeed: 420,
  turnRate: 3.4, shipRadius: 14,
  scanRange: 150, scanTime: 1.4,
  pulseMax: 620, pulseSpeed: 520, pulseCost: 6, pulseCooldown: 4,
  surfaceSize: 1500,
  fragmentsToWin: 3,
  upgradeCost: [60, 120, 200],
};
export const ARCHETYPES = {
  ember:  { ground: '#3a1f14', ground2: '#5a2c18', accent: '#ff7a2f', sky: '#1a0b06', label: 'Ember World' },
  frost:  { ground: '#1d2f45', ground2: '#2c4a66', accent: '#7fd4ff', sky: '#060d18', label: 'Frost World' },
  verdant:{ ground: '#17351f', ground2: '#24502c', accent: '#8dff6a', sky: '#07130a', label: 'Verdant World' },
  barren: { ground: '#33302a', ground2: '#4a453c', accent: '#e8d27a', sky: '#12100c', label: 'Barren World' },
  tide:   { ground: '#14283d', ground2: '#1e3d5c', accent: '#4fe8c8', sky: '#04101c', label: 'Tide World' },
  hollow: { ground: '#241a33', ground2: '#372a4d', accent: '#c98bff', sky: '#0d0716', label: 'Hollow World' },
};
export const RARITY = {
  common:    { color: '#b8c4d0', mult: 1 },
  uncommon:  { color: '#7fd4ff', mult: 1.5 },
  rare:      { color: '#c98bff', mult: 2.2 },
  legendary: { color: '#ffb347', mult: 3.5 },
};
