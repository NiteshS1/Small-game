/**
 * World map. Islands float at y = 0, joined by rope bridges.
 * All positions are world (x, z). Camera looks toward -z.
 */

export type IslandId = 'hub' | 'grove' | 'lake' | 'meadow' | 'lanterns' | 'stars' | 'melody' | 'cookie'

export type Island = { id: IslandId; x: number; z: number; R: number; seed: number }

/** Seven islands in a ring around Home, 21 units out (north = -z). */
const ring = (k: number) => ({ x: +(21 * Math.sin((k * 2 * Math.PI) / 7)).toFixed(2), z: +(-21 * Math.cos((k * 2 * Math.PI) / 7)).toFixed(2) })

export const ISLANDS: Record<IslandId, Island> = {
  hub: { id: 'hub', x: 0, z: 0, R: 7.6, seed: 1 },
  lanterns: { id: 'lanterns', ...ring(0), R: 7.0, seed: 2 },
  stars: { id: 'stars', ...ring(1), R: 6.4, seed: 6 },
  cookie: { id: 'cookie', ...ring(2), R: 7.0, seed: 8 },
  lake: { id: 'lake', ...ring(3), R: 7.8, seed: 5 },
  meadow: { id: 'meadow', ...ring(4), R: 6.8, seed: 4 },
  melody: { id: 'melody', ...ring(5), R: 7.0, seed: 7 },
  grove: { id: 'grove', ...ring(6), R: 7.4, seed: 3 },
}

export const ISLAND_LIST = Object.values(ISLANDS)

/** Irregular coastline: radius at angle `a`. */
export function coastRadius(isl: Island, a: number) {
  const s = isl.seed * 1.7
  return isl.R * (1 + 0.05 * Math.sin(3 * a + s) + 0.035 * Math.sin(5 * a + s * 2) + 0.02 * Math.sin(9 * a + s * 3))
}

export type Bridge = { from: IslandId; to: IslandId; ax: number; az: number; bx: number; bz: number }

function makeBridge(from: IslandId, to: IslandId): Bridge {
  const A = ISLANDS[from]
  const B = ISLANDS[to]
  const dx = B.x - A.x
  const dz = B.z - A.z
  const d = Math.hypot(dx, dz)
  const ux = dx / d
  const uz = dz / d
  const ra = coastRadius(A, Math.atan2(uz, ux)) * 0.86
  const rb = coastRadius(B, Math.atan2(-uz, -ux)) * 0.86
  return { from, to, ax: A.x + ux * ra, az: A.z + uz * ra, bx: B.x - ux * rb, bz: B.z - uz * rb }
}

export const BRIDGES: Bridge[] = (['lanterns', 'stars', 'cookie', 'lake', 'meadow', 'melody', 'grove'] as IslandId[]).map((id) =>
  makeBridge('hub', id),
)

export const BRIDGE_HALF_WIDTH = 0.62
export const PLAYER_RADIUS = 0.35
export const PLAYER_START = { x: 0, z: 4.6 }

/** Local → world helper for an island. */
export const at = (id: IslandId, lx: number, lz: number) => ({ x: ISLANDS[id].x + lx, z: ISLANDS[id].z + lz })

// ---------------------------------------------------------------- key spots
export const SPOTS = {
  // home
  gift: at('hub', 0, -1.4),
  pip: at('hub', 1.9, 1.3),
  mitthu: at('hub', -2.3, 1.1),
  mailbox: at('hub', 3.8, 2.8),
  well: at('hub', -4.4, -1.4),
  hubBench: at('hub', 4.6, -1.8),

  // blossom grove
  mochi: at('grove', 2.2, 2.8),
  oldTree: at('grove', -1.2, -1.8),
  groveTrees: [at('grove', 3.4, -4.4), at('grove', -4.8, -3.6), at('grove', -3.8, 4.4)],
  bushes: [
    at('grove', -3.6, -0.2),
    at('grove', -1.0, -4.4),
    at('grove', 2.2, -3.0),
    at('grove', 4.6, -0.6),
    at('grove', -4.6, 2.2),
    at('grove', -1.8, 3.8),
    at('grove', 0.8, 4.8),
    at('grove', 0.9, 0.6),
  ],
  /** Which bushes hide the baby bunnies */
  bunnyBushes: [1, 4, 7],

  // moon lake
  quack: at('lake', -2.0, 3.7),
  lakeWater: at('lake', 0.9, 0.3),
  lakeRadius: 3.4,
  boat: at('lake', 4.2, 3.2),

  // sleepy meadow
  biscuit: at('meadow', -0.6, 0.4),
  catAwakeSpot: at('meadow', -3.0, -1.8),
  meadowBench: at('meadow', -3.4, 2.6),

  // lantern garden
  hoot: at('lanterns', 2.6, 2.8),
  chest: at('lanterns', 0, -0.6),
  lanterns: [at('lanterns', -3.3, 0.2), at('lanterns', -1.4, -3.2), at('lanterns', 1.4, -3.2), at('lanterns', 3.3, 0.2)],

  // star lookout
  nova: at('stars', -1.6, -0.4),
  telescope: at('stars', 0.8, -0.9),

  // melody cove
  bao: at('melody', 1.8, 1.8),
  melodyPond: at('melody', -1.0, -0.8),
  melodyPondRadius: 2.5,

  // cookie cliff
  waddles: at('cookie', -0.4, 1.0),
  bakery: at('cookie', 1.6, -2.4),
  oven: at('cookie', -2.6, -2.4),
}

/** Lantern colours by slot (index into config.lanternOrder names). */
export const LANTERN_COLORS: Record<string, string> = {
  pink: '#ff7eb3',
  gold: '#ffc94d',
  blue: '#5fb8ff',
  lavender: '#b892ff',
}
/** Colour name of each lantern slot, left to right (shuffled vs the riddle). */
export const LANTERN_SLOTS = ['blue', 'pink', 'lavender', 'gold'] as const

export type Collider = { x: number; z: number; r: number }

export const COLLIDERS: Collider[] = [
  { ...SPOTS.gift, r: 0.95 },
  { ...SPOTS.pip, r: 0.45 },
  { ...SPOTS.mitthu, r: 0.35 },
  { ...SPOTS.mailbox, r: 0.3 },
  { ...SPOTS.well, r: 0.95 },
  { ...SPOTS.hubBench, r: 0.8 },

  { ...SPOTS.mochi, r: 0.4 },
  { ...SPOTS.oldTree, r: 1.0 },
  ...SPOTS.groveTrees.map((t) => ({ ...t, r: 0.35 })),
  ...SPOTS.bushes.map((b) => ({ ...b, r: 0.55 })),

  { ...SPOTS.quack, r: 0.35 },
  { ...SPOTS.lakeWater, r: SPOTS.lakeRadius },
  { ...SPOTS.boat, r: 0.7 },

  { ...SPOTS.biscuit, r: 0.55 },
  { ...SPOTS.meadowBench, r: 0.8 },

  { ...SPOTS.hoot, r: 0.45 },
  { ...SPOTS.chest, r: 0.7 },
  ...SPOTS.lanterns.map((l) => ({ ...l, r: 0.4 })),

  { ...SPOTS.nova, r: 0.4 },
  { ...SPOTS.telescope, r: 0.6 },

  { ...SPOTS.bao, r: 0.5 },
  { ...SPOTS.melodyPond, r: SPOTS.melodyPondRadius },

  { ...SPOTS.waddles, r: 0.4 },
  { ...SPOTS.bakery, r: 1.7 },
  { ...SPOTS.oven, r: 0.7 },
]

/** Is a point on solid ground (an island or a bridge)? */
export function isWalkable(x: number, z: number) {
  for (const isl of ISLAND_LIST) {
    const dx = x - isl.x
    const dz = z - isl.z
    const d = Math.hypot(dx, dz)
    if (d < coastRadius(isl, Math.atan2(dz, dx)) * 0.88) return true
  }
  for (const b of BRIDGES) {
    const vx = b.bx - b.ax
    const vz = b.bz - b.az
    const len2 = vx * vx + vz * vz
    const t = Math.max(-0.1, Math.min(1.1, ((x - b.ax) * vx + (z - b.az) * vz) / len2))
    const px = b.ax + vx * t
    const pz = b.az + vz * t
    if (Math.hypot(x - px, z - pz) < BRIDGE_HALF_WIDTH - 0.12) return true
  }
  return false
}

export function islandAt(x: number, z: number): Island | null {
  for (const isl of ISLAND_LIST) {
    if (Math.hypot(x - isl.x, z - isl.z) < isl.R * 0.92) return isl
  }
  return null
}

/** Free of colliders (for scattering grass / flowers). */
export function isClear(x: number, z: number, pad = 0.3) {
  return COLLIDERS.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + pad)
}

/** Deterministic random so the world looks the same every visit. */
export function seeded(seed: number) {
  let s = (Math.abs(Math.floor(seed * 9973)) % 2147483646) + 1
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** One signpost beside each bridge on the home island, pointing the way. */
export const SIGNS = BRIDGES.map((b) => {
  const dx = b.bx - b.ax
  const dz = b.bz - b.az
  const d = Math.hypot(dx, dz)
  const ux = dx / d
  const uz = dz / d
  // step back onto the island and to the right of the path
  return {
    to: b.to,
    x: b.ax - ux * 0.9 - uz * 1.15,
    z: b.az - uz * 0.9 + ux * 1.15,
    yaw: Math.atan2(ux, uz),
  }
})
