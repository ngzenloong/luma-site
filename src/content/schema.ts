import { script } from '../demo/gallery.ts';
import { z } from 'zod';
import { limits as max } from './limits.ts';

const text = (limit: number) =>
  z
    .string()
    .trim()
    .min(1, 'Enter some text.')
    .max(limit, 'Use ' + limit + ' characters or fewer.')
    .regex(/^[^\r\n]+$/, 'Use a single paragraph');
const feature = z.object({
  heading: text(max.heading),
  description: text(max.description),
});
const tool = z.object({ title: text(max.toolTitle), description: text(max.description) });

export const landingSchema = z.object({
  meta: z.object({ title: text(max.metaTitle), description: text(max.metaDescription) }),
  hero: z.object({
    first: text(max.heroLine),
    second: text(max.heroLine),
    description: text(max.intro),
    question: text(max.question),
  }),
  features: z.object({
    desktop: feature,
    plan: feature,
    cloud: feature,
    tools: feature,
    team: feature,
  }),
  tools: z.object({ search: tool, history: tool, mobile: tool }),
  dialogue: z.record(
    z.enum(
      Object.values(script)
        .flat()
        .map((beat) => beat.id),
    ),
    text(max.dialogue),
  ),
  access: z.object({
    heading: text(max.question),
    action: text(max.action),
  }),
});

export type LandingCopy = z.infer<typeof landingSchema>;
export type FeatureCopy = LandingCopy['features']['desktop'];

export class LandingValidationError extends Error {}

export function describeIssue({ path, message }: { path: PropertyKey[]; message: string }) {
  return path.length ? path.join('.') + ' · ' + message : message;
}

export function validateLanding(value: unknown) {
  const result = landingSchema.safeParse(value);
  if (result.success) return result.data;
  const issues = result.error.issues.map(describeIssue);
  throw new LandingValidationError('Check the landing page content.\n' + issues.join('\n'));
}
