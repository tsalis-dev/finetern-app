import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { borderRadius, fonts } from '../../utils/theme';

const palettes = [
  { bg: '#F8EDF0', text: '#842D3E' }, // Finetern rose/burgundy
  { bg: '#F0E3CF', text: '#775321' }, // Warm amber/cream
  { bg: '#EAF4EE', text: '#276349' }, // Editorial sage
  { bg: '#EFEBF5', text: '#513B6B' }, // Muted plum
  { bg: '#F6EAE4', text: '#874329' }, // Terracotta sand
];

const ignoredPrefixes = new Set(['pt', 'cv', 'ud', 'pd', 'tbk']);

function initialsFrom(name) {
  const words = String(name || '')
    .replace(/[.,()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const meaningful = words.filter(word => !ignoredPrefixes.has(word.toLowerCase()));
  const source = meaningful.length ? meaningful : words;
  if (!source.length) return 'IN';
  if (source.length === 1) return source[0].slice(0, 2).toUpperCase();
  return (Array.from(source[0])[0] + Array.from(source[1])[0]).toUpperCase();
}

function paletteFor(name) {
  let hash = 0;
  const text = String(name || '');
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return palettes[hash % palettes.length];
}

export default function CompanyAvatar({ name, size = 42 }) {
  const palette = paletteFor(name);
  const initials = initialsFrom(name);
  return <View accessible={false}
    style={[styles.box, { width: size, height: size, borderRadius: borderRadius.md, backgroundColor: palette.bg }]}>
    <Text allowFontScaling={false} style={[styles.text, { color: palette.text, fontSize: Math.round(size * 0.36) }]}>
      {initials}
    </Text>
  </View>;
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.bold, letterSpacing: 0.4 },
});
