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
  | { variant: 'tabs' | 'navigation'; density?: 'compact' }
  | { variant: 'segmented' | 'filter'; density?: never }
);

export function ViewSwitcher<T extends string>({
  label,
  items,
  selected,
  onSelect,
  variant,
  density,
  hidden,
  isDisabled,
}: Props<T>) {
  return (
    <div
      data-ui="view-switcher"
      data-variant={variant}
      data-density={density}
      role="group"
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
          <PressButton key={item} isDisabled={isDisabled} aria-pressed={active} onPress={select}>
            {item}
          </PressButton>
        );
      })}
    </div>
  );
}
