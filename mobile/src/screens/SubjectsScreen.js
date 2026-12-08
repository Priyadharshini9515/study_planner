import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../services/apiClient';
import { useTheme } from '../context/ThemeContext';
import { AnimatedBackground } from '../components/AnimatedBackground';
import { ScreenHeader } from '../components/ScreenHeader';
import { FormModal } from '../components/FormModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { FormField } from '../components/FormField';
import { ProgressBar } from '../components/ProgressBar';
import { EmptyState } from '../components/EmptyState';
import { showAlert } from '../utils/dialogs';
import { RADIUS, SPACING, SUBJECT_COLORS } from '../theme/theme';

export function SubjectsScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [expandedSubjectId, setExpandedSubjectId] = useState(null);
  const [newTopicText, setNewTopicText] = useState('');

  const [subjectModal, setSubjectModal] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState(null);
  const [subjectForm, setSubjectForm] = useState({
    name: '',
    code: '',
    instructor: '',
    color: SUBJECT_COLORS[0],
  });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const subjRes = await apiRequest('/subjects');
      setSubjects(subjRes);
    } catch (err) {
      showAlert('Error', err.message || 'Failed to load subjects.');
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

  function openSubjectModal(subj = null) {
    if (subj) {
      setEditingSubjectId(subj._id);
      setSubjectForm({
        name: subj.name,
        code: subj.code || '',
        instructor: subj.instructor || '',
        color: subj.color || SUBJECT_COLORS[0],
      });
    } else {
      setEditingSubjectId(null);
      setSubjectForm({ name: '', code: '', instructor: '', color: SUBJECT_COLORS[0] });
    }
    setSubjectModal(true);
  }

  async function saveSubject() {
    if (!subjectForm.name.trim()) {
      showAlert('Validation', 'Subject name is required.');
      return;
    }
    setSaving(true);
    try {
      if (editingSubjectId) {
        await apiRequest(`/subjects/${editingSubjectId}`, { method: 'PUT', body: subjectForm });
      } else {
        await apiRequest('/subjects', { method: 'POST', body: subjectForm });
      }
      setSubjectModal(false);
      loadData();
    } catch (err) {
      showAlert('Error', err.message || 'Could not save subject.');
    } finally {
      setSaving(false);
    }
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/subjects/${deleteTarget._id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showAlert('Delete Failed', err.message || 'Could not delete subject.');
    } finally {
      setDeleting(false);
    }
  }

  async function addTopic(subjectId) {
    const title = newTopicText.trim();
    if (!title) return;
    await apiRequest(`/subjects/${subjectId}/topics`, {
      method: 'POST',
      body: { title },
    });
    setNewTopicText('');
    loadData();
  }

  async function toggleTopic(subjectId, topic) {
    await apiRequest(`/subjects/${subjectId}/topics/${topic._id}`, {
      method: 'PATCH',
      body: { completed: !topic.completed },
    });
    loadData();
  }

  async function deleteTopic(subjectId, topicId) {
    await apiRequest(`/subjects/${subjectId}/topics/${topicId}`, {
      method: 'DELETE',
    });
    loadData();
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <AnimatedBackground />
      <ScreenHeader
        title="My Subjects"
        showBack
        rightIcon="add"
        onRightPress={() => openSubjectModal()}
      />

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
          {subjects.length === 0 ? (
            <EmptyState
              icon="library-outline"
              title="No subjects added"
              message="Tap the + icon above to create your subjects and track syllabus chapters."
            />
          ) : (
            subjects.map((subj) => {
              const topics = subj.syllabusTopics || [];
              const doneCount = topics.filter((t) => t.completed).length;
              const pct = topics.length ? Math.round((doneCount / topics.length) * 100) : 0;
              const expanded = expandedSubjectId === subj._id;
              const accent = subj.color || colors.primary;

              return (
                <View
                  key={subj._id}
                  style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={styles.subjHeader}>
                    <TouchableOpacity
                      style={styles.subjToggleArea}
                      onPress={() => setExpandedSubjectId(expanded ? null : subj._id)}
                    >
                      <View style={[styles.iconTile, { backgroundColor: accent }]}>
                        <Ionicons name="book-outline" size={20} color="#FFFFFF" />
                      </View>
                      <View style={styles.subjInfo}>
                        <View style={styles.titleLine}>
                          <Text style={[styles.subjTitle, { color: colors.text }]} numberOfLines={1}>
                            {subj.name}
                          </Text>
                          <Text style={[styles.pctText, { color: colors.textMuted }]}>{pct}%</Text>
                        </View>
                        <Text style={[styles.subjMeta, { color: colors.textMuted }]}>
                          {doneCount} / {topics.length} Chapters
                          {subj.code ? ` · ${subj.code}` : ''}
                        </Text>
                        <View style={styles.progressWrap}>
                          <ProgressBar percent={pct} color={accent} height={6} />
                        </View>
                      </View>
                    </TouchableOpacity>
                    <View style={styles.actionsCol}>
                      <TouchableOpacity
                        style={styles.iconBtn}
                        onPress={() => openSubjectModal(subj)}
                      >
                        <Ionicons name="create-outline" size={18} color={colors.textMuted} />
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.iconBtn} onPress={() => setDeleteTarget(subj)}>
                        <Ionicons name="trash-outline" size={18} color={colors.danger} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {expanded ? (
                    <View style={[styles.syllabusBox, { borderTopColor: colors.border }]}>
                      <View style={styles.syllabusHeader}>
                        <Text style={[styles.syllabusTitle, { color: colors.text }]}>
                          Syllabus Tracker
                        </Text>
                        <TouchableOpacity
                          onPress={() => navigation.navigate('Notes', { subjectId: subj._id })}
                        >
                          <Text style={[styles.notesLink, { color: colors.primary }]}>
                            View Notes
                          </Text>
                        </TouchableOpacity>
                      </View>
                      {topics.map((topic) => (
                        <View key={topic._id} style={styles.topicRow}>
                          <TouchableOpacity
                            style={styles.topicCheck}
                            onPress={() => toggleTopic(subj._id, topic)}
                          >
                            <Ionicons
                              name={topic.completed ? 'checkbox' : 'square-outline'}
                              size={20}
                              color={topic.completed ? colors.success : colors.textMuted}
                            />
                            <Text
                              style={[
                                styles.topicText,
                                { color: topic.completed ? colors.textLight : colors.text },
                                topic.completed && styles.topicDoneText,
                              ]}
                            >
                              {topic.title}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => deleteTopic(subj._id, topic._id)}>
                            <Ionicons name="close-circle-outline" size={18} color={colors.textLight} />
                          </TouchableOpacity>
                        </View>
                      ))}

                      <View style={styles.addTopicRow}>
                        <TextInput
                          style={[
                            styles.topicInput,
                            {
                              borderColor: colors.border,
                              backgroundColor: colors.surface,
                              color: colors.text,
                            },
                            Platform.OS === 'web' ? { outlineStyle: 'none' } : null,
                          ]}
                          value={newTopicText}
                          onChangeText={setNewTopicText}
                          placeholder="Add syllabus chapter or unit..."
                          placeholderTextColor={colors.textLight}
                        />
                        <TouchableOpacity
                          style={[styles.topicAddBtn, { backgroundColor: colors.primary }]}
                          onPress={() => addTopic(subj._id)}
                        >
                          <Text style={styles.topicAddText}>Add</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : null}
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      <FormModal
        visible={subjectModal}
        title={editingSubjectId ? 'Edit Subject' : 'Add Subject'}
        onClose={() => setSubjectModal(false)}
        onSave={saveSubject}
        saving={saving}
      >
        <FormField
          label="Subject Name"
          value={subjectForm.name}
          onChangeText={(name) => setSubjectForm((f) => ({ ...f, name }))}
          placeholder="e.g. Mathematics"
        />
        <FormField
          label="Subject Code (Optional)"
          value={subjectForm.code}
          onChangeText={(code) => setSubjectForm((f) => ({ ...f, code }))}
          placeholder="e.g. MA301"
          autoCapitalize="characters"
        />
        <FormField
          label="Instructor (Optional)"
          value={subjectForm.instructor}
          onChangeText={(instructor) => setSubjectForm((f) => ({ ...f, instructor }))}
          placeholder="e.g. Prof. Rao"
        />
        <Text style={[styles.colorLabel, { color: colors.text }]}>Color Tag</Text>
        <View style={styles.colorRow}>
          {SUBJECT_COLORS.map((color) => (
            <TouchableOpacity
              key={color}
              style={[
                styles.colorCircle,
                { backgroundColor: color },
                subjectForm.color === color && { borderWidth: 3, borderColor: colors.text },
              ]}
              onPress={() => setSubjectForm((f) => ({ ...f, color }))}
            />
          ))}
        </View>
      </FormModal>

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Delete Subject"
        message={deleteTarget ? `Delete "${deleteTarget.name}" and its syllabus tracker?` : ''}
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
  content: { padding: SPACING.md, paddingBottom: SPACING.xl },
  card: { borderRadius: RADIUS.md, padding: SPACING.md, borderWidth: 1, marginBottom: SPACING.sm },
  subjHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  subjToggleArea: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjInfo: { flex: 1 },
  titleLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subjTitle: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  pctText: { fontSize: 13, fontWeight: '700', marginLeft: 8 },
  subjMeta: { fontSize: 12, marginTop: 2 },
  progressWrap: { marginTop: 6 },
  actionsCol: { gap: 8, alignItems: 'center' },
  iconBtn: { padding: 3 },
  syllabusBox: { marginTop: SPACING.md, paddingTop: SPACING.sm, borderTopWidth: 1 },
  syllabusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  syllabusTitle: { fontSize: 13, fontWeight: '700' },
  notesLink: { fontSize: 12, fontWeight: '700' },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  topicCheck: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  topicText: { fontSize: 14 },
  topicDoneText: { textDecorationLine: 'line-through' },
  addTopicRow: { flexDirection: 'row', gap: 8, marginTop: SPACING.sm },
  topicInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  topicAddBtn: { paddingHorizontal: 14, justifyContent: 'center', borderRadius: RADIUS.sm },
  topicAddText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  colorLabel: { fontSize: 13, fontWeight: '600', marginBottom: 8 },
  colorRow: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  colorCircle: { width: 28, height: 28, borderRadius: 14 },
});
