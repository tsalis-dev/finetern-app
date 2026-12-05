import React, { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppIcon from './AppIcon';
import { hapticSelection } from '../../utils/haptics';
import { borderRadius, colors, fonts, spacing, typography } from '../../utils/theme';

export default function FloatingTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  if (keyboardVisible) return null;
  return <View style={[styles.space, { paddingBottom: Math.max(insets.bottom, 8) + 8 }]}>
    <View style={styles.bar}>
      {state.routes.map((route, index) => {
        const options = descriptors[route.key].options;
        const selected = state.index === index;
        const color = selected ? colors.primary : colors.textSecondary;
        return <Pressable key={route.key} accessibilityRole="tab"
          accessibilityLabel={options.tabBarLabel} accessibilityState={{ selected }}
          onPress={() => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!selected && !event.defaultPrevented) {
              hapticSelection();
              navigation.navigate(route.name, route.params);
            }
          }}
          onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
          style={({ pressed }) => [styles.tab, selected && styles.tabActive, pressed && styles.pressed]}>
          <AppIcon name={options.tabBarIconName} size={21} color={color} />
          <Text numberOfLines={1} style={[styles.label, { color }, selected && styles.selected]}>{options.tabBarLabel}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  space: {
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingTop: 6,
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: borderRadius.full,
    padding: 5,
    gap: 2,
    elevation: 5,
    shadowColor: colors.textPrimary,
    shadowOpacity: 0.09,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  tab: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: spacing.xs,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  tabActive: {
    backgroundColor: colors.primaryLight,
  },
  label: {
    ...typography.bodySmall,
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
  selected: {
    fontFamily: fonts.bold,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
});
