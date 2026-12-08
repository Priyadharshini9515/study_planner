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
import { useFocusEffect, useRoute } from '@react-navigation/native';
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
import { formatShortDate } from '../utils/dateUtils';
import { showAlert } from '../utils/dialogs';
import { RADIUS, SPACING } from '../theme/theme';

export function NotesScreen() {
  const { colors } = useTheme();
  const route = useRoute();
  const initialSubject = route.params?.subjectId || null;

  const [subjects, setSubjects] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [filterSubject, setFilterSubject] = useState(initialSubject);
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const [noteModal, setNoteModal] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [noteForm, setNoteForm] = useState({
    subject: initialSubject,
    title: '',
    content: '',
    tags: '',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [subjRes, noteRes] = await Promise.all([
        apiRequest('/subjects'),
        apiRequest('/notes'),
      ]);
      setSubjects(subjRes);
      setNotes(noteRes);
    } catch (err) {
      showAlert('Error', err.message || 'Unable to load notes.');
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

  function openNoteModal(note = null) {
    if (note) {
      setEditingNoteId(note._id);
      setNoteForm({
        subject: note.subject?._id || note.subject || null,
        title: note.title,
        content: note.content,
        tags: (note.tags || []).join(', '),
      });
    } else {
      setEditingNoteId(null);
      setNoteForm({
        subject: filterSubject,
        title: '',
        content: '',
        tags: '',
      });
    }
    setNoteModal(true);
  }

  async function saveNote() {
    if (!noteForm.title.trim() || !noteForm.content.trim()) {
      showAlert('Validation', 'Note title and content are required.');
      return;
    }
    setSaving(true);
    try {
      if (editingNoteId) {
        await apiRequest(`/notes/${editingNoteId}`, { method: 'PUT', body: noteForm });
      } else {
        await apiRequest('/notes', { method: 'POST', body: noteForm });
      }
      setNoteModal(false);
      loadData();
    } catch (err) {
      showAlert('Error', err.message || 'Could not save note.');
    } finally {
      setSaving(false);
    }
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/notes/${deleteTarget._id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showAlert('Delete Failed', err.message || 'Could not delete note.');
    } finally {
      setDeleting(false);
    }
  }

  const filteredNotes = notes.filter((n) => {
    const matchesSubject = !filterSubject || n.subject?._id === filterSubject;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
    return matchesSubject && matchesQuery;
  });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <AnimatedBackground />
      <ScreenHeader title="My Notes" showBack />

      <View style={[styles.searchWrap, { zIndex: 1 }]}>
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.card,
              borderColor: searchFocused ? colors.primary : colors.border,
              borderWidth: searchFocused ? 1.5 : 1,
            },
          ]}
        >
          <Ionicons
            name="search"
            size={18}
            color={searchFocused ? colors.primary : colors.textLight}
          />
          <TextInput
            style={[
              styles.searchInput,
              { color: colors.text },
              Platform.OS === 'web' ? { outlineStyle: 'none' } : null,
            ]}
            value={search}
            onChangeText={setSearch}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder="Search notes..."
            placeholderTextColor={colors.textLight}
          />
          {search.length > 0 ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={colors.textLight} />
            </TouchableOpacity>
          ) : null}
        </View>
        <SubjectPicker
          subjects={subjects}
          selectedId={filterSubject}
          onSelect={setFilterSubject}
        />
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
          {filteredNotes.length === 0 ? (
            <EmptyState
              icon="document-text-outline"
              title="No notes found"
              message="Tap the + button below to create subject-wise revision notes."
            />
          ) : (
            filteredNotes.map((note) => {
              const accent = note.subject?.color || colors.primary;
              return (
                <View
                  key={note._id}
                  style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={[styles.colorTile, { backgroundColor: accent }]}>
                    <Ionicons name="document-text-outline" size={20} color="#FFFFFF" />
                  </View>
                  <View style={styles.cardBody}>
                    <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
                      {note.title}
                    </Text>
                    <Text style={[styles.cardMeta, { color: colors.textMuted }]}>
                      {note.subject?.name ? `${note.subject.name} · ` : ''}
                      {formatShortDate(note.updatedAt || note.createdAt)}
                    </Text>
                    <Text style={[styles.notePreview, { color: colors.textLight }]} numberOfLines={2}>
                      {note.content}
                    </Text>
                  </View>
                  <View style={styles.actions}>
                    <TouchableOpacity onPress={() => openNoteModal(note)}>
                      <Ionicons name="create-outline" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setDeleteTarget(note)}>
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      <FloatingAddButton onPress={() => openNoteModal()} />

      <FormModal
        visible={noteModal}
        title={editingNoteId ? 'Edit Note' : 'New Subject Note'}
        onClose={() => setNoteModal(false)}
        onSave={saveNote}
        saving={saving}
      >
        <SubjectPicker
          subjects={subjects}
          selectedId={noteForm.subject}
          onSelect={(subject) => setNoteForm((f) => ({ ...f, subject }))}
        />
        <FormField
          label="Note Title"
          value={noteForm.title}
          onChangeText={(title) => setNoteForm((f) => ({ ...f, title }))}
          placeholder="e.g. DBMS - Normalization"
        />
        <FormField
          label="Content"
          value={noteForm.content}
          onChangeText={(content) => setNoteForm((f) => ({ ...f, content }))}
          placeholder="Write key formulas, definitions, or revision notes..."
          multiline
        />
        <FormField
          label="Tags (comma-separated)"
          value={noteForm.tags}
          onChangeText={(tags) => setNoteForm((f) => ({ ...f, tags }))}
          placeholder="exam, unit-2, formulas"
          autoCapitalize="none"
        />
      </FormModal>

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Delete Note"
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
  searchWrap: { paddingHorizontal: SPACING.md },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    marginBottom: SPACING.sm,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14 },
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
  colorTile: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  cardMeta: { fontSize: 12, marginTop: 2 },
  notePreview: { fontSize: 12, marginTop: 3 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
