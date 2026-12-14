export const checkStatuses = {
  pending: { tone: 'pending', label: 'Checking…' },
  unavailable: { tone: 'warning', label: 'Renderer unavailable' },
  fallback: { tone: 'warning', label: 'Fallback renderer' },
  failed: { tone: 'error', label: 'Needs attention' },
  passed: { tone: 'success', label: 'Idle and wake passed' },
  baseline: { tone: 'neutral', label: 'Baseline · still drawing' },
} as const;

export type CheckState = keyof typeof checkStatuses;
