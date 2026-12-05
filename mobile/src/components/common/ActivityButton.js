import React, { useCallback, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import { borderRadius, colors, surfaces } from '../../utils/theme';
import AppIcon from './AppIcon';

export default function ActivityButton({ navigation }) {
  const [hasUnread, setHasUnread] = useState(false);
  useFocusEffect(useCallback(() => {
    let pending = null;
    const refresh = async () => {
      if (pending || (AppState.currentState && AppState.currentState !== 'active')) return;
      const request = new AbortController();
      pending = request;
      try {
        const { data } = await api.get('/activity/unread', { signal: request.signal });
        if (!request.signal.aborted) setHasUnread(data.hasUnread);
      } catch {
        // Keep the last known badge. The activity screen can show a retry.
      } finally {
        if (pending === request) pending = null;
      }
    };
    refresh();
    const timer = setInterval(refresh, 20000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => {
      pending?.abort();
      clearInterval(timer);
      subscription.remove();
    };
  }, []));

  return <Pressable accessibilityRole="button" accessibilityLabel={hasUnread ? 'Aktivitas, ada pembaruan belum dibaca' : 'Aktivitas'}
    onPress={() => navigation.navigate('Activity')} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
    <AppIcon name="bell" size={22} />
    {hasUnread ? <View style={styles.dot} /> : null}
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { ...surfaces.control, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 8, right: 8, width: 10, height: 10, borderRadius: borderRadius.full,
    backgroundColor: colors.primary, borderWidth: 1.5, borderColor: colors.surface },
  pressed: { backgroundColor: colors.primaryLight },
});
