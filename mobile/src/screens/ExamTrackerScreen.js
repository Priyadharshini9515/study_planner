import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/apiClient';
import { useTheme } from '../context/ThemeContext';
import { AnimatedBackground } from '../components/AnimatedBackground';
import { FadeInView } from '../components/FadeInView';
import { ScreenHeader } from '../components/ScreenHeader';
import { FloatingAddButton } from '../components/FloatingAddButton';
import { FormModal } from '../components/FormModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { FormField } from '../components/FormField';
import { SubjectPicker } from '../components/SubjectPicker';
import { EmptyState } from '../components/EmptyState';
import { formatDateTime, todayIsoDate } from '../utils/dateUtils';
import { showAlert } from '../utils/dialogs';
import { RADIUS, SPACING } from '../theme/theme';

function computeCountdown(examDate) {
  if (!examDate) return { days: '00', hours: '00', mins: '00' };
  const diff = Math.max(0, new Date(examDate).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    mins: String(mins).padStart(2, '0'),
  };
}

export function ExamTrackerScreen() {
  const { colors, isDark } = useTheme();
  const [subjects, setSubjects] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [, setTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    subject: null,
    title: '',
    examDate: `${todayIsoDate()} 09:30`,
    durationMinutes: '120',
    location: '',
    syllabusScope: '',
    reminderHoursBefore: '48',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [subjRes, examRes] = await Promise.all([
        apiRequest('/subjects'),
        apiRequest('/exams'),
      ]);
      setSubjects(subjRes);
      setExams(examRes);
    } catch (err) {
      showAlert('Error', err.message || 'Unable to load exams.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(id);
  }, []);

  function openCreateModal() {
    setEditingId(null);
    setForm({
      subject: null,
      title: '',
      examDate: `${todayIsoDate()} 09:30`,
      durationMinutes: '120',
      location: '',
      syllabusScope: '',
      reminderHoursBefore: '48',
    });
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingId(item._id);
    setForm({
      subject: item.subject?._id || item.subject || null,
      title: item.title,
      examDate: new Date(item.examDate).toISOString().slice(0, 16).replace('T', ' '),
      durationMinutes: String(item.durationMinutes ?? 120),
      location: item.location || '',
      syllabusScope: item.syllabusScope || '',
      reminderHoursBefore: String(item.reminderHoursBefore ?? 48),
    });
    setModalOpen(true);
  }

  async function handleSave() {
    if (!form.title.trim()) {
      showAlert('Validation', 'Exam title is required.');
      return;
    }
    const normalized = String(form.examDate || '').trim().replace(' ', 'T');
    const parsedDate = new Date(normalized);
    if (Number.isNaN(parsedDate.getTime())) {
      showAlert('Validation', 'Enter a valid exam date (YYYY-MM-DD HH:MM).');
      return;
    }

    setSaving(true);
    try {
      const body = {
        ...form,
        examDate: parsedDate.toISOString(),
        durationMinutes: Number(form.durationMinutes || 120),
        reminderHoursBefore: Number(form.reminderHoursBefore || 48),
      };
      if (editingId) {
        await apiRequest(`/exams/${editingId}`, { method: 'PUT', body });
      } else {
        await apiRequest('/exams', { method: 'POST', body });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showAlert('Error', err.message || 'Could not save exam.');
    } finally {
      setSaving(false);
    }
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/exams/${deleteTarget._id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showAlert('Delete Failed', err.message || 'Could not delete exam.');
    } finally {
      setDeleting(false);
    }
  }

  const upcomingExams = exams.filter((e) => new Date(e.examDate).getTime() >= Date.now());
  const nextExam = upcomingExams[0] || exams[0] || null;
  const countdown = computeCountdown(nextExam?.examDate);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <AnimatedBackground />
      <ScreenHeader title="Exam Tracker" showBack />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1, zIndex: 1 }}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData();
              }}
            />
          }
        >
          <FadeInView delay={50}>
          <View
            style={[
              styles.countdownCard,
              {
                backgroundColor: isDark ? colors.card : colors.primary,
                borderColor: isDark ? colors.accentRed : colors.primary,
                borderWidth: isDark ? 1 : 0,
              },
            ]}
          >
            <AnimatedBackground variant="hero" />
            <View
              style={[
                styles.trophyWrap,
                { backgroundColor: isDark ? colors.dangerLight : 'rgba(255,255,255,0.18)' },
              ]}
            >
              <Ionicons name="trophy" size={20} color={isDark ? colors.accentRed : '#FDE047'} />
            </View>
            <Text style={[styles.nextExamLabel, { color: isDark ? colors.textMuted : '#E0DBFF' }]}>
              Next Exam
            </Text>
            <Text style={[styles.nextExamTitle, { color: isDark ? colors.text : '#FFFFFF' }]}>
              {nextExam ? nextExam.title : 'No Exam Scheduled'}
            </Text>
            <View style={styles.timerBoxes}>
              <View
                style={[
                  styles.timeUnit,
                  { backgroundColor: isDark ? colors.surface : 'rgba(255,255,255,0.14)' },
                ]}
              >
                <Text style={[styles.timeNum, { color: isDark ? colors.primary : '#FFFFFF' }]}>
                  {countdown.days}
                </Text>
                <Text style={[styles.timeUnitLbl, { color: isDark ? colors.textMuted : '#E0DBFF' }]}>
                  Days
                </Text>
              </View>
              <View
                style={[
                  styles.timeUnit,
                  { backgroundColor: isDark ? colors.surface : 'rgba(255,255,255,0.14)' },
                ]}
              >
                <Text style={[styles.timeNum, { color: isDark ? colors.primary : '#FFFFFF' }]}>
                  {countdown.hours}
                </Text>
                <Text style={[styles.timeUnitLbl, { color: isDark ? colors.textMuted : '#E0DBFF' }]}>
                  Hours
                </Text>
              </View>
              <View
                style={[
                  styles.timeUnit,
                  { backgroundColor: isDark ? colors.surface : 'rgba(255,255,255,0.14)' },
                ]}
              >
                <Text style={[styles.timeNum, { color: isDark ? colors.accentRed : '#FFFFFF' }]}>
                  {countdown.mins}
                </Text>
                <Text style={[styles.timeUnitLbl, { color: isDark ? colors.textMuted : '#E0DBFF' }]}>
                  Minutes
                </Text>
              </View>
            </View>
          </View>
          </FadeInView>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>Upcoming Exams</Text>

          {exams.length === 0 ? (
            <EmptyState
              icon="school-outline"
              title="No exams added"
              message="Tap the + button below to schedule an upcoming exam."
            />
          ) : (
            exams.map((exam) => {
              const accent = exam.subject?.color || colors.danger;
              return (
                <View
                  key={exam._id}
                  style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={[styles.iconTile, { backgroundColor: `${accent}22` }]}>
                    <Ionicons name="calendar-outline" size={20} color={accent} />
                  </View>
                  <View style={styles.cardBody}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>{exam.title}</Text>
                    <Text style={[styles.cardMeta, { color: colors.textMuted }]}>
                      {formatDateTime(exam.examDate)} · {exam.durationMinutes} min
                    </Text>
                    {exam.location ? (
                      <Text style={[styles.cardNotes, { color: colors.textLight }]}>
                        Location: {exam.location}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.actions}>
                    <TouchableOpacity onPress={() => openEditModal(exam)}>
                      <Ionicons name="create-outline" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setDeleteTarget(exam)}>
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      <FloatingAddButton onPress={openCreateModal} />

      <FormModal
        visible={modalOpen}
        title={editingId ? 'Edit Exam' : 'Schedule Exam'}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        saving={saving}
      >
        <SubjectPicker
          subjects={subjects}
          selectedId={form.subject}
          onSelect={(subject) => setForm((f) => ({ ...f, subject }))}
        />
        <FormField
          label="Exam Title"
          value={form.title}
          onChangeText={(title) => setForm((f) => ({ ...f, title }))}
          placeholder="e.g. Internal Test - Mathematics"
        />
        <FormField
          label="Exam Date & Time (YYYY-MM-DD HH:MM)"
          value={form.examDate}
          onChangeText={(examDate) => setForm((f) => ({ ...f, examDate }))}
          placeholder="2026-12-15 09:30"
        />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <FormField
              label="Duration (minutes)"
              value={form.durationMinutes}
              onChangeText={(durationMinutes) => setForm((f) => ({ ...f, durationMinutes }))}
              keyboardType="numeric"
            />
          </View>
          <View style={styles.col}>
            <FormField
              label="Reminder (hours)"
              value={form.reminderHoursBefore}
              onChangeText={(reminderHoursBefore) =>
                setForm((f) => ({ ...f, reminderHoursBefore }))
              }
              keyboardType="numeric"
            />
          </View>
        </View>
        <FormField
          label="Location / Room"
          value={form.location}
          onChangeText={(location) => setForm((f) => ({ ...f, location }))}
          placeholder="Hall A / Room 204"
        />
        <FormField
          label="Syllabus Scope"
          value={form.syllabusScope}
          onChangeText={(syllabusScope) => setForm((f) => ({ ...f, syllabusScope }))}
          multiline
        />
      </FormModal>

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Delete Exam"
        message={deleteTarget ? `Delete "${deleteTarget.title}"?` : ''}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={executeDelete}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: SPACING.md, paddingBottom: 96 },
  countdownCard: {
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.lg,
    overflow: 'hidden',
  },
  trophyWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  nextExamLabel: { fontSize: 12, fontWeight: '600' },
  nextExamTitle: { fontSize: 17, fontWeight: '800', marginTop: 2, textAlign: 'center' },
  timerBoxes: { flexDirection: 'row', gap: 16, marginTop: SPACING.md },
  timeUnit: { minWidth: 68, borderRadius: RADIUS.md, paddingVertical: 10, alignItems: 'center' },
  timeNum: { fontSize: 24, fontWeight: '800' },
  timeUnitLbl: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: SPACING.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    marginBottom: SPACING.sm,
    gap: 12,
  },
  iconTile: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  cardMeta: { fontSize: 12, marginTop: 2 },
  cardNotes: { fontSize: 12, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  twoCol: { flexDirection: 'row', gap: 10 },
  col: { flex: 1 },
});
