import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiRequest } from '../services/apiClient';
import { AnimatedBackground } from '../components/AnimatedBackground';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { FadeInView } from '../components/FadeInView';
import { WeeklyActivityChart } from '../components/WeeklyActivityChart';
import { EmptyState } from '../components/EmptyState';
import { formatDateTime } from '../utils/dateUtils';
import { RADIUS, SPACING } from '../theme/theme';

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function DashboardScreen() {
  const { user } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const navigation = useNavigation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const bellTilt = useRef(new Animated.Value(0)).current;
  const handWave = useRef(new Animated.Value(0)).current;

  const remindersCount = data?.reminders?.length ?? 0;

  useEffect(() => {
    const waveLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(handWave, {
          toValue: 1,
          duration: 320,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(handWave, {
          toValue: -1,
          duration: 320,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(handWave, {
          toValue: 0.6,
          duration: 280,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(handWave, {
          toValue: 0,
          duration: 300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.delay(1800),
      ])
    );
    waveLoop.start();
    return () => waveLoop.stop();
  }, [handWave]);

  useEffect(() => {
    if (remindersCount <= 0) {
      bellTilt.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(2200),
        Animated.timing(bellTilt, {
          toValue: 1,
          duration: 90,
          easing: Easing.linear,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(bellTilt, {
          toValue: -1,
          duration: 120,
          easing: Easing.linear,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(bellTilt, {
          toValue: 0.7,
          duration: 100,
          easing: Easing.linear,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(bellTilt, {
          toValue: 0,
          duration: 90,
          easing: Easing.linear,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [bellTilt, remindersCount]);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiRequest('/dashboard');
      setData(res);
    } catch (err) {
      console.warn('Dashboard load error:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  async function toggleSchedule(schedule) {
    const nextStatus = schedule.status === 'completed' ? 'pending' : 'completed';
    await apiRequest(`/schedules/${schedule._id}`, {
      method: 'PUT',
      body: { status: nextStatus },
    });
    loadDashboard();
  }

  if (loading && !data) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  const firstName = user?.name?.split(' ')[0] || 'Student';
  const bellRotate = bellTilt.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-14deg', '14deg'],
  });
  const handRotate = handWave.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-16deg', '20deg'],
  });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.headerBg }]} edges={['top']}>
      <View style={[styles.rootWrap, { backgroundColor: colors.bg }]}>
        <AnimatedBackground />
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadDashboard();
              }}
            />
          }
        >
        <View style={[styles.headerBanner, { backgroundColor: colors.headerBg }]}>
          <AnimatedBackground variant="hero" />
          <View style={styles.headerTop}>
            <View style={styles.greetingWrap}>
              <Text style={[styles.greetingSub, { color: colors.headerSub }]}>
                {getGreeting()},
              </Text>
              <View style={styles.greetingNameRow}>
                <Text style={[styles.greetingName, { color: colors.headerText }]} numberOfLines={1}>
                  {firstName}
                </Text>
                <Animated.Text style={[styles.waveHand, { transform: [{ rotate: handRotate }] }]}>
                  👋
                </Animated.Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={[
                  styles.headerIconBtn,
                  { backgroundColor: isDark ? colors.surface : 'rgba(255,255,255,0.18)' },
                ]}
                onPress={toggleTheme}
              >
                <Ionicons
                  name={isDark ? 'sunny-outline' : 'moon-outline'}
                  size={20}
                  color={isDark ? colors.primary : '#FFFFFF'}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.headerIconBtn,
                  { backgroundColor: isDark ? colors.surface : 'rgba(255,255,255,0.18)' },
                ]}
                onPress={() => setRemindersOpen(true)}
              >
                <Animated.View style={{ transform: [{ rotate: bellRotate }] }}>
                  <Ionicons
                    name="notifications-outline"
                    size={21}
                    color={isDark ? colors.text : '#FFFFFF'}
                  />
                </Animated.View>
                {remindersCount > 0 ? (
                  <View style={[styles.bellBadge, { backgroundColor: colors.accentRed }]}>
                    <Text style={styles.bellBadgeText}>{remindersCount}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <FadeInView delay={40}>
          <View
            style={[
              styles.floatingSummaryCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
          <TouchableOpacity
            style={styles.summaryCol}
            onPress={() => navigation.navigate('Subjects')}
          >
            <View
              style={[
                styles.summaryIcon,
                { backgroundColor: colors.primaryLight },
              ]}
            >
              <Ionicons name="book" size={18} color={colors.primary} />
            </View>
            <Text style={[styles.summaryNum, { color: colors.text }]}>
              {data?.syllabus?.subjectCount ?? 0}
            </Text>
            <Text style={[styles.summaryLbl, { color: colors.textMuted }]} numberOfLines={1}>
              Subjects
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.summaryCol}
            onPress={() => navigation.navigate('Planner')}
          >
            <View
              style={[
                styles.summaryIcon,
                { backgroundColor: colors.warningLight },
              ]}
            >
              <Ionicons name="checkbox" size={18} color="#F59E0B" />
            </View>
            <Text style={[styles.summaryNum, { color: colors.text }]}>
              {data?.tasks?.pendingCount ?? 0}
            </Text>
            <Text style={[styles.summaryLbl, { color: colors.textMuted }]} numberOfLines={1}>
              Tasks
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.summaryCol}
            onPress={() => navigation.navigate('Assignments')}
          >
            <View
              style={[
                styles.summaryIcon,
                { backgroundColor: isDark ? colors.dangerLight : '#FCE7F3' },
              ]}
            >
              <Ionicons
                name="document-text"
                size={18}
                color={isDark ? colors.accentRed : '#DB2777'}
              />
            </View>
            <Text style={[styles.summaryNum, { color: colors.text }]}>
              {data?.tasks?.pendingAssignments?.length ?? 0}
            </Text>
            <Text style={[styles.summaryLbl, { color: colors.textMuted }]} numberOfLines={1}>
              Assignments
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.summaryCol}
            onPress={() => navigation.navigate('ExamTracker')}
          >
            <View
              style={[
                styles.summaryIcon,
                { backgroundColor: colors.successLight },
              ]}
            >
              <Ionicons name="trophy" size={18} color={colors.success} />
            </View>
            <Text style={[styles.summaryNum, { color: colors.text }]}>
              {data?.upcomingExams?.length ?? 0}
            </Text>
            <Text style={[styles.summaryLbl, { color: colors.textMuted }]} numberOfLines={1}>
              Exams
            </Text>
          </TouchableOpacity>
          </View>
        </FadeInView>

        <View style={styles.body}>
          <FadeInView delay={110}>
            <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Today's Plan</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Planner')}>
              <Text style={[styles.viewAll, { color: colors.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {data?.tasks?.todaySchedules?.length ? (
              data.tasks.todaySchedules.map((sched, index) => {
                const done = sched.status === 'completed';
                const accent = sched.subject?.color || colors.primary;
                return (
                  <TouchableOpacity
                    key={sched._id}
                    style={[
                      styles.planRow,
                      index > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                    ]}
                    onPress={() => toggleSchedule(sched)}
                  >
                    <View
                      style={[
                        styles.planCheck,
                        { borderColor: colors.textLight },
                        done && { backgroundColor: colors.success, borderColor: colors.success },
                      ]}
                    >
                      {done ? <Ionicons name="checkmark" size={14} color="#FFFFFF" /> : null}
                    </View>
                    <View style={[styles.subjectDotBox, { backgroundColor: `${accent}22` }]}>
                      <Ionicons name="book-outline" size={16} color={accent} />
                    </View>
                    <View style={styles.planInfo}>
                      <Text
                        style={[
                          styles.planTitle,
                          { color: done ? colors.textLight : colors.text },
                          done && styles.doneText,
                        ]}
                        numberOfLines={1}
                      >
                        {sched.subject?.name || sched.title}
                      </Text>
                      <Text style={[styles.planSub, { color: colors.textMuted }]} numberOfLines={1}>
                        {sched.title}
                      </Text>
                    </View>
                    <Text style={[styles.planTime, { color: colors.textMuted }]}>
                      {sched.startTime}
                    </Text>
                  </TouchableOpacity>
                );
              })
            ) : (
              <EmptyState
                icon="calendar-clear-outline"
                title="No plans for today"
                message="Tap View All to add a study block in your Study Planner."
              />
            )}
            </View>
          </FadeInView>

          <FadeInView delay={170}>
            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: SPACING.sm }]}>
              Quick Access
            </Text>
          <View style={styles.quickMatrix}>
            <View style={styles.quickRow}>
              <AnimatedPressable
                style={styles.quickFlex}
                onPress={() => navigation.navigate('Subjects')}
              >
                <View style={[styles.quickTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={[styles.quickIcon, { backgroundColor: colors.primaryLight }]}>
                    <Ionicons name="library-outline" size={20} color={colors.primary} />
                  </View>
                  <Text style={[styles.quickLabel, { color: colors.text }]} numberOfLines={1}>
                    My Subjects
                  </Text>
                </View>
              </AnimatedPressable>

              <AnimatedPressable
                style={styles.quickFlex}
                onPress={() => navigation.navigate('Assignments')}
              >
                <View style={[styles.quickTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View
                    style={[
                      styles.quickIcon,
                      { backgroundColor: isDark ? '#162238' : '#DBEAFE' },
                    ]}
                  >
                    <Ionicons name="clipboard-outline" size={20} color="#3B82F6" />
                  </View>
                  <Text style={[styles.quickLabel, { color: colors.text }]} numberOfLines={1}>
                    Assignments
                  </Text>
                </View>
              </AnimatedPressable>
            </View>

            <View style={styles.quickRow}>
              <AnimatedPressable
                style={styles.quickFlex}
                onPress={() => navigation.navigate('ExamTracker')}
              >
                <View style={[styles.quickTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={[styles.quickIcon, { backgroundColor: colors.dangerLight }]}>
                    <Ionicons name="school-outline" size={20} color={colors.danger} />
                  </View>
                  <Text style={[styles.quickLabel, { color: colors.text }]} numberOfLines={1}>
                    Exam Tracker
                  </Text>
                </View>
              </AnimatedPressable>

              <AnimatedPressable
                style={styles.quickFlex}
                onPress={() => navigation.navigate('Notes')}
              >
                <View style={[styles.quickTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={[styles.quickIcon, { backgroundColor: colors.successLight }]}>
                    <Ionicons name="document-text-outline" size={20} color={colors.success} />
                  </View>
                  <Text style={[styles.quickLabel, { color: colors.text }]} numberOfLines={1}>
                    My Notes
                  </Text>
                </View>
              </AnimatedPressable>
            </View>
            </View>
          </FadeInView>

          <FadeInView delay={230}>
            <WeeklyActivityChart data={data?.weeklyActivity} title="Weekly Study Activity" />
          </FadeInView>
        </View>
      </ScrollView>
      </View>

      <Modal
        visible={remindersOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setRemindersOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Deadline Reminders</Text>
              <TouchableOpacity onPress={() => setRemindersOpen(false)}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {data?.reminders?.length ? (
                data.reminders.map((item) => (
                  <View
                    key={`${item.type}-${item.id}`}
                    style={[styles.reminderItem, { borderTopColor: colors.border }]}
                  >
                    <View
                      style={[
                        styles.remPill,
                        { backgroundColor: item.overdue ? colors.dangerLight : colors.warningLight },
                      ]}
                    >
                      <Text
                        style={[
                          styles.remPillText,
                          { color: item.overdue ? colors.danger : colors.warning },
                        ]}
                      >
                        {item.overdue ? 'OVERDUE' : item.type.toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.planInfo}>
                      <Text style={[styles.planTitle, { color: colors.text }]}>{item.title}</Text>
                      <Text style={[styles.planSub, { color: colors.textMuted }]}>
                        {item.subject?.name ? `${item.subject.name} · ` : ''}
                        {formatDateTime(item.dueDate)}
                      </Text>
                    </View>
                  </View>
                ))
              ) : (
                <EmptyState
                  icon="checkmark-done-outline"
                  title="All caught up!"
                  message="No urgent assignment or exam reminders right now."
                />
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  rootWrap: { flex: 1 },
  scrollView: { flex: 1, zIndex: 1, backgroundColor: 'transparent' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { flexGrow: 1, paddingBottom: SPACING.xl },
  greetingNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  waveHand: { fontSize: 22 },
  headerBanner: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: 56,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  greetingWrap: { flex: 1 },
  greetingSub: { fontSize: 14, fontWeight: '600' },
  greetingName: { fontSize: 23, fontWeight: '800', marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  floatingSummaryCard: {
    marginHorizontal: SPACING.md,
    marginTop: -36,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },
  summaryCol: { flex: 1, alignItems: 'center', paddingHorizontal: 2 },
  summaryIcon: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  summaryNum: { fontSize: 18, fontWeight: '800' },
  summaryLbl: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  body: { padding: SPACING.md },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    marginTop: SPACING.xs,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  viewAll: { fontSize: 13, fontWeight: '700' },
  card: {
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderWidth: 1,
    marginBottom: SPACING.md,
  },
  planRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 10 },
  planCheck: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjectDotBox: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planInfo: { flex: 1 },
  planTitle: { fontSize: 14, fontWeight: '700' },
  planSub: { fontSize: 12, marginTop: 1 },
  doneText: { textDecorationLine: 'line-through' },
  planTime: { fontSize: 12, fontWeight: '600' },
  quickMatrix: { gap: SPACING.sm, marginBottom: SPACING.md },
  quickRow: { flexDirection: 'row', gap: SPACING.sm },
  quickFlex: { flex: 1 },
  quickTile: {
    width: '100%',
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
  },
  quickIcon: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { flex: 1, fontSize: 13, fontWeight: '700' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: SPACING.lg,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  reminderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  remPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.sm },
  remPillText: { fontSize: 10, fontWeight: '800' },
});
