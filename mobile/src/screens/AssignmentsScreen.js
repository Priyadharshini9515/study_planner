import React, { useCallback, useState } from 'react';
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
import { formatDateTime, todayIsoDate } from '../utils/dateUtils';
import { showAlert } from '../utils/dialogs';
import { RADIUS, SPACING } from '../theme/theme';

export function AssignmentsScreen() {
  const { colors } = useTheme();
  const [filterTab, setFilterTab] = useState('pending');
  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    subject: null,
    title: '',
    description: '',
    dueDate: `${todayIsoDate()} 17:00`,
    priority: 'medium',
    reminderHoursBefore: '24',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const PRIORITY_COLORS = {
    high: { bg: colors.dangerLight, text: colors.danger },
    medium: { bg: colors.warningLight, text: colors.warning },
    low: { bg: colors.successLight, text: colors.success },
  };

  const loadData = useCallback(async () => {
    try {
      const [subjRes, assignRes] = await Promise.all([
        apiRequest('/subjects'),
        apiRequest('/assignments'),
      ]);
      setSubjects(subjRes);
      setAssignments(assignRes);
    } catch (err) {
      showAlert('Error', err.message || 'Unable to load assignments.');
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

  function openCreateModal() {
    setEditingId(null);
    setForm({
      subject: null,
      title: '',
      description: '',
      dueDate: `${todayIsoDate()} 17:00`,
      priority: 'medium',
      reminderHoursBefore: '24',
    });
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingId(item._id);
    setForm({
      subject: item.subject?._id || item.subject || null,
      title: item.title,
      description: item.description || '',
      dueDate: new Date(item.dueDate).toISOString().slice(0, 16).replace('T', ' '),
      priority: item.priority || 'medium',
      reminderHoursBefore: String(item.reminderHoursBefore ?? 24),
    });
    setModalOpen(true);
  }

  async function handleSave() {
    if (!form.title.trim()) {
      showAlert('Validation', 'Assignment title is required.');
      return;
    }
    const normalized = String(form.dueDate || '').trim().replace(' ', 'T');
    const parsedDate = new Date(normalized);
    if (Number.isNaN(parsedDate.getTime())) {
      showAlert('Validation', 'Enter a valid due date (YYYY-MM-DD HH:MM).');
      return;
    }

    setSaving(true);
    try {
      const body = {
        ...form,
        dueDate: parsedDate.toISOString(),
        reminderHoursBefore: Number(form.reminderHoursBefore || 24),
      };
      if (editingId) {
        await apiRequest(`/assignments/${editingId}`, { method: 'PUT', body });
      } else {
        await apiRequest('/assignments', { method: 'POST', body });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showAlert('Error', err.message || 'Could not save assignment.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item) {
    const nextStatus = item.status === 'completed' ? 'pending' : 'completed';
    await apiRequest(`/assignments/${item._id}`, {
      method: 'PUT',
      body: { status: nextStatus },
    });
    loadData();
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/assignments/${deleteTarget._id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showAlert('Delete Failed', err.message || 'Could not delete assignment.');
    } finally {
      setDeleting(false);
    }
  }

  const visibleItems = assignments.filter((a) => a.status === filterTab);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <AnimatedBackground />
      <ScreenHeader title="Assignments" showBack />

      <View
        style={[
          styles.tabBar,
          { backgroundColor: colors.card, borderColor: colors.border, zIndex: 1 },
        ]}
      >
        <TouchableOpacity
          style={[styles.tabPill, filterTab === 'pending' && { backgroundColor: colors.primary }]}
          onPress={() => setFilterTab('pending')}
        >
          <Text
            style={[
              styles.tabText,
              { color: filterTab === 'pending' ? '#FFFFFF' : colors.textMuted },
            ]}
          >
            Pending
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tabPill,
            filterTab === 'completed' && { backgroundColor: colors.primary },
          ]}
          onPress={() => setFilterTab('completed')}
        >
          <Text
            style={[
              styles.tabText,
              { color: filterTab === 'completed' ? '#FFFFFF' : colors.textMuted },
            ]}
          >
            Completed
          </Text>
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
          {visibleItems.length === 0 ? (
            <EmptyState
              icon="clipboard-outline"
              title={`No ${filterTab} assignments`}
              message="Tap the + button below to add an assignment deadline."
            />
          ) : (
            visibleItems.map((item) => {
              const done = item.status === 'completed';
              const accent = item.subject?.color || colors.primary;
              const pStyle = PRIORITY_COLORS[item.priority] || PRIORITY_COLORS.medium;

              return (
                <View
                  key={item._id}
                  style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={[styles.iconTile, { backgroundColor: `${accent}22` }]}>
                    <Ionicons name="document-text-outline" size={20} color={accent} />
                  </View>
                  <View style={styles.cardBody}>
                    <View style={styles.titleRow}>
                      <Text
                        style={[
                          styles.cardTitle,
                          { color: done ? colors.textLight : colors.text },
                          done && styles.doneText,
                        ]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <View style={[styles.badge, { backgroundColor: pStyle.bg }]}>
                        <Text style={[styles.badgeText, { color: pStyle.text }]}>
                          {item.priority.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    {item.subject ? (
                      <Text style={[styles.subjectName, { color: colors.textMuted }]}>
                        {item.subject.name}
                      </Text>
                    ) : null}
                    <Text style={[styles.dueText, { color: colors.textLight }]}>
                      Due: {formatDateTime(item.dueDate)}
                    </Text>
                  </View>
                  <View style={styles.actions}>
                    <TouchableOpacity onPress={() => toggleStatus(item)}>
                      <Ionicons
                        name={done ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={done ? colors.primary : colors.textLight}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => openEditModal(item)}>
                      <Ionicons name="create-outline" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setDeleteTarget(item)}>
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
        title={editingId ? 'Edit Assignment' : 'New Assignment'}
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
          label="Title"
          value={form.title}
          onChangeText={(title) => setForm((f) => ({ ...f, title }))}
          placeholder="e.g. DBMS Assignment"
        />
        <FormField
          label="Due Date & Time (YYYY-MM-DD HH:MM)"
          value={form.dueDate}
          onChangeText={(dueDate) => setForm((f) => ({ ...f, dueDate }))}
          placeholder="2026-12-10 17:00"
        />
        <Text style={[styles.fieldLabel, { color: colors.text }]}>Priority</Text>
        <View style={styles.chipRow}>
          {['low', 'medium', 'high'].map((level) => (
            <TouchableOpacity
              key={level}
              style={[
                styles.choiceChip,
                { borderColor: colors.border },
                form.priority === level && {
                  backgroundColor: colors.primary,
                  borderColor: colors.primary,
                },
              ]}
              onPress={() => setForm((f) => ({ ...f, priority: level }))}
            >
              <Text
                style={[
                  styles.choiceChipText,
                  { color: form.priority === level ? '#FFFFFF' : colors.textMuted },
                ]}
              >
                {level.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <FormField
          label="Reminder Window (hours before)"
          value={form.reminderHoursBefore}
          onChangeText={(reminderHoursBefore) => setForm((f) => ({ ...f, reminderHoursBefore }))}
          keyboardType="numeric"
        />
        <FormField
          label="Description (Optional)"
          value={form.description}
          onChangeText={(description) => setForm((f) => ({ ...f, description }))}
          multiline
        />
      </FormModal>

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Delete Assignment"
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
    marginBottom: SPACING.sm,
  },
  tabPill: { flex: 1, paddingVertical: 9, borderRadius: RADIUS.full, alignItems: 'center' },
  tabText: { fontSize: 13, fontWeight: '700' },
  listContent: { padding: SPACING.md, paddingBottom: 96 },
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
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitle: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  doneText: { textDecorationLine: 'line-through' },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: RADIUS.sm },
  badgeText: { fontSize: 9, fontWeight: '800' },
  subjectName: { fontSize: 12, marginTop: 2 },
  dueText: { fontSize: 12, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  fieldLabel: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: SPACING.md },
  choiceChip: { flex: 1, paddingVertical: 8, borderRadius: RADIUS.sm, borderWidth: 1, alignItems: 'center' },
  choiceChipText: { fontSize: 12, fontWeight: '700' },
});
