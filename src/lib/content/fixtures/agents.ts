import type { Agent } from '../types'

/** Fixture Agents, already in display order. The first has a two-paragraph bio. */
export const fixtureAgents: Agent[] = [
  {
    id: 'agent-ada',
    name: 'Ada Fixture',
    title: 'Founder & Chief Strategist',
    bio: [
      'Ada has spent twenty years helping brands find the truth about their customers.',
      'Before Agent A she ran research for global drinks and beauty brands.',
    ],
  },
  {
    id: 'agent-ben',
    name: 'Ben Fixture',
    title: 'Creative Director',
    bio: ['Ben turns insight into ideas, and ideas into work people remember.'],
  },
  {
    id: 'agent-cy',
    name: 'Cy Fixture',
    title: 'Head of Innovation',
    bio: ['Cy runs the studio sprints that take a brand from question to prototype.'],
  },
]
