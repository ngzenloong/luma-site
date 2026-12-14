import { Link as AriaLink, type LinkProps } from 'react-aria-components';
import type { Ref } from 'react';
import { Icon } from '../Icon';
import './link.css';

type Props = Pick<LinkProps, 'onPress'> & {
  label: string;
  href: string;
  ref?: Ref<HTMLAnchorElement>;
  'data-fade'?: boolean;
} & (
    | { kind: 'external' | 'download'; target?: never; direction?: never }
    | { kind: 'internal'; target?: '_top'; direction?: 'forward' | 'up' }
  );

export function Link({
  kind,
  href,
  label,
  target,
  direction = 'forward',
  ref,
  onPress,
  'data-fade': fade,
}: Props) {
  const external = kind === 'external';
  return (
    <AriaLink
      ref={ref}
      data-ui="link"
      data-kind={kind}
      data-fade={fade}
      href={href}
      target={external ? '_blank' : target}
      rel={external ? 'noopener noreferrer' : undefined}
      download={kind === 'download' || undefined}
      onPress={onPress}
    >
      {kind === 'internal' ? (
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
