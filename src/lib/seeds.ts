import { PAGES, type Page } from './content'

/**
 * The lab operator is the only audience this child seed claims. Generic seed
 * guidance stays in the parent le.gume site; this registry exists so the lab
 * pages can declare their reader and derive the shelf from that declaration.
 */
export type Seed = {
  /** the slug of its page in /seeds, and the id used in frontmatter */
  id: string
  title: string
  audience: string
  assumes: string
  teaches: string[]
  entry: string
  rung: number
  touches: string
}

export const SCALE: Record<number, { label: string; touches: string }> = {
  3: { label: 'Operate', touches: 'runs the lab and delegates the parts that repeat' },
}

export const SEEDS: Seed[] = [
  {
    id: 'lab-operator',
    title: 'The lab operator',
    audience: 'Someone who has found the lab and needs to know what is running before touching it.',
    assumes: 'A shell, one machine, and no fear of a JSON-RPC POST.',
    teaches: [
      'how to tell a dead peer from a rotated one',
      'which calls are reads, which are writes, and which spend a credential',
      'what a rotation is allowed to disturb, and what it must keep',
      'where to start when a wrapper, service or MCP surface stops answering',
    ],
    entry: '/guides/find-the-alarm',
    rung: 3,
    touches: 'runs the lab and delegates the parts that repeat',
  },
]

export function getSeed(id: string): Seed | undefined {
  return SEEDS.find((seed) => seed.id === id)
}

/** Pages that declare this seed, in section order. */
export function seedMembers(id: string): Page[] {
  const seed = getSeed(id)
  if (!seed) return []
  return PAGES.filter((page) => page.seeds.includes(id))
}

/** Seeds a page belongs to. */
export function seedsOf(page: Page): Seed[] {
  return page.seeds.map(getSeed).filter((seed): seed is Seed => !!seed)
}

/** The rung, with the seeds that sit on it. */
export function scale(): { level: number; label: string; touches: string; seeds: Seed[] }[] {
  return Object.entries(SCALE)
    .map(([level, step]) => ({
      level: Number(level),
      ...step,
      seeds: SEEDS.filter((seed) => seed.rung === Number(level)),
    }))
    .sort((a, b) => a.level - b.level)
}
