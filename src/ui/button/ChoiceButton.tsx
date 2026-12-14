import type { ReactElement } from 'react';
import { ControlLabel } from '../ControlLabel';
import { PressButton } from './Button';
import './choice-button.css';

type Props = {
  label: string;
  selected: boolean;
  preview?: ReactElement;
  onPress: () => void;
};

export function ChoiceButton({ label, selected, preview, onPress }: Props) {
  return (
    <PressButton
      data-ui="choice"
      data-preview={preview ? true : undefined}
      aria-pressed={selected}
      onPress={onPress}
    >
      {preview}
      <ControlLabel label={label} />
    </PressButton>
  );
}
