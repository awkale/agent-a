/**
 * The Approach: Research, Strategy, Execution. Shared by the homepage and /approach.
 *
 * - `summary`: the one line under each step on the homepage.
 * - `lead`, `list`, `note`: the step's text on /approach: a lead-in line, a short list
 *   (no bullets, no end punctuation) and, for Research only, a line of small type under the list.
 */
export interface ApproachStep {
  name: string
  summary: string
  lead: string
  list: readonly string[]
  note?: string
}

export const APPROACH: readonly ApproachStep[] = [
  {
    name: 'Research',
    summary: 'Qual and quant research with your fans, category buyers and cultural experts.',
    lead: 'Qualitative and quantitative research with your fans, category buyers and cultural experts, to uncover:',
    list: [
      'The cultural shifts that matter',
      'The unwritten rules of your category',
      'The tensions in people’s lives',
      'What makes your brand unique',
    ],
    note: 'From in-home interviews and journals to national surveys.',
  },
  {
    name: 'Strategy',
    summary: 'A blueprint for your brand’s role, its world and how it shows up in the way we live.',
    lead: 'Turning those insights into a blueprint that distills:',
    list: [
      'Your brand’s role in people’s lives, communities and culture',
      'Its world, attitude, behavior and cues',
      'How and where it shows up in the way we live',
    ],
  },
  {
    name: 'Execution',
    summary: 'Hand-picked creative and production talent to fit the assignment.',
    lead: 'Hand-picking the right creative and production talent to fit the assignment, whether it’s:',
    list: [
      'A campaign, from first idea to finished film',
      'Branded entertainment, from web series to short films',
      'Experiences, online and in real life',
      'Cultural partnerships',
      'New products, from territory to concept',
    ],
  },
]
