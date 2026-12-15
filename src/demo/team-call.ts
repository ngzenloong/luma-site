import type { AgentId } from './gallery.ts';

export const call = [
  { by: 'engineering', line: 'What if we built a lamp that shows our test results?', seconds: 4.8 },
  { by: 'design', line: 'Green when they pass. Warm coral when they fail.', seconds: 4.5 },
  { by: 'content', line: 'Let’s call it Mood Lighting.', seconds: 3.5 },
  { by: 'security', line: 'Read-only access. The lamp can’t merge code.', seconds: 4.4 },
  { by: 'qa', line: 'I broke a test. It’s very cozy in here.', seconds: 4 },
] as const satisfies readonly { by: AgentId; line: string; seconds: number }[];
