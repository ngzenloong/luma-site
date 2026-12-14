import { Button as AriaButton, type ButtonProps } from 'react-aria-components';
import { useId, type ReactNode, type Ref } from 'react';
import { ControlLabel } from '../ControlLabel';
import './button.css';

type OwnedAppearance = { className?: never; style?: never; render?: never };
type PressButtonProps = Omit<ButtonProps, keyof OwnedAppearance | 'children'> &
  OwnedAppearance & { children?: ReactNode; layout?: 'inline'; ref?: Ref<HTMLButtonElement> };

export function PressButton({
  layout,
  className: _class,
  style: _style,
  render: _render,
  ...props
}: PressButtonProps) {
  return <AriaButton {...props} data-press-layout={layout} />;
}

type ActionProps = Omit<PressButtonProps, 'children' | 'layout'> &
  (
    | {
        variant?: 'primary' | 'secondary' | 'ghost';
        size?: 'sm' | 'md' | 'lg';
        serviceStatus?: never;
      }
    | { variant: 'ghost'; size: 'inline' | 'compact'; serviceStatus?: never }
    | { variant: 'text'; size: 'sm'; serviceStatus?: never }
    | { variant: 'service'; size?: 'md' | 'lg'; serviceStatus: 'running' | 'offline' }
  ) & {
    label: string;
    align?: 'center' | 'start';
    children?: never;
  };

export function Button({
  label,
  variant = 'primary',
  serviceStatus,
  size = 'md',
  align = 'center',
  ...props
}: ActionProps) {
  const statusId = useId();
  const describedBy = props['aria-describedby'];
  return (
    <PressButton
      {...props}
      aria-describedby={
        serviceStatus ? [describedBy, statusId].filter(Boolean).join(' ') : describedBy
      }
      data-ui="btn"
      data-variant={variant}
      data-service-status={serviceStatus}
      data-size={size}
      data-align={align}
    >
      <ControlLabel label={label} />
      {serviceStatus && (
        <span id={statusId} hidden>
          {serviceStatus === 'running' ? 'Service running' : 'Service offline'}
        </span>
      )}
    </PressButton>
  );
}

type IconButtonProps = Omit<PressButtonProps, 'layout'> & {
  children: ReactNode;
  'aria-label': string;
} & (
    | { size?: 'standard' | 'toolbar' | 'compact' | 'condensed'; iconSize?: 'sm' | 'lg' }
    | { size: 'send'; iconSize?: never }
  );
export function IconButton({ size = 'standard', iconSize = 'sm', ...props }: IconButtonProps) {
  return (
    <PressButton {...props} data-ui="icon-button" data-size={size} data-icon-size={iconSize} />
  );
}
