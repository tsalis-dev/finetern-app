import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

const canVibrate = () => Platform.OS === 'ios' || Platform.OS === 'android';

export function hapticSelection() {
  if (!canVibrate()) return;
  try {
    const promise = Haptics.selectionAsync?.();
    if (promise && typeof promise.catch === 'function') promise.catch(() => {});
  } catch {
    // Ignore on unsupported devices or test environments.
  }
}

export function hapticImpact(style = 'light') {
  if (!canVibrate()) return;
  const styles = Haptics.ImpactFeedbackStyle || {};
  const mapped = style === 'heavy'
    ? styles.Heavy
    : style === 'medium'
      ? styles.Medium
      : styles.Light;
  if (!mapped) return;
  try {
    const promise = Haptics.impactAsync?.(mapped);
    if (promise && typeof promise.catch === 'function') promise.catch(() => {});
  } catch {
    // Ignore on unsupported devices or test environments.
  }
}

export function hapticNotify(type = 'success') {
  if (!canVibrate()) return;
  const types = Haptics.NotificationFeedbackType || {};
  const mapped = type === 'error'
    ? types.Error
    : type === 'warning'
      ? types.Warning
      : types.Success;
  if (!mapped) return;
  try {
    const promise = Haptics.notificationAsync?.(mapped);
    if (promise && typeof promise.catch === 'function') promise.catch(() => {});
  } catch {
    // Ignore on unsupported devices or test environments.
  }
}
