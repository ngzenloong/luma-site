import type { ComponentProps } from 'react';
import type { Button, IconButton, PressButton } from '../src/ui/button/Button';
import type { ChoiceButton } from '../src/ui/button/ChoiceButton';
import type { Field } from '../src/ui/field/Field';
import type { ViewSwitcher } from '../src/ui/view-switcher/ViewSwitcher';
import type { Link } from '../src/ui/link/Link';
import type { ControlLabel } from '../src/ui/ControlLabel';
import type { Status } from '../src/ui/status/Status';
import type { Toolbar } from '../src/workspace/toolbar/Toolbar';
import type { Bot } from '../src/rendering/light-forms/Bot';

type PublicProps = ComponentProps<typeof Button | typeof IconButton | typeof PressButton>;
type MustBeNever<T extends never> = T;
type Appearance = 'className' | 'style' | 'render';

export type NoAppearanceOverrides = MustBeNever<
  | NonNullable<PublicProps[Appearance]>
  | Extract<keyof ComponentProps<typeof Link>, Appearance>
  | Extract<keyof ComponentProps<typeof ChoiceButton>, Appearance>
  | Extract<keyof ComponentProps<typeof Field>, Appearance>
  | Extract<keyof ComponentProps<typeof ViewSwitcher>, Appearance>
  | Extract<keyof ComponentProps<typeof ControlLabel>, Appearance>
  | Extract<keyof ComponentProps<typeof Status>, Appearance>
  | Extract<keyof ComponentProps<typeof Toolbar>, Appearance>
  | Extract<keyof ComponentProps<typeof Bot>, Appearance>
>;

export type NoInjectedButtonChildren = MustBeNever<
  NonNullable<ComponentProps<typeof Button>['children']>
>;

export type OnlyInternalLinksHaveDirection = MustBeNever<
  NonNullable<Exclude<ComponentProps<typeof Link>, { kind: 'internal' }>['direction']>
>;

export type OnlyIconLinksAcceptGlyphs = MustBeNever<
  NonNullable<Exclude<ComponentProps<typeof Link>, { variant: 'icon' }>['icon']>
>;

export type MenuOwnsItsGlyphSize = MustBeNever<
  Extract<
    { size: 'menu'; iconSize: 'lg'; 'aria-label': string; children: string },
    ComponentProps<typeof IconButton>
  >
>;

export type OnlyParticipantsAndSpeakersCanBeActive = MustBeNever<
  NonNullable<Exclude<ComponentProps<typeof Bot>, { size: 'participant' | 'speaker' }>['active']>
>;
