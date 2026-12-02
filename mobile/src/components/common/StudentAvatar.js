import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import api from '../../api/axiosClient';
import { useAuthStore } from '../../store/useAuthStore';
import { colors } from '../../utils/theme';

export default function StudentAvatar({ size = 64, previewUri, showStored = true }) {
  const name = useAuthStore(state => state.user?.nama);
  const revision = useAuthStore(state => state.user?.profile?.photo_revision);
  const token = useAuthStore(state => state.token);
  const [failedUri, setFailedUri] = useState(null);
  const [storedPhoto, setStoredPhoto] = useState(null);
  const initials = name?.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase() || 'S';
  useEffect(() => {
    setStoredPhoto(null);
    if (!token || !revision) return;
    const controller = new AbortController();
    api.get('/profile/me/photo/' + revision, { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setStoredPhoto({ revision, uri: result.data });
    }).catch(() => {});
    return () => controller.abort();
  }, [revision, token]);
  const storedUri = showStored && storedPhoto?.revision === revision ? storedPhoto?.uri : null;
  const uri = previewUri || storedUri;
  return <View accessible={false} style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
    {uri && failedUri !== uri ? <Image key={previewUri || revision} accessible={false} style={styles.image}
      onError={() => setFailedUri(uri)} source={{ uri }} />
      : <Text accessible={false} allowFontScaling={false} style={[styles.initials, { fontSize: size * 0.32 }]}>{initials}</Text>}
  </View>;
}

const styles = StyleSheet.create({
  circle: { justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primaryLight, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  initials: { color: colors.primary, fontWeight: '700' },
});
