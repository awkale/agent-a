import type { Agent } from '../types'
import { placeholderImage } from './placeholder-image'

/** Fixture Agents, already in display order. */
export const fixtureAgents: Agent[] = [
  {
    id: 'agent-ada',
    name: 'Ada Fixture',
    title: 'Founder & Chief Strategist',
    bio: 'Ada has spent twenty years helping brands find the truth about their customers.',
    headshot: placeholderImage('Ada Fixture, headshot', 600, 600),
  },
  {
    id: 'agent-ben',
    name: 'Ben Fixture',
    title: 'Creative Director',
    bio: 'Ben turns insight into ideas, and ideas into work people remember.',
    headshot: placeholderImage('Ben Fixture, headshot', 600, 600),
  },
  {
    id: 'agent-cy',
    name: 'Cy Fixture',
    title: 'Head of Innovation',
    bio: 'Cy runs the studio sprints that take a brand from question to prototype.',
    headshot: placeholderImage('Cy Fixture, headshot', 600, 600),
  },
]
