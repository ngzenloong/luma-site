import { TextField, Input, TextArea, Label, FieldError } from 'react-aria-components';
import type { KeyboardEventHandler, Ref } from 'react';
import './field.css';

type EntryProps = { placeholder: string; maxLength?: number };
type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
} & (
  | { variant: 'labeled'; multiline: boolean; error?: string; isDisabled?: boolean }
  | (EntryProps & {
      variant: 'message';
      surface: 'workspace' | 'dialog';
      onKeyDown: KeyboardEventHandler<HTMLTextAreaElement>;
    })
  | (EntryProps & {
      variant: 'command' | 'search';
      inputRef?: Ref<HTMLInputElement>;
      onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
    })
);

export function Field(props: Props) {
  const { label, variant, value, onChange } = props;
  if (variant === 'labeled') {
    return (
      <TextField
        data-ui="field"
        data-variant={variant}
        value={value}
        onChange={onChange}
        isDisabled={props.isDisabled}
        isInvalid={!!props.error}
      >
        <Label>{label}</Label>
        {props.multiline ? <TextArea rows={3} /> : <Input />}
        <FieldError>{props.error}</FieldError>
      </TextField>
    );
  }
  const { placeholder, maxLength } = props;
  return (
    <TextField
      aria-label={label}
      data-ui="field"
      data-variant={variant}
      data-surface={variant === 'message' ? props.surface : undefined}
      value={value}
      onChange={onChange}
    >
      {variant === 'message' ? (
        <TextArea
          rows={1}
          placeholder={placeholder}
          maxLength={maxLength}
          onKeyDown={props.onKeyDown}
        />
      ) : (
        <Input
          ref={props.inputRef}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete={variant === 'command' ? 'off' : undefined}
          spellCheck={variant === 'command' ? false : undefined}
          onKeyDown={props.onKeyDown}
        />
      )}
    </TextField>
  );
}
