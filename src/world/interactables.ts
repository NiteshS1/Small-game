import { config, type NpcId } from '../config'
import { allCollected, getState, isBusy, showToast, type GameState } from '../store'
import { LANTERN_SLOTS, SIGNS, SPOTS } from './layout'
import { lightLantern, lookThroughTelescope, openGift, rustleBush, talkTo } from './quests'

export type Interactable = {
  id: string
  x: number
  z: number
  /** How close she has to stand */
  r: number
  /** Prompt text, or null when there is nothing to do here right now */
  label: (s: GameState) => string | null
  act: () => void
}

const D = config.decoys

const decoy = (id: string, p: { x: number; z: number }, r: number, label: string, line: string): Interactable => ({
  id,
  x: p.x,
  z: p.z,
  r,
  label: () => label,
  act: () => showToast(line),
})

const npc = (id: NpcId, r = 1.5, verb = 'Talk to'): Interactable => ({
  id: `npc-${id}`,
  ...SPOTS[id],
  r,
  label: () => `${verb} ${config.characters[id].name}`,
  act: () => talkTo(id),
})

const LANTERN_NAMES: Record<string, string> = { pink: 'pink', gold: 'golden', blue: 'blue', lavender: 'lavender' }

export const INTERACTABLES: Interactable[] = [
  // home
  {
    id: 'gift',
    ...SPOTS.gift,
    r: 1.9,
    label: (s) => (allCollected(s) ? 'Open the gift' : 'Look at the gift'),
    act: openGift,
  },
  npc('pip'),
  npc('mitthu', 1.4),
  decoy('mailbox', SPOTS.mailbox, 1.1, 'Check the mailbox', D.mailbox),
  decoy('well', SPOTS.well, 1.8, 'Peek into the well', D.well),
  decoy('hubBench', SPOTS.hubBench, 1.5, 'Sit on the bench', D.bench),
  ...SIGNS.map((s) =>
    decoy(`sign-${s.to}`, s, 1.0, 'Read the sign', `Is taraf: ${config.islands[s.to].name}. ${D.sign}`),
  ),

  // blossom grove
  npc('mochi'),
  ...SPOTS.bushes.map(
    (b, i): Interactable => ({
      id: `bush-${i}`,
      ...b,
      r: 1.2,
      label: (s) => (s.bunniesFound.includes(i) ? null : 'Rustle the bush'),
      act: () => rustleBush(i),
    }),
  ),
  decoy('oldTree', SPOTS.oldTree, 1.9, 'Look at the old tree', 'Purana, pyaara ped. Isne bahut saari love stories dekhi hain.'),

  // moon lake
  npc('quack'),
  decoy('boat', SPOTS.boat, 1.6, 'Look at the boat', D.boat),

  // sleepy meadow
  { ...npc('biscuit', 1.5), label: (s) => (s.quests.biscuit >= 3 ? 'Pet Biscuit' : s.hasFish ? 'Give Biscuit the fish' : 'Wake up Biscuit') },
  decoy('meadowBench', SPOTS.meadowBench, 1.5, 'Sit on the bench', D.bench),

  // lantern garden
  npc('hoot'),
  ...SPOTS.lanterns.map(
    (p, i): Interactable => ({
      id: `lantern-${i}`,
      ...p,
      r: 1.25,
      label: (s) => (s.chestOpen || s.lanternsLit.includes(i) ? null : `Light the ${LANTERN_NAMES[LANTERN_SLOTS[i]]} lantern`),
      act: () => lightLantern(i),
    }),
  ),
  {
    id: 'chest',
    ...SPOTS.chest,
    r: 1.5,
    label: (s) => (s.quests.hoot >= 3 ? null : s.chestOpen ? 'Look in the chest' : 'Try the chest'),
    act: () => (getState().chestOpen ? talkTo('hoot') : showToast('Chest locked hai. Lanterns sahi order mein jalao.')),
  },

  // star lookout
  npc('nova'),
  { id: 'telescope', ...SPOTS.telescope, r: 1.5, label: () => 'Look through the telescope', act: lookThroughTelescope },

  // melody cove
  npc('bao'),
  decoy('mushroom', { x: SPOTS.bao.x - 3.2, z: SPOTS.bao.z + 1.6 }, 1.0, 'Touch the mushroom', D.mushroom),

  // cookie cliff
  npc('waddles'),
  decoy('oven', SPOTS.oven, 1.4, 'Smell the oven', D.oven),
]

/** Trigger whatever she is standing next to. Also used by the on-screen button. */
export function interact() {
  const s = getState()
  if (isBusy(s) || !s.nearby) return
  INTERACTABLES.find((i) => i.id === s.nearby!.id)?.act()
}
