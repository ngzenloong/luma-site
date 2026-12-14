import './slider.css';

type Props = { label: string; value: number; onChange: (value: number) => void; max?: number };
export function Slider({ label, value, onChange, max = 100 }: Props) {
  return (
    <input
      data-ui="slider"
      type="range"
      aria-label={label}
      min={0}
      max={max}
      step={1}
      value={value}
      onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
    />
  );
}
