import type { RailControlProps } from './rail-control';

/** The same on the web: a range input, unseen over the rail. */
export function RailControl({ value, steps, label, valueText, onChange }: RailControlProps) {
  return <input type="range" min={0} max={steps} step={1} value={Math.round(value * steps)} dir="rtl" aria-label={label} aria-valuetext={valueText}
    style={{ opacity: 0, width: '100%', height: 44, margin: 0, cursor: 'pointer', touchAction: 'pan-y' }} onChange={(event) => onChange(Number(event.currentTarget.value) / steps)} />;
}
