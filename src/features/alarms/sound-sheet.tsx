import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { tryAlarmSound } from '@/features/prayers/athan-native';
import { usePrayers } from '@/features/prayers/provider';
import { PrayerSheet, SheetListHeading, SheetOption } from '@/features/prayers/sheet';
import { t } from '@/i18n';
import { SOUND_GROUPS, type AlarmSound } from './alarms';
import { soundKey } from './phone';

/** How long a sound plays when it is chosen: enough to hear a whole round of any. */
const TRY_MS = 12_000;

/** An alarm's sounds, each heard as it is chosen, until another is or the sheet closes. */
export function SoundSheet({ chosen, onChoose, onClose }: { chosen: AlarmSound; onChoose: (sound: AlarmSound) => void; onClose: () => void }) {
  const { state: { takbir } } = usePrayers();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => { clearTimeout(timer.current); tryAlarmSound(); }, []);
  const choose = (sound: AlarmSound) => {
    onChoose(sound);
    clearTimeout(timer.current);
    tryAlarmSound(soundKey(sound, takbir));
    timer.current = setTimeout(() => tryAlarmSound(), TRY_MS);
  };
  return <PrayerSheet tall title={t('alarms.sounds.title')} subtitle={t('alarms.sounds.subtitle')} onClose={onClose}>
    <View accessibilityRole="radiogroup" accessibilityLabel={t('alarms.sounds.title')}>
      {(['yours', 'nature', 'tones'] as const).map((group) => <View key={group}>
        <SheetListHeading title={t(`alarms.sounds.groups.${group}`)} />
        {SOUND_GROUPS[group].map((sound, i) => <SheetOption key={sound} first={i === 0} checked={sound === chosen} title={t(`alarms.sounds.${sound}.name`)}
          detail={sound === 'takbir' ? t('alarms.sounds.takbir.detail', { name: t(`prayers.takbirs.${takbir}.name`) }) : t(`alarms.sounds.${sound}.detail`)} onPress={() => choose(sound)} />)}
      </View>)}
    </View>
  </PrayerSheet>;
}
