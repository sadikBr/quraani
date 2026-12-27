import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { pagesBack } from './way-back';

/**
 * The way back from a goal's page, or from choosing a new one: to the page it was opened from (the
 * goals in the menu, today, Ramadan…), whichever it was; to the goals' tab when it was opened alone. The
 * phone's own back button goes the same way.
 */
export function useGoalBack(): () => void {
  const navigation = useNavigation();
  const back = useCallback(() => {
    const state = navigation.getState();
    const pages = state ? pagesBack(state.routes, state.index) : 0;
    if (pages) router.dismiss(pages); else router.replace({ pathname: '/home', params: { tab: 'goals' } });
  }, [navigation]);
  useFocusEffect(useCallback(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => listener.remove();
  }, [back]));
  return back;
}
