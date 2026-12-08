import React, { useCallback, useMemo, useState } from 'react';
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
import { ScreenHeader } from '../components/ScreenHeader';
import { FloatingAddButton } from '../components/FloatingAddButton';
import { FormModal } from '../components/FormModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { FormField } from '../components/FormField';
import { SubjectPicker } from '../components/SubjectPicker';
import { EmptyState } from '../components/EmptyState';
import { todayIsoDate } from '../utils/dateUtils';
import { showAlert } from '../utils/dialogs';
import { RADIUS, SPACING } from '../theme/theme';

const VIEWS = [
  { key: 'day', label: 'Day' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];

function toIso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function PlannerScreen() {
  const { colors } = useTheme();
  const [viewMode, setViewMode] = useState('day');
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [subjects, setSubjects] = useState([]);
  const [schedules, setSchedules] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    subject: null,
    title: '',
    date: todayIsoDate(),
    startTime: '09:00',
    endTime: '10:30',
    notes: '',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [subjRes, schedRes] = await Promise.all([
        apiRequest('/subjects'),
        apiRequest('/schedules'),
      ]);
      setSubjects(subjRes);
      setSchedules(schedRes);
    } catch (err) {
      showAlert('Error', err.message || 'Unable to load study planner.');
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

  function shiftCursor(direction) {
    const next = new Date(cursorDate);
    if (viewMode === 'day') {
      next.setDate(next.getDate() + direction);
    } else if (viewMode === 'week') {
      next.setDate(next.getDate() + direction * 7);
    } else {
      next.setMonth(next.getMonth() + direction);
    }
    setCursorDate(next);
  }

  const filteredSchedules = useMemo(() => {
    const cursorIso = toIso(cursorDate);
    if (viewMode === 'day') {
      return schedules.filter((s) => s.date === cursorIso);
    }
    if (viewMode === 'week') {
      const day = cursorDate.getDay();
      const diffToMon = day === 0 ? -6 : 1 - day;
      const mon = new Date(cursorDate);
      mon.setDate(cursorDate.getDate() + diffToMon);
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);
      const startIso = toIso(mon);
      const endIso = toIso(sun);
      return schedules.filter((s) => s.date >= startIso && s.date <= endIso);
    }
    const monthPrefix = cursorIso.slice(0, 7);
    return schedules.filter((s) => String(s.date || '').startsWith(monthPrefix));
  }, [cursorDate, schedules, viewMode]);

  const dateLabel = useMemo(() => {
    if (viewMode === 'day') {
      return cursorDate.toLocaleDateString(undefined, {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
    if (viewMode === 'week') {
      const day = cursorDate.getDay();
      const diffToMon = day === 0 ? -6 : 1 - day;
      const mon = new Date(cursorDate);
      mon.setDate(cursorDate.getDate() + diffToMon);
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);
      return `${mon.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} - ${sun.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    }
    return cursorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }, [cursorDate, viewMode]);

  function openCreateModal() {
    setEditingId(null);
    setForm({
      subject: null,
      title: '',
      date: toIso(cursorDate),
      startTime: '09:00',
      endTime: '10:30',
      notes: '',
    });
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingId(item._id);
    setForm({
      subject: item.subject?._id || item.subject || null,
      title: item.title,
      date: item.date,
      startTime: item.startTime,
      endTime: item.endTime,
      notes: item.notes || '',
    });
    setModalOpen(true);
  }

  async function handleSave() {
    if (!String(form.title || '').trim()) {
      showAlert('Validation', 'Schedule title is required.');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/schedules/${editingId}`, { method: 'PUT', body: form });
      } else {
        await apiRequest('/schedules', { method: 'POST', body: form });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showAlert('Validation Error', err.message || 'Could not save study schedule.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item) {
    const nextStatus = item.status === 'completed' ? 'pending' : 'completed';
    await apiRequest(`/schedules/${item._id}`, {
      method: 'PUT',
      body: { status: nextStatus },
    });
    loadData();
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/schedules/${deleteTarget._id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showAlert('Delete Failed', err.message || 'Could not delete schedule.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <AnimatedBackground />
      <ScreenHeader title="Study Planner" />

      <View
        style={[
          styles.tabBar,
          { backgroundColor: colors.card, borderColor: colors.border, zIndex: 1 },
        ]}
      >
        {VIEWS.map((v) => {
          const active = viewMode === v.key;
          return (
            <TouchableOpacity
              key={v.key}
              style={[styles.tabPill, active && { backgroundColor: colors.primary }]}
              onPress={() => setViewMode(v.key)}
            >
              <Text
                style={[styles.tabText, { color: active ? '#FFFFFF' : colors.textMuted }]}
              >
                {v.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={[styles.dateNav, { zIndex: 1 }]}>
        <TouchableOpacity style={styles.navArrow} onPress={() => shiftCursor(-1)}>
          <Ionicons name="chevron-back" size={18} color={colors.textMuted} />
        </TouchableOpacity>
        <Text style={[styles.dateLabel, { color: colors.text }]}>{dateLabel}</Text>
        <TouchableOpacity style={styles.navArrow} onPress={() => shiftCursor(1)}>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1, zIndex: 1 }}
          contentContainerStyle={styles.listContent}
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
          {filteredSchedules.length === 0 ? (
            <EmptyState
              icon="calendar-outline"
              title={`No study blocks for this ${viewMode}`}
              message="Tap the + button below to plan your study schedule."
            />
          ) : (
            filteredSchedules.map((item) => {
              const done = item.status === 'completed';
              const accent = item.subject?.color || colors.primary;
              return (
                <View
                  key={item._id}
                  style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={[styles.colorBar, { backgroundColor: accent }]} />
                  <View style={styles.cardBody}>
                    <Text style={[styles.timeRange, { color: colors.textMuted }]}>
                      {viewMode !== 'day' ? `${item.date} · ` : ''}
                      {item.startTime} - {item.endTime}
                    </Text>
                    <Text
                      style={[
                        styles.cardTitle,
                        { color: done ? colors.textLight : colors.text },
                        done && styles.doneText,
                      ]}
                    >
                      {item.subject ? `${item.subject.name} - ` : ''}
                      {item.title}
                    </Text>
                    {item.notes ? (
                      <Text style={[styles.cardNotes, { color: colors.textLight }]}>
                        {item.notes}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.rightControls}>
                    <TouchableOpacity onPress={() => toggleStatus(item)} style={styles.checkBtn}>
                      <Ionicons
                        name={done ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={done ? colors.primary : colors.textLight}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => openEditModal(item)} style={styles.iconBtn}>
                      <Ionicons name="create-outline" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setDeleteTarget(item)} style={styles.iconBtn}>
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
        title={editingId ? 'Edit Study Block' : 'New Study Block'}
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
          label="Topic / Title"
          value={form.title}
          onChangeText={(title) => setForm((f) => ({ ...f, title }))}
          placeholder="e.g. Chapter 5 - Revision"
        />
        <FormField
          label="Study Date (YYYY-MM-DD)"
          value={form.date}
          onChangeText={(date) => setForm((f) => ({ ...f, date }))}
          placeholder="2026-12-07"
        />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <FormField
              label="Start Time (HH:MM)"
              value={form.startTime}
              onChangeText={(startTime) => setForm((f) => ({ ...f, startTime }))}
              placeholder="09:00"
            />
          </View>
          <View style={styles.col}>
            <FormField
              label="End Time (HH:MM)"
              value={form.endTime}
              onChangeText={(endTime) => setForm((f) => ({ ...f, endTime }))}
              placeholder="10:30"
            />
          </View>
        </View>
        <FormField
          label="Notes (Optional)"
          value={form.notes}
          onChangeText={(notes) => setForm((f) => ({ ...f, notes }))}
          placeholder="Key points to cover..."
          multiline
        />
      </FormModal>

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Delete Study Block"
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
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: SPACING.md,
    borderRadius: RADIUS.full,
    padding: 4,
    borderWidth: 1,
  },
  tabPill: { flex: 1, paddingVertical: 8, borderRadius: RADIUS.full, alignItems: 'center' },
  tabText: { fontSize: 13, fontWeight: '700' },
  dateNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  navArrow: { padding: 6 },
  dateLabel: { fontSize: 14, fontWeight: '700' },
  listContent: { padding: SPACING.md, paddingBottom: 96 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    marginBottom: SPACING.sm,
    gap: 10,
  },
  colorBar: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  cardBody: { flex: 1 },
  timeRange: { fontSize: 11, fontWeight: '700' },
  cardTitle: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  doneText: { textDecorationLine: 'line-through' },
  cardNotes: { fontSize: 12, marginTop: 3 },
  rightControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkBtn: { padding: 2 },
  iconBtn: { padding: 3 },
  twoCol: { flexDirection: 'row', gap: 10 },
  col: { flex: 1 },
});
