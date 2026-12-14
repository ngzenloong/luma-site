import type { AgentId } from '../../demo/gallery';

export const forms = [
  {
    agent: 'design',
    name: 'Halo',
    description: 'An ember rim holds a cool blue core. Move closer and the center drifts.',
  },
  {
    agent: 'engineering',
    name: 'Prism',
    description:
      'Two prints of the same hexagon slide across one another, splitting white light into bands.',
  },
  {
    agent: 'content',
    name: 'Flare',
    description: 'A single bright point sends a fan of violet rays into the dark.',
  },
  {
    agent: 'security',
    name: 'Flux',
    description: 'Warm and cool fans of light meet at a single bright point.',
  },
  {
    agent: 'qa',
    name: 'Bloom',
    description: 'Six petals gather around a warm center, scattering light at their tips.',
  },
] as const satisfies readonly { agent: AgentId; name: string; description: string }[];

export function formFor(name: string) {
  const form = forms.find((candidate) => candidate.name === name);
  if (!form) throw new Error('Unknown light form ' + name);
  return form;
}
