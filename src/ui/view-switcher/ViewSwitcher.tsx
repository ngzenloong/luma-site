import type { ReactNode } from 'react';
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components';
import { PressButton, Button } from '../button/Button';
import './view-switcher.css';

type Props<T extends string> = {
  label: string;
  items: readonly T[];
  selected: NoInfer<T> | undefined;
  isDisabled?: boolean;
  onSelect: (value: T, index: number) => void;
  hidden?: boolean;
} & (
  | { variant: 'tabs'; children: ReactNode; toggle?: never; density?: 'compact' }
  | { variant: 'tabs' | 'navigation'; toggle: true; density?: 'compact'; children?: never }
  | {
      variant: 'navigation' | 'segmented' | 'filter';
      toggle?: never;
      density?: never;
      children?: never;
    }
);

export function ViewSwitcher<T extends string>({
  label,
  items,
  selected,
  onSelect,
  variant,
  density,
  toggle,
  children,
  hidden,
  isDisabled,
}: Props<T>) {
  // Output swaps documents. Before/After changes a setting on the same canvas.
  if (variant === 'tabs' && !toggle) {
    const active = selected && items.includes(selected) ? selected : items[0];
    return (
      <Tabs
        className="view-tabs"
        selectedKey={active}
        isDisabled={isDisabled}
        onSelectionChange={(key) => {
          const index = items.findIndex((item) => item === key);
          if (index !== -1) onSelect(items[index], index);
        }}
      >
        <TabList
          data-ui="view-switcher"
          data-variant={variant}
          data-density={density}
          aria-label={label}
          hidden={hidden}
        >
          {items.map((item, index) => (
            <Tab
              key={item}
              id={item}
              onPress={item === active ? () => onSelect(item, index) : undefined}
            >
              {item}
            </Tab>
          ))}
        </TabList>
        {items.map((item) => (
          <TabPanel key={item} id={item} className="view-panel">
            {item === active && children}
          </TabPanel>
        ))}
      </Tabs>
    );
  }
  const navigation = variant === 'navigation' && !toggle;
  const Root = navigation ? 'nav' : 'div';
  return (
    <Root
      data-ui="view-switcher"
      data-variant={variant}
      data-density={density}
      role={navigation ? undefined : 'group'}
      aria-label={label}
      hidden={hidden}
    >
      {items.map((item, index) => {
        const active = item === selected;
        const select = () => onSelect(item, index);
        return variant === 'filter' ? (
          <Button
            key={item}
            size="sm"
            label={item}
            variant={active ? 'secondary' : 'ghost'}
            isDisabled={isDisabled}
            aria-pressed={active}
            onPress={select}
          />
        ) : (
          <PressButton
            key={item}
            isDisabled={isDisabled}
            aria-current={navigation && active ? 'step' : undefined}
            aria-pressed={navigation ? undefined : active}
            onPress={select}
          >
            {item}
          </PressButton>
        );
      })}
    </Root>
  );
}
