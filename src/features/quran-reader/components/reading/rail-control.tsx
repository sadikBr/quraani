import Slider from '@react-native-community/slider';

export interface RailControlProps { value: number; steps: number; label: string; valueText: string; onChange: (value: number) => void }

/** What is dragged over a rail, unseen: the system's own slider, from the right. */
export function RailControl({ value, steps, label, valueText, onChange }: RailControlProps) {
  return <Slider accessibilityLabel={label} accessibilityValue={{ min: 0, max: steps, now: Math.round(value * steps), text: valueText }} minimumValue={0} maximumValue={steps} step={1} value={Math.round(value * steps)} tapToSeek
    inverted style={{ width: '100%', height: 44, direction: 'ltr' }} minimumTrackTintColor="transparent" maximumTrackTintColor="transparent" thumbTintColor="transparent" onValueChange={(step) => onChange(step / steps)} />;
}
