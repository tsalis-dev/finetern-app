import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import FormScreen from '../../components/common/FormScreen';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

const privacy = {
  siswa: {
    copy: 'Saat kamu menyetujui berbagi data dan mengirim lamaran, industri tujuan dapat membuka profil dasar dan karya relevan. Akses industri berakhir jika lamaran ditarik atau ditolak.',
    label: 'Buka lamaran saya', destination: ['MyApplications'],
  },
  sekolah: {
    copy: 'Guru memeriksa pengajuan dan karya dari siswa di sekolahnya. Pemantauan lamaran mencakup status dan catatan seleksi siswa.',
    label: 'Buka lamaran siswa', destination: ['SchoolApplications'],
  },
  industri: {
    copy: 'Profil dan karya relevan dapat dibuka setelah siswa menyetujui berbagi data saat melamar. Akses berakhir jika lamaran ditarik atau ditolak. Catatan seleksi dapat dibaca siswa dan sekolahnya.',
    label: 'Buka daftar pelamar', destination: ['IndustryRoot', { screen: 'Pelamar' }],
  },
};

export default function SettingsScreen({ navigation }) {
  const user = useAuthStore(state => state.user);
  const [badge, setBadge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const loadRequest = useRef(null);
  const savingRef = useRef(false);

  const load = useCallback(async () => {
    if (savingRef.current) return;
    loadRequest.current?.abort();
    const request = new AbortController();
    loadRequest.current = request;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/settings', { signal: request.signal });
      if (!request.signal.aborted) setBadge(data.activityBadgeEnabled);
    } catch (failure) {
      if (!request.signal.aborted) setError(failure.message);
    } finally {
      if (loadRequest.current === request) {
        loadRequest.current = null;
        if (!request.signal.aborted) setLoading(false);
      }
    }
  }, []);

  useFocusEffect(useCallback(() => {
    load();
    return () => loadRequest.current?.abort();
  }, [load]));

  const setActivityBadge = async activityBadgeEnabled => {
    if (loadRequest.current || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError('');
    try {
      const { data } = await api.patch('/settings', { activityBadgeEnabled });
      setBadge(data.activityBadgeEnabled);
    } catch (failure) {
      setError(failure.message);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const sharing = privacy[user?.role];
  return <FormScreen title="Pengaturan" onBack={() => navigation.goBack()}>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>Keamanan</Text>
      <PrimaryButton title="Ganti kata sandi" variant="secondary" onPress={() => navigation.navigate('ChangePassword')} />
    </View>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>Aktivitas</Text>
      {badge === null && loading ? <ActivityIndicator accessibilityLabel="Memuat pengaturan aktivitas" color={colors.primary} /> : null}
      {badge !== null ? <View style={styles.preference}>
        <View style={styles.copy}>
          <Text style={typography.control}>Tanda belum dibaca</Text>
          <Text style={typography.bodyMedium}>Titik pada lonceng Beranda</Text>
        </View>
        <Switch accessibilityLabel="Tanda belum dibaca" disabled={loading || saving} value={badge} onValueChange={setActivityBadge}
          trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.white}
          ios_backgroundColor={colors.border} />
      </View> : null}
      {error ? <>
        <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
        <PrimaryButton title="Muat ulang pengaturan" variant="secondary" onPress={load} disabled={loading || saving} />
      </> : null}
    </View>
    {sharing ? <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>Privasi dan berbagi data</Text>
      <Text style={typography.bodyMedium}>{sharing.copy}</Text>
      {user.canUseApp ? <PrimaryButton title={sharing.label} variant="outline"
        onPress={() => navigation.navigate(...sharing.destination)} /> : null}
    </View> : null}
    <PrimaryButton title="Pusat Bantuan" variant="secondary" onPress={() => navigation.navigate('Help')} />
  </FormScreen>;
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, gap: spacing.sm },
  title: { ...typography.titleSmall, fontWeight: '700' },
  preference: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
  copy: { flex: 1 },
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
