import local from './landing.json' with { type: 'json' };
import { validateLanding } from './schema.ts';

export function loadLanding() {
  return validateLanding(local);
}
