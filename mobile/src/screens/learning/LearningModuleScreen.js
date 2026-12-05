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
import { learningStatuses, quizRequest } from '../../utils/learning';
import { loadCachedModule, saveCachedModule } from '../../utils/learningCache';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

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
        <Text style={styles.caption}>Tujuan magang</Text>
        <Text style={styles.title}>{source.vacancy.title}</Text>
        <Text style={styles.body}>Target {source.skill.target_proficiency}/100 · Nilai saat materi dibuat {source.skill.current_proficiency}/100</Text>
      </View> : null}
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Yang akan kamu pelajari</Text>
        {content.objectives.map((objective, index) => <Text key={index} style={styles.body}>• {objective}</Text>)}
        <Text style={styles.caption}>Materi dibuat dengan Gemini. Diskusikan dengan guru jika ada bagian yang meragukan.</Text>
      </View>
      {content.sections.map((item, index) => <View key={index} style={styles.article}>
        <Text accessibilityRole="header" style={styles.heading}>{item.title}</Text>
        <Text selectable style={styles.body}>{item.body}</Text>
      </View>)}
      {content.practice ? <View style={styles.panel}>
        <Text accessibilityRole="header" style={styles.heading}>Coba langsung</Text>
        <Text style={styles.title}>{content.practice.title}</Text>
        {content.practice.steps.map((step, index) => <Text key={index} style={styles.body}>{index + 1}. {step}</Text>)}
        <Text style={styles.title}>Hasil yang diharapkan</Text>
        <Text style={styles.body}>{content.practice.expectedResult}</Text>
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
        <View style={styles.panel} accessibilityLiveRegion="polite">
          <Text accessibilityRole="header" style={styles.heading}>Hasil latihan terakhir</Text>
          <Text style={styles.score}>{attempt.score}/100</Text>
          <Text style={styles.body}>{attempt.passed ? 'Latihan lulus.' : 'Pelajari pembahasan, lalu coba lagi.'} Nilai terbaik {attempt.best_score}/100.</Text>
        </View>
        <PrimaryButton title="Ulangi latihan" variant="secondary" onPress={startAgain} />
        <PrimaryButton title="Lihat mini proyek" onPress={() => selectSection('project')} />
        {attempt.feedback.map(item => <View key={item.questionId} style={styles.article}>
          <Text style={styles.title}>Soal {item.questionId + 1} · {item.isCorrect ? 'Benar' : 'Belum tepat'}</Text>
          <Text style={styles.body}>{quiz[item.questionId]?.question}</Text>
          <Text style={styles.body}>Jawaban yang tepat: {quiz[item.questionId]?.options[item.correctIndex]}</Text>
          <Text style={styles.body}>{item.explanation}</Text>
        </View>)}
      </> : question ? <View key={question.id} style={styles.section}>
        <Text style={styles.caption}>Soal {questionIndex + 1} dari {quiz.length} · {answered} dijawab</Text>
        {questionIndex === 0 ? <Text style={styles.caption}>Nilai lulus minimal 80/100.</Text> : null}
        <Text accessibilityRole="header" style={styles.heading}>{question.question}</Text>
        {question.options.map((option, index) => <Pressable key={index} accessibilityRole="radio"
          accessibilityState={{ checked: answers[questionIndex] === index, disabled: saving }}
          disabled={saving} onPress={() => selectAnswer(index)}
          style={[styles.option, answers[questionIndex] === index && styles.selected]}>
          <Text style={styles.optionLetter}>{String.fromCharCode(65 + index)}</Text>
          <Text style={[styles.body, styles.copy]}>{option}</Text>
        </Pressable>)}
        {quizError ? <Text accessibilityLiveRegion="polite" style={styles.error}>{quizError}</Text> : null}
        {lastQuestion
          ? <PrimaryButton title="Periksa jawaban" onPress={submit} loading={saving} disabled={loading || offlineMode || answered !== quiz.length} />
          : <PrimaryButton title="Soal berikutnya" onPress={() => setQuestionIndex(questionIndex + 1)} disabled={!Number.isInteger(answers[questionIndex])} />}
        {questionIndex > 0 ? <PrimaryButton title="Soal sebelumnya" variant="secondary" disabled={saving}
          onPress={() => setQuestionIndex(questionIndex - 1)} /> : null}
      </View> : null}
    </> : null}

    {content && section === 'project' ? <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>{content.miniProject.title}</Text>
      <Text selectable style={styles.body}>{content.miniProject.instructions}</Text>
      <Text style={styles.title}>Kriteria karya</Text>
      {content.miniProject.criteria.map((criterion, index) => <Text key={index} style={styles.body}>• {criterion}</Text>)}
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
  panel: { ...surfaces.tint, gap: spacing.sm },
  article: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingTop: spacing.md, gap: spacing.sm },
  heading: typography.titleMedium,
  title: typography.titleSmall,
  body: { ...typography.bodyMedium, fontSize: 16, lineHeight: 26 },
  caption: typography.bodySmall,
  option: { ...surfaces.control, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, minHeight: 52 },
  selected: surfaces.selectedPill,
  optionLetter: { ...typography.control, color: colors.primaryDark, paddingHorizontal: spacing.xs },
  copy: { flex: 1 },
  reference: { ...surfaces.card, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  referenceText: { flex: 1, gap: spacing.xs },
  referenceTitle: { ...typography.titleSmall, color: colors.primary },
  referencePressed: { opacity: 0.7 },
  score: { ...typography.display, color: colors.primaryDark },
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
