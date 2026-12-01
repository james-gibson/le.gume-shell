/**
 * Isotopes as compounds, named after pickles.
 *
 * A shortcut is the isotope's address plus whatever slots are already bound.
 * The empty values are the questions the agent asks. No resolver service: the
 * URL is the address, the page is the expansion.
 */

export type IsotopeSlot = {
  /** query-string key used in a shortcut */
  name: string
  /** the question the agent should ask when this slot is unbound */
  question: string
  example?: string
}

export type Isotope = {
  /** the pickle. Permanent once published — it is the slug and the URL segment. */
  name: string
  title: string
  summary: string
  slots: IsotopeSlot[]
  /** what the isotope assumes about its runtime and permissions — announced, not inferred */
  presumes: string[]
}

export const SITE_ORIGIN = 'https://james-gibson.github.io/le.gume-shell'

export const ISOTOPES: Isotope[] = [
  {
    name: 'dill',
    title: 'Dill — agree on a rotation without logging it',
    summary: 'Both sides compute floor(unix/5); the offset is the handshake, and only a disagreement is an event.',
    slots: [
      { name: 'tick', question: 'How many seconds wide is one tick?', example: '5' },
    ],
    presumes: ['synced-clock', 'no-storage', 'http-json-rpc'],
  },
  {
    name: 'gherkin',
    title: 'Gherkin — read a rate limit before you spend it',
    summary: 'One request that answers "how much is left, and when does it reset", cached until the reset.',
    slots: [
      { name: 'floor', question: 'At how many remaining requests should it warn?', example: '200' },
      { name: 'every', question: 'How often should it look?', example: '15m' },
    ],
    presumes: ['gh-cli', 'token:read', 'no-server', 'state-file'],
  },
  {
    name: 'piccalilli',
    title: 'Piccalilli — measure a blast radius with a flag',
    summary: 'Plant a random value, retrieve it through the surface only, and score the result by threat model.',
    slots: [
      { name: 'surface', question: 'Which MCP endpoint is under test?', example: 'http://127.0.0.1:PORT/mcp' },
      { name: 'model', question: 'Which boundary are you measuring: same-uid, other-uid, or off-host?', example: 'other-uid' },
    ],
    presumes: ['mcp-json-rpc', 'no-auth-needed', 'local-files', 'gh-cli'],
  },
]

export function isotopeShortcut(
  isotope: Isotope,
  bound: Partial<Record<string, string>> = {},
): string {
  const params = new URLSearchParams()
  for (const slot of isotope.slots) params.set(slot.name, bound[slot.name] ?? '')
  const query = params.toString()
  return `${SITE_ORIGIN}/isotopes/${isotope.name}/${query ? `?${query}` : ''}`
}

/** Slots the shortcut leaves for the agent to ask about. */
export function unboundSlots(
  isotope: Isotope,
  bound: Partial<Record<string, string>> = {},
): IsotopeSlot[] {
  return isotope.slots.filter((slot) => !bound[slot.name])
}
