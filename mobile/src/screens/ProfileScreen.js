import React, { useEffect, useState } from 'react';
import {
  Linking,
  Modal,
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
import { API_BASE_URL } from '../services/apiClient';
import { showAlert } from '../utils/dialogs';
import { RADIUS, SPACING } from '../theme/theme';

const REMINDERS_KEY = '@study_planner_reminders_enabled';
const PRIVACY_POLICY_URL = `${API_BASE_URL.replace(/\/api$/, '')}/privacy-policy`;

const PRIVACY_SECTIONS = [
  {
    title: '1. Information We Collect',
    body: 'We collect your account details (name, email, hashed password, optional course, semester, and daily study goal), the academic planning items you create (subjects, syllabus topics, study schedules, goals, assignments, exams, notes, and focus logs), and local device preferences (theme, reminders, and session token).',
  },
  {
    title: '2. How We Use Information',
    body: 'Your information is used solely to authenticate your account, sync your study schedules, calculate study progress, and display your deadlines and weekly activity charts.',
  },
  {
    title: '3. No Third-Party Sharing, Ads, or AI',
    body: 'Student Study Planner does not include third-party advertising SDKs, behavioral tracking, or external AI APIs. We never sell, rent, or trade your personal data.',
  },
  {
    title: '4. Data Security & Retention',
    body: 'App-to-server traffic uses HTTPS encryption and passwords are stored as bcrypt hashes in MongoDB. Your data is kept while your account remains active.',
  },
  {
    title: '5. Data Deletion & User Rights',
    body: 'You can edit or delete subjects, schedules, goals, assignments, exams, and notes directly inside the app anytime, or request full account deletion via our support page on GitHub.',
  },
  {
    title: '6. Policy Updates',
    body: 'We may update this Privacy Policy periodically. Any updates are published with a revised effective date on our hosted Privacy Policy page.',
  },
];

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
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  async function openOnlinePrivacyPolicy() {
    try {
      await Linking.openURL(PRIVACY_POLICY_URL);
    } catch {
      showAlert('Privacy Policy', `Visit:\n${PRIVACY_POLICY_URL}`);
    }
  }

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
            onPress={() => setPrivacyModalOpen(true)}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="shield-checkmark-outline" size={19} color={colors.primary} />
            </View>
            <View style={styles.menuBody}>
              <Text style={[styles.menuLabel, { color: colors.text }]}>Privacy Policy</Text>
              <Text style={[styles.menuSub, { color: colors.textMuted }]}>
                How your study data is protected
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
          </TouchableOpacity>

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

      <Modal
        visible={privacyModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setPrivacyModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.privacySheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.privacyHeader, { borderBottomColor: colors.border }]}>
              <View style={styles.privacyHeaderTitleWrap}>
                <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
                <Text style={[styles.privacyHeaderTitle, { color: colors.text }]}>Privacy Policy</Text>
              </View>
              <TouchableOpacity
                onPress={() => setPrivacyModalOpen(false)}
                style={styles.privacyCloseBtn}
              >
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.privacyBody} contentContainerStyle={styles.privacyBodyContent}>
              <View style={[styles.privacyMetaBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.privacyMetaText, { color: colors.text }]}>
                  Student Study Planner (StudyFlow)
                </Text>
                <Text style={[styles.privacyMetaSub, { color: colors.textMuted }]}>
                  Effective Date: December 8, 2026
                </Text>
              </View>

              <Text style={[styles.privacyIntro, { color: colors.textMuted }]}>
                We respect your privacy and collect only what is needed to run your personal study planner.
              </Text>

              {PRIVACY_SECTIONS.map((section) => (
                <View key={section.title} style={styles.privacySection}>
                  <Text style={[styles.privacySectionTitle, { color: colors.text }]}>
                    {section.title}
                  </Text>
                  <Text style={[styles.privacySectionBody, { color: colors.textMuted }]}>
                    {section.body}
                  </Text>
                </View>
              ))}
            </ScrollView>

            <View style={[styles.privacyFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.privacyLinkBtn, { borderColor: colors.primary }]}
                onPress={openOnlinePrivacyPolicy}
              >
                <Ionicons name="open-outline" size={16} color={colors.primary} />
                <Text style={[styles.privacyLinkText, { color: colors.primary }]}>Open Full Page</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.privacyDoneBtn, { backgroundColor: colors.primary }]}
                onPress={() => setPrivacyModalOpen(false)}
              >
                <Text style={styles.privacyDoneText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  privacySheet: {
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    borderTopWidth: 1,
    maxHeight: '85%',
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  privacyHeaderTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  privacyHeaderTitle: { fontSize: 17, fontWeight: '800' },
  privacyCloseBtn: { padding: 4 },
  privacyBody: { paddingHorizontal: SPACING.lg },
  privacyBodyContent: { paddingVertical: SPACING.md, paddingBottom: SPACING.lg },
  privacyMetaBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  privacyMetaText: { fontSize: 14, fontWeight: '700' },
  privacyMetaSub: { fontSize: 12, marginTop: 2 },
  privacyIntro: { fontSize: 13, lineHeight: 20, marginBottom: SPACING.md },
  privacySection: { marginBottom: SPACING.md },
  privacySectionTitle: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  privacySectionBody: { fontSize: 13, lineHeight: 19 },
  privacyFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
  },
  privacyLinkBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
  },
  privacyLinkText: { fontSize: 14, fontWeight: '700' },
  privacyDoneBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    paddingVertical: 12,
  },
  privacyDoneText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
