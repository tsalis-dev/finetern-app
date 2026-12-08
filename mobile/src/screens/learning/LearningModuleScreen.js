import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import AppIcon from '../../components/common/AppIcon';
import FormScreen from '../../components/common/FormScreen';
import SectionTabs from '../../components/common/SectionTabs';
import { SkeletonDetail } from '../../components/common/Skeleton';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuthStore } from '../../store/useAuthStore';
import { hapticSelection } from '../../utils/haptics';
import { learningStatuses, quizRequest } from '../../utils/learning';
import { loadCachedModule, saveCachedModule } from '../../utils/learningCache';
import { borderRadius, colors, fonts, spacing, surfaces, typography } from '../../utils/theme';

const sections = [['lesson', 'Materi'], ['quiz', 'Latihan'], ['project', 'Mini proyek']];

export default function LearningModuleScreen({ route, navigation }) {
  const { id } = route.params;
  const userId = useAuthStore(state => state.user?.id);
  const [data, setData] = useState(null);
  const [offlineMode, setOfflineMode] = useState(false);
  const [section, setSection] = useState('lesson');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [answers, setAnswers] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [practicing, setPracticing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [quizError, setQuizError] = useState('');
  const [referenceError, setReferenceError] = useState('');
  const generation = useRef(0);
  const locked = useRef(false);
  const attemptKey = useRef(null);

  const load = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true);
    setLoadError('');
    setReferenceError('');
    try {
      const result = await api.get('/ai/modules/' + id);
      if (current === generation.current) {
        setData(result.data);
        setOfflineMode(false);
        saveCachedModule(userId, result.data).catch(() => {});
      }
    } catch (failure) {
      if (current === generation.current) {
        if ([401, 403, 404].includes(failure.status)) {
          setData(null);
          setOfflineMode(false);
          setLoadError(failure.message);
        } else {
          const cached = await loadCachedModule(userId, id);
          if (current !== generation.current) return;
          if (cached) {
            setData(cached);
            setOfflineMode(true);
            setLoadError('');
          } else {
            setOfflineMode(false);
            setLoadError(failure.message);
          }
        }
      }
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [id, userId]);
  useFocusEffect(useCallback(() => {
    load();
    return () => { generation.current++; };
  }, [load]));

  const content = data?.content;
  const references = data?.references || [];
  const quiz = data?.quiz || [];
  const question = quiz[questionIndex];
  const attempt = data?.last_attempt;
  const showResult = Boolean(attempt && !practicing);
  const answered = answers.filter(Number.isInteger).length;
  const lastQuestion = questionIndex === quiz.length - 1;
  const selectSection = next => { if (!saving) setSection(next); };
  const openReference = async url => {
    setReferenceError('');
    try {
      const link = new URL(url);
      if (link.protocol !== 'https:' || link.username || link.password) throw new Error('URL referensi tidak valid.');
      await Linking.openURL(link.href);
    } catch {
      setReferenceError('Tautan belum bisa dibuka. Coba lagi atau periksa aplikasi browser di perangkatmu.');
    }
  };

  const selectAnswer = choice => {
    if (locked.current || answers[questionIndex] === choice) return;
    hapticSelection();
    setAnswers(current => {
      const next = [...current];
      next[questionIndex] = choice;
      return next;
    });
    attemptKey.current = null;
    setQuizError('');
  };
  const startAgain = () => {
    setAnswers([]);
    setQuestionIndex(0);
    attemptKey.current = null;
    setQuizError('');
    setPracticing(true);
  };
  const submit = async () => {
    if (locked.current || loading || answered !== quiz.length) return;
    attemptKey.current ??= 'quiz-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
    locked.current = true;
    setSaving(true);
    setQuizError('');
    try {
      const body = quizRequest(answers, quiz.length, attemptKey.current);
      const result = await api.post('/ai/modules/' + id + '/assessments', body);
      // The POST already returns the saved result, including feedback and the best score.
      setData(current => ({ ...current, last_attempt: result.data }));
      setPracticing(false);
      setQuestionIndex(0);
      setAnswers([]);
      attemptKey.current = null;
    } catch (failure) {
      setQuizError(failure.message);
    } finally {
      locked.current = false;
      setSaving(false);
    }
  };

  const source = data?.source_context;
  const screenKey = section === 'quiz' ? section + (showResult ? '-result' : '-' + questionIndex) : section;
  return <FormScreen key={screenKey} onBack={() => navigation.goBack()} backDisabled={saving}
    title={data?.title || 'Modul belajar'}
    subtitle={data ? data.nama_skill + ' · ' + (content ? data.estimated_minutes + ' menit' : learningStatuses[data.generation_status]) : undefined}>
    {loading && !data ? <SkeletonDetail label="Memuat materi" /> : null}
    {offlineMode ? <View style={styles.panel}>
      <Text accessibilityLiveRegion="polite" style={styles.title}>Mode baca luring</Text>
      <Text style={styles.caption}>Menampilkan salinan materi tersimpan di perangkat. Sambungkan internet untuk memuat pembaruan atau mengirim jawaban latihan.</Text>
      <PrimaryButton title="Coba sambungkan ulang" variant="secondary" onPress={load} loading={loading} />
    </View> : null}
    {loadError ? <Text accessibilityLiveRegion="polite" style={styles.error}>{loadError}</Text> : null}
    {content ? <View style={styles.tabs}><SectionTabs choices={sections} value={section} onChange={selectSection} /></View> : null}

    {data?.generation_status === 'generating' ? <Text style={styles.body}>Gemini sedang menyiapkan materi. Periksa statusnya beberapa saat lagi.</Text> : null}
    {data?.generation_status === 'failed' ? <View style={styles.section}>
      <Text style={styles.body}>Pembuatan materi belum berhasil. Cek kebutuhan lowongan untuk mencoba lagi.</Text>
      {source?.vacancy.id && source?.skill.id ? <PrimaryButton title="Cek kebutuhan lowongan"
        onPress={() => navigation.navigate('LearningTarget', { vacancyId: source.vacancy.id, skillId: source.skill.id })} /> : null}
    </View> : null}
    {data?.legacy ? <Text selectable style={styles.body}>{data.legacy_content || 'Isi materi lama belum tersedia.'}</Text> : null}

    {content && section === 'lesson' ? <>
      {source ? <View style={styles.panel}>
        <Text style={styles.eyebrow}>TUJUAN MAGANG</Text>
        <Text style={styles.title}>{source.vacancy.title}</Text>
        <Text style={styles.metaText}>Target {source.skill.target_proficiency}/100 · Nilai saat materi dibuat {source.skill.current_proficiency}/100</Text>
      </View> : null}
      <View style={styles.takeawayCard}>
        <Text style={styles.takeawayEyebrow}>POIN KUNCI</Text>
        <Text accessibilityRole="header" style={styles.heading}>Yang akan kamu pelajari</Text>
        {content.objectives.map((objective, index) => <View key={index} style={styles.bulletRow}>
          <View style={styles.bulletIcon}><AppIcon name="check" size={12} color={colors.successText} /></View>
          <Text style={[styles.readingBody, styles.copy]}>{objective}</Text>
        </View>)}
        <Text style={styles.caption}>Materi dibuat dengan Gemini. Diskusikan dengan guru jika ada bagian yang meragukan.</Text>
      </View>
      {content.sections.map((item, index) => <View key={index} style={styles.readingCard}>
        <Text style={styles.sectionBadge}>BAGIAN {String(index + 1).padStart(2, '0')}</Text>
        <Text accessibilityRole="header" style={styles.heading}>{item.title}</Text>
        <Text selectable style={styles.readingBody}>{item.body}</Text>
      </View>)}
      {content.practice ? <View style={styles.practiceCard}>
        <Text style={styles.eyebrow}>PRAKTIK LANGSUNG</Text>
        <Text accessibilityRole="header" style={styles.heading}>Coba langsung</Text>
        <Text style={styles.title}>{content.practice.title}</Text>
        <View style={styles.stepList}>
          {content.practice.steps.map((step, index) => <View key={index} style={styles.stepRow}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>{index + 1}</Text></View>
            <Text style={[styles.readingBody, styles.copy]}>{step}</Text>
          </View>)}
        </View>
        <View style={styles.expectedBox}>
          <Text style={styles.expectedLabel}>Hasil yang diharapkan</Text>
          <Text style={styles.expectedBody}>{content.practice.expectedResult}</Text>
        </View>
      </View> : null}
      {references.length || data.reference_search_url ? <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Referensi belajar</Text>
        {references.map(reference => <Pressable key={reference.url} accessibilityRole="link" accessibilityHint="Buka di browser"
          onPress={() => openReference(reference.url)} style={({ pressed }) => [styles.reference, pressed && styles.referencePressed]}>
          <View style={styles.referenceText}>
            <Text style={styles.referenceTitle}>{reference.title}</Text>
            <Text style={styles.caption}>{reference.publisher}</Text>
            <Text style={typography.bodyMedium}>{reference.focus}</Text>
          </View>
          <AppIcon name="arrow" size={18} />
        </Pressable>)}
        {!references.length ? <Pressable accessibilityRole="link" accessibilityHint="Buka pencarian di browser"
          onPress={() => openReference(data.reference_search_url)} style={({ pressed }) => [styles.reference, pressed && styles.referencePressed]}>
          <View style={styles.referenceText}>
            <Text style={styles.referenceTitle}>Cari panduan keterampilan ini</Text>
            <Text style={styles.caption}>Pencarian web</Text>
          </View>
          <AppIcon name="arrow" size={18} />
        </Pressable> : null}
        {referenceError ? <Text accessibilityLiveRegion="polite" style={styles.error}>{referenceError}</Text> : null}
      </View> : null}
      <PrimaryButton title="Buka latihan" onPress={() => selectSection('quiz')} />
    </> : null}

    {content && section === 'quiz' ? <>
      <Text style={styles.caption}>Nilai latihan mencatat progres belajar. Penilaian keterampilan berasal dari karya yang diperiksa guru.</Text>
      {showResult ? <>
        <View style={[styles.resultCard, attempt.passed ? styles.resultPassed : styles.resultRetry]} accessibilityLiveRegion="polite">
          <Text style={[styles.eyebrow, attempt.passed && { color: colors.successText }]}>
            {attempt.passed ? 'LATIHAN LULUS' : 'PERLU LATIHAN LAGI'}
          </Text>
          <Text accessibilityRole="header" style={styles.heading}>Hasil latihan terakhir</Text>
          <Text style={[styles.score, attempt.passed && { color: colors.successText }]}>{attempt.score}/100</Text>
          <Text style={styles.readingBody}>{attempt.passed ? 'Latihan lulus.' : 'Pelajari pembahasan, lalu coba lagi.'} Nilai terbaik {attempt.best_score}/100.</Text>
        </View>
        <PrimaryButton title="Ulangi latihan" variant="secondary" onPress={startAgain} />
        <PrimaryButton title="Lihat mini proyek" onPress={() => selectSection('project')} />
        {attempt.feedback.map(item => <View key={item.questionId} style={styles.readingCard}>
          <View style={styles.feedbackHeader}>
            <Text style={styles.title}>Soal {item.questionId + 1} · {item.isCorrect ? 'Benar' : 'Belum tepat'}</Text>
            <View style={[styles.statusBadge, item.isCorrect ? styles.badgeCorrect : styles.badgeWrong]}>
              <AppIcon name={item.isCorrect ? 'check' : 'close'} size={13} color={item.isCorrect ? colors.successText : colors.dangerText} />
            </View>
          </View>
          <Text style={styles.readingBody}>{quiz[item.questionId]?.question}</Text>
          <Text style={styles.correctAnswer}>Jawaban yang tepat: {quiz[item.questionId]?.options[item.correctIndex]}</Text>
          <Text style={styles.metaText}>{item.explanation}</Text>
        </View>)}
      </> : question ? <View key={question.id} style={styles.quizWrap}>
        <View style={styles.quizProgressBlock}>
          <View style={styles.quizProgressRow}>
            <Text style={styles.quizStep}>Soal {questionIndex + 1} dari {quiz.length}</Text>
            <Text style={styles.caption}>{answered}/{quiz.length} dijawab</Text>
          </View>
          <View style={styles.quizTrack}>
            <View style={[styles.quizFill, { width: `${Math.round(((questionIndex + 1) / Math.max(1, quiz.length)) * 100)}%` }]} />
          </View>
          {questionIndex === 0 ? <Text style={styles.caption}>Nilai lulus minimal 80/100.</Text> : null}
        </View>
        <View style={styles.questionCard}>
          <Text accessibilityRole="header" style={styles.questionTitle}>{question.question}</Text>
        </View>
        <View style={styles.optionList}>
          {question.options.map((option, index) => {
            const isSelected = answers[questionIndex] === index;
            return <Pressable key={index} accessibilityRole="radio"
              accessibilityState={{ checked: isSelected, disabled: saving }}
              disabled={saving} onPress={() => selectAnswer(index)}
              style={({ pressed }) => [styles.option, isSelected && styles.selected, pressed && styles.optionPressed]}>
              <View style={[styles.letterBadge, isSelected && styles.letterBadgeSelected]}>
                <Text style={[styles.optionLetter, isSelected && styles.optionLetterSelected]}>{String.fromCharCode(65 + index)}</Text>
              </View>
              <Text style={[styles.optionText, styles.copy, isSelected && styles.optionTextSelected]}>{option}</Text>
              <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                {isSelected ? <AppIcon name="check" size={12} color={colors.white} /> : null}
              </View>
            </Pressable>;
          })}
        </View>
        {quizError ? <Text accessibilityLiveRegion="polite" style={styles.error}>{quizError}</Text> : null}
        {lastQuestion
          ? <PrimaryButton title="Periksa jawaban" onPress={submit} loading={saving} disabled={loading || offlineMode || answered !== quiz.length} />
          : <PrimaryButton title="Soal berikutnya" onPress={() => setQuestionIndex(questionIndex + 1)} disabled={!Number.isInteger(answers[questionIndex])} />}
        {questionIndex > 0 ? <PrimaryButton title="Soal sebelumnya" variant="secondary" disabled={saving}
          onPress={() => setQuestionIndex(questionIndex - 1)} /> : null}
      </View> : null}
    </> : null}

    {content && section === 'project' ? <View style={styles.readingCard}>
      <Text style={styles.eyebrow}>MINI PROYEK</Text>
      <Text accessibilityRole="header" style={styles.heading}>{content.miniProject.title}</Text>
      <Text selectable style={styles.readingBody}>{content.miniProject.instructions}</Text>
      <Text style={styles.title}>Kriteria karya</Text>
      {content.miniProject.criteria.map((criterion, index) => <View key={index} style={styles.bulletRow}>
        <View style={styles.bulletIcon}><AppIcon name="check" size={12} color={colors.successText} /></View>
        <Text style={[styles.readingBody, styles.copy]}>{criterion}</Text>
      </View>)}
      <Text style={styles.caption}>Siapkan bukti proyek untuk diperiksa guru.</Text>
      <PrimaryButton title="Ajukan bukti mini proyek" onPress={() => navigation.navigate('PortfolioForm', {
        skillId: data.skill_id, suggestedTitle: content.miniProject.title,
      })} />
    </View> : null}

    {!content || loadError ? <PrimaryButton title={data?.generation_status === 'generating' ? 'Periksa status materi' : 'Muat ulang modul'}
      variant="secondary" onPress={load} loading={loading} disabled={saving} /> : null}
  </FormScreen>;
}

const styles = StyleSheet.create({
  tabs: { marginHorizontal: -spacing.lg },
  section: { gap: spacing.sm },
  panel: { ...surfaces.tint, gap: spacing.xs },
  eyebrow: { ...typography.labelBold, fontSize: 11, letterSpacing: 1.1, color: colors.primary },
  takeawayCard: {
    ...surfaces.card,
    backgroundColor: '#FFFDFB',
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    padding: 18,
    gap: spacing.sm,
  },
  takeawayEyebrow: { ...typography.labelBold, fontSize: 11, letterSpacing: 1.1, color: colors.accentWarmText },
  readingCard: { ...surfaces.card, padding: 18, gap: spacing.sm },
  sectionBadge: { ...typography.labelBold, fontSize: 11, letterSpacing: 1, color: colors.textMuted },
  practiceCard: { ...surfaces.card, padding: 18, gap: spacing.sm },
  stepList: { gap: spacing.sm, paddingTop: 2 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepNum: { width: 24, height: 24, borderRadius: borderRadius.full, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  stepNumText: { fontFamily: fonts.bold, fontSize: 12, color: colors.primary },
  expectedBox: { backgroundColor: colors.successBg, borderRadius: borderRadius.lg, padding: spacing.md, gap: 4, marginTop: 4 },
  expectedLabel: { fontFamily: fonts.bold, fontSize: 12, color: colors.successText },
  expectedBody: { ...typography.bodyMedium, color: colors.textPrimary, lineHeight: 22 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bulletIcon: { width: 22, height: 22, borderRadius: borderRadius.full, backgroundColor: colors.successBg, alignItems: 'center', justifyContent: 'center', marginTop: 3 },
  heading: typography.titleMedium,
  title: typography.titleSmall,
  body: { ...typography.bodyMedium, fontSize: 15, lineHeight: 24 },
  readingBody: { fontFamily: fonts.regular, fontSize: 15.5, lineHeight: 26, color: colors.textPrimary },
  metaText: { ...typography.bodyMedium, color: colors.textSecondary },
  caption: typography.bodySmall,
  quizWrap: { gap: spacing.md },
  quizProgressBlock: { gap: 6 },
  quizProgressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  quizStep: { fontFamily: fonts.bold, fontSize: 13, color: colors.primary },
  quizTrack: { height: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceElevated, overflow: 'hidden' },
  quizFill: { height: '100%', borderRadius: borderRadius.full, backgroundColor: colors.primary },
  questionCard: { ...surfaces.card, padding: 18 },
  questionTitle: { ...typography.titleMedium, fontSize: 18, lineHeight: 26 },
  optionList: { gap: spacing.sm },
  option: {
    ...surfaces.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 58,
    borderWidth: 1.5,
    borderColor: colors.borderSubtle,
  },
  selected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  optionPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  letterBadge: {
    width: 30,
    height: 30,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterBadgeSelected: { backgroundColor: colors.primary },
  optionLetter: { fontFamily: fonts.bold, fontSize: 13, color: colors.textSecondary },
  optionLetterSelected: { color: colors.white },
  optionText: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, color: colors.textPrimary },
  optionTextSelected: { fontFamily: fonts.semiBold, color: colors.primaryDark },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  resultCard: { ...surfaces.card, padding: 20, gap: spacing.xs },
  resultPassed: { backgroundColor: colors.successBg, borderColor: '#A7F3D0' },
  resultRetry: { backgroundColor: colors.primaryLight, borderColor: colors.primaryBorder },
  feedbackHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  statusBadge: { width: 26, height: 26, borderRadius: borderRadius.full, alignItems: 'center', justifyContent: 'center' },
  badgeCorrect: { backgroundColor: colors.successBg },
  badgeWrong: { backgroundColor: colors.errorBg },
  correctAnswer: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.successText },
  copy: { flex: 1 },
  reference: { ...surfaces.card, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  referenceText: { flex: 1, gap: spacing.xs },
  referenceTitle: { ...typography.titleSmall, color: colors.primary },
  referencePressed: { opacity: 0.7 },
  score: { ...typography.display, fontSize: 34, lineHeight: 42, color: colors.primaryDark, fontVariant: ['tabular-nums'] },
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
