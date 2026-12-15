import { Link as AriaLink, type LinkProps } from 'react-aria-components';
import type { Ref } from 'react';
import { buttonAttributes, iconButtonAttributes, type ButtonSize } from '../button/Button';
import { ControlLabel } from '../ControlLabel';
import { Icon, type IconName } from '../Icon';
import './link.css';

type TextLink = { variant?: never; size?: never; icon?: never; align?: never };
type ExternalAppearance =
  | TextLink
  | { variant: 'primary' | 'secondary'; size?: ButtonSize; icon?: never; align?: never }
  | { icon: IconName; align?: 'start' | 'center' | 'end'; variant?: never; size?: never };

type Props = Pick<LinkProps, 'onPress'> & {
  label: string;
  href: string;
  ref?: Ref<HTMLAnchorElement>;
  'data-fade'?: boolean;
} & (
    | ({ kind: 'external'; target?: never; direction?: never } & ExternalAppearance)
    | ({ kind: 'download'; target?: never; direction?: never } & TextLink)
    | ({ kind: 'internal'; target?: '_top'; direction?: 'forward' | 'up' } & TextLink)
  );

export function Link({
  kind,
  href,
  label,
  target,
  variant,
  icon,
  align,
  size,
  direction = 'forward',
  ref,
  onPress,
  'data-fade': fade,
}: Props) {
  const external = kind === 'external';
  const button = external && variant;
  const glyph = external && !button && icon;
  const appearance = button
    ? buttonAttributes(button, size ?? 'md')
    : glyph
      ? iconButtonAttributes('standard', 'lg', align)
      : { 'data-ui': 'link' };
  return (
    <AriaLink
      ref={ref}
      {...appearance}
      aria-label={glyph ? label : undefined}
      data-kind={kind}
      data-fade={fade}
      href={href}
      target={external ? '_blank' : target}
      rel={external ? 'noopener noreferrer' : undefined}
      download={kind === 'download' || undefined}
      onPress={onPress}
    >
      {glyph ? (
        <Icon name={glyph} />
      ) : button ? (
        <ControlLabel label={label} />
      ) : kind === 'internal' ? (
        <>
          <span>{label}</span>
          <Icon name={direction === 'up' ? 'up' : 'arrow'} size="inline" />
        </>
      ) : (
        label
      )}
    </AriaLink>
  );
}
