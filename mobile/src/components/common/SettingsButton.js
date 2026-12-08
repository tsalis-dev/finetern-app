import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import AppIcon from './AppIcon';
import { colors, surfaces } from '../../utils/theme';

export default function SettingsButton({ navigation }) {
  return <Pressable accessibilityRole="button" accessibilityLabel="Pengaturan"
    onPress={() => navigation.navigate('AccountSettings')}
    style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
    <AppIcon name="settings" size={22} />
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { ...surfaces.control, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.primaryLight },
});
