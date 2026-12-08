import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AnimatedBackground } from '../components/AnimatedBackground';
import { ScreenHeader } from '../components/ScreenHeader';
import { FormModal } from '../components/FormModal';
import { FormField } from '../components/FormField';
import { ConfirmModal } from '../components/ConfirmModal';
import { showAlert } from '../utils/dialogs';
import { RADIUS, SPACING } from '../theme/theme';

const REMINDERS_KEY = '@study_planner_reminders_enabled';

export function ProfileScreen() {
  const { user, updateProfile, logout } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const [name, setName] = useState(user?.name || '');
  const [course, setCourse] = useState(user?.course || '');
  const [semester, setSemester] = useState(user?.semester || '');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(String(user?.dailyGoalMinutes || 120));
  const [remindersEnabled, setRemindersEnabled] = useState(true);

  const [editProfileModal, setEditProfileModal] = useState(false);
  const [goalModal, setGoalModal] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(REMINDERS_KEY).then((val) => {
      if (val !== null) setRemindersEnabled(val === 'true');
    });
  }, []);

  async function toggleReminders(nextValue) {
    setRemindersEnabled(nextValue);
    await AsyncStorage.setItem(REMINDERS_KEY, String(nextValue));
  }

  async function saveProfileFields() {
    if (!name.trim()) {
      showAlert('Validation', 'Name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        course: course.trim(),
        semester: semester.trim(),
        dailyGoalMinutes: Number(dailyGoalMinutes || 120),
      });
      setEditProfileModal(false);
      setGoalModal(false);
      showAlert('Saved', 'Your student profile has been updated.');
    } catch (err) {
      showAlert('Error', err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <AnimatedBackground />
      <ScreenHeader title="Profile" />

      <ScrollView style={{ flex: 1, zIndex: 1 }} contentContainerStyle={styles.container}>
        <View style={styles.avatarSection}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>
              {(user?.name || 'S').charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.name, { color: colors.text }]}>{user?.name}</Text>
          <Text style={[styles.email, { color: colors.textMuted }]}>{user?.email}</Text>
          {user?.course || user?.semester ? (
            <Text style={[styles.metaLine, { color: colors.primary }]}>
              {[user?.course, user?.semester].filter(Boolean).join(' · ')}
            </Text>
          ) : null}
        </View>

        <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <TouchableOpacity style={styles.menuRow} onPress={() => setEditProfileModal(true)}>
            <View style={[styles.menuIcon, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="create-outline" size={19} color={colors.primary} />
            </View>
            <Text style={[styles.menuLabel, { color: colors.text }]}>Edit Profile</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuRow, { borderTopWidth: 1, borderTopColor: colors.border }]}
            onPress={() => setGoalModal(true)}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.dangerLight }]}>
              <Ionicons name="radio-button-on-outline" size={19} color={colors.danger} />
            </View>
            <View style={styles.menuBody}>
              <Text style={[styles.menuLabel, { color: colors.text }]}>Study Goals</Text>
              <Text style={[styles.menuSub, { color: colors.textMuted }]}>
                {dailyGoalMinutes} min/day daily focus target
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
          </TouchableOpacity>

          <View style={[styles.menuRow, { borderTopWidth: 1, borderTopColor: colors.border }]}>
            <View style={[styles.menuIcon, { backgroundColor: colors.warningLight }]}>
              <Ionicons name="notifications-outline" size={19} color={colors.warning} />
            </View>
            <Text style={[styles.menuLabel, { color: colors.text }]}>Reminders</Text>
            <Switch
              value={remindersEnabled}
              onValueChange={toggleReminders}
              trackColor={{ false: colors.border, true: colors.primarySoft }}
              thumbColor={remindersEnabled ? colors.primary : '#f4f3f4'}
            />
          </View>

          <View style={[styles.menuRow, { borderTopWidth: 1, borderTopColor: colors.border }]}>
            <View style={[styles.menuIcon, { backgroundColor: colors.successLight }]}>
              <Ionicons
                name={isDark ? 'moon' : 'sunny-outline'}
                size={19}
                color={colors.success}
              />
            </View>
            <View style={styles.menuBody}>
              <Text style={[styles.menuLabel, { color: colors.text }]}>Dark Theme</Text>
              <Text style={[styles.menuSub, { color: colors.textMuted }]}>
                {isDark ? 'Black · Green · Red active' : 'Light StudyFlow theme active'}
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.primarySoft }}
              thumbColor={isDark ? colors.primary : '#f4f3f4'}
            />
          </View>

          <TouchableOpacity
            style={[styles.menuRow, { borderTopWidth: 1, borderTopColor: colors.border }]}
            onPress={() => setLogoutModalOpen(true)}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.dangerLight }]}>
              <Ionicons name="log-out-outline" size={19} color={colors.danger} />
            </View>
            <Text style={[styles.menuLabel, { color: colors.danger }]}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <FormModal
        visible={editProfileModal}
        title="Edit Profile"
        onClose={() => setEditProfileModal(false)}
        onSave={saveProfileFields}
        saving={saving}
      >
        <FormField label="Full Name" value={name} onChangeText={setName} />
        <FormField label="Course / Major" value={course} onChangeText={setCourse} />
        <FormField label="Semester / Year" value={semester} onChangeText={setSemester} />
      </FormModal>

      <FormModal
        visible={goalModal}
        title="Daily Focus Goal"
        onClose={() => setGoalModal(false)}
        onSave={saveProfileFields}
        saving={saving}
      >
        <FormField
          label="Daily Study Focus Target (minutes)"
          value={dailyGoalMinutes}
          onChangeText={setDailyGoalMinutes}
          keyboardType="numeric"
        />
      </FormModal>

      <ConfirmModal
        visible={logoutModalOpen}
        title="Logout"
        message="Are you sure you want to sign out of your account?"
        confirmLabel="Logout"
        danger
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={async () => {
          setLogoutModalOpen(false);
          await logout();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: SPACING.md, paddingBottom: SPACING.xl },
  avatarSection: { alignItems: 'center', paddingVertical: SPACING.md, marginBottom: SPACING.md },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  avatarText: { color: '#FFFFFF', fontSize: 32, fontWeight: '800' },
  name: { fontSize: 20, fontWeight: '800' },
  email: { fontSize: 13, marginTop: 2 },
  metaLine: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  menuCard: { borderRadius: RADIUS.lg, borderWidth: 1, paddingHorizontal: SPACING.md },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 12 },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBody: { flex: 1 },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '700' },
  menuSub: { fontSize: 12, marginTop: 1 },
});
