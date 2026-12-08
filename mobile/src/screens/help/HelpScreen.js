import React, { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import AppIcon from '../../components/common/AppIcon';
import CustomInput from '../../components/common/CustomInput';
import FormScreen from '../../components/common/FormScreen';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuthStore } from '../../store/useAuthStore';
import { helpQuestions } from '../../utils/help';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function HelpScreen({ navigation }) {
  const user = useAuthStore(state => state.user);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(null);
  const questions = helpQuestions(user, query);
  const changeSearch = value => {
    setQuery(value);
    setExpanded(null);
  };
  const openDestination = ({ destination, returnToRoot }) => {
    if (returnToRoot) navigation.popTo(...destination);
    else navigation.navigate(...destination);
  };

  return <FormScreen title="Pusat Bantuan" onBack={() => navigation.goBack()}>
    <CustomInput label="Cari pertanyaan" icon="search" placeholder="Contoh: verifikasi atau kata sandi"
      value={query} onChangeText={changeSearch} autoCapitalize="none" returnKeyType="search" onSubmitEditing={Keyboard.dismiss} />
    {questions.length === 0 ? <View style={styles.empty}>
      <Text accessibilityLiveRegion="polite" style={typography.bodyMedium}>Tidak ada pertanyaan yang cocok.</Text>
      <PrimaryButton title="Hapus pencarian" variant="secondary" onPress={() => changeSearch('')} />
    </View> : null}
    <View style={styles.list}>
      {questions.map(item => {
        const open = item.id === expanded;
        return <View key={item.id} style={styles.card}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
            onPress={() => { Keyboard.dismiss(); setExpanded(open ? null : item.id); }}
            style={({ pressed }) => [styles.question, pressed && styles.pressed]}>
            <Text style={styles.questionText}>{item.question}</Text>
            <View style={open ? styles.openArrow : undefined}><AppIcon name="next" size={20} /></View>
          </Pressable>
          {open ? <View style={styles.answer}>
            <Text style={typography.bodyMedium}>{item.answer}</Text>
            {item.action ? <PrimaryButton title={item.action.label} variant="secondary"
              onPress={() => openDestination(item.action)} /> : null}
          </View> : null}
        </View>;
      })}
    </View>
  </FormScreen>;
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  card: { ...surfaces.card, padding: 0 },
  question: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48, padding: spacing.md },
  questionText: { ...typography.titleSmall, flex: 1 },
  openArrow: { transform: [{ rotate: '90deg' }] },
  pressed: { opacity: 0.65 },
  answer: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  empty: { ...surfaces.card, gap: spacing.sm },
});
