import React from 'react';
import { Image, Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PrimaryButton from './PrimaryButton';
import { colors, spacing, typography } from '../../utils/theme';

export default function EvidencePreviewModal({ preview, onClose }) {
  if (!preview) return null;
  return <Modal visible transparent={false} animationType="fade" onRequestClose={onClose}>
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>{preview.title || 'Pratinjau bukti'}</Text>
      </View>
      <View style={styles.stage}>
        <Image source={{ uri: preview.uri }} resizeMode="contain" style={styles.image}
          accessibilityLabel={preview.title || 'Gambar bukti karya'} />
      </View>
      <View style={styles.actions}>
        {preview.openExternal ? <PrimaryButton title="Buka di aplikasi lain" variant="secondary"
          onPress={() => { preview.openExternal().catch(() => {}); }} /> : null}
        <PrimaryButton title="Tutup" onPress={onClose} />
      </View>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background, padding: spacing.lg, gap: spacing.md },
  header: { alignItems: 'center' },
  title: typography.titleMedium,
  stage: { flex: 1, backgroundColor: colors.surfaceElevated, borderRadius: 16, overflow: 'hidden', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  actions: { gap: spacing.sm },
});
