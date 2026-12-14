import { Icon, type IconName } from '../Icon';
import { ControlLabel } from '../ControlLabel';
import './status.css';

type Tone = 'neutral' | 'pending' | 'success' | 'warning' | 'error';
const icons: Partial<Record<Tone, IconName>> = {
  success: 'check',
  warning: 'issue',
  error: 'issue',
};

export function Status({ tone, label }: { tone: Tone; label: string }) {
  const icon = icons[tone];
  return (
    <output data-ui="status" data-tone={tone}>
      {tone === 'pending' && <span className="status-spinner" aria-hidden="true" />}
      {icon && <Icon name={icon} size="caption" />}
      <ControlLabel label={label} />
    </output>
  );
}
