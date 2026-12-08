import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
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
import { WeeklyActivityChart } from '../components/WeeklyActivityChart';
import { CircularProgress } from '../components/CircularProgress';
import { ProgressBar } from '../components/ProgressBar';
import { FormModal } from '../components/FormModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { FormField } from '../components/FormField';
import { SubjectPicker } from '../components/SubjectPicker';
import { EmptyState } from '../components/EmptyState';
import { showAlert } from '../utils/dialogs';
import { RADIUS, SPACING } from '../theme/theme';

export function ProgressScreen() {
  const { colors } = useTheme();
  const [range, setRange] = useState('weekly');
  const [dash, setDash] = useState(null);
  const [goals, setGoals] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [goalModal, setGoalModal] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [goalForm, setGoalForm] = useState({
    subject: null,
    title: '',
    targetHours: '10',
    completedHours: '0',
    period: 'weekly',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const flameScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(flameScale, {
          toValue: 1.14,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(flameScale, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [flameScale]);

  const loadAll = useCallback(async () => {
    try {
      const [dashRes, goalRes, subjRes] = await Promise.all([
        apiRequest('/dashboard'),
        apiRequest('/goals'),
        apiRequest('/subjects'),
      ]);
      setDash(dashRes);
      setGoals(goalRes);
      setSubjects(subjRes);
    } catch (err) {
      showAlert('Error', err.message || 'Unable to load progress.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll])
  );

  function openGoalModal(goal = null) {
    if (goal) {
      setEditingGoalId(goal._id);
      setGoalForm({
        subject: goal.subject?._id || goal.subject || null,
        title: goal.title,
        targetHours: String(goal.targetHours ?? 10),
        completedHours: String(goal.completedHours ?? 0),
        period: goal.period || 'weekly',
      });
    } else {
      setEditingGoalId(null);
      setGoalForm({
        subject: null,
        title: '',
        targetHours: '10',
        completedHours: '0',
        period: 'weekly',
      });
    }
    setGoalModal(true);
  }

  async function saveGoal() {
    if (!goalForm.title.trim()) {
      showAlert('Validation', 'Goal title is required.');
      return;
    }
    setSaving(true);
    try {
      const body = {
        ...goalForm,
        targetHours: Number(goalForm.targetHours || 1),
        completedHours: Number(goalForm.completedHours || 0),
      };
      if (editingGoalId) {
        await apiRequest(`/goals/${editingGoalId}`, { method: 'PUT', body });
      } else {
        await apiRequest('/goals', { method: 'POST', body });
      }
      setGoalModal(false);
      loadAll();
    } catch (err) {
      showAlert('Error', err.message || 'Could not save study goal.');
    } finally {
      setSaving(false);
    }
  }

  async function incrementGoalHours(goal) {
    const nextHours = Number((goal.completedHours + 1).toFixed(1));
    await apiRequest(`/goals/${goal._id}`, {
      method: 'PUT',
      body: {
        completedHours: nextHours,
        completed: nextHours >= goal.targetHours,
      },
    });
    loadAll();
  }

  async function toggleGoalComplete(goal) {
    await apiRequest(`/goals/${goal._id}`, {
      method: 'PUT',
      body: { completed: !goal.completed },
    });
    loadAll();
  }

  async function executeDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/goals/${deleteTarget._id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      showAlert('Delete Failed', err.message || 'Could not delete goal.');
    } finally {
      setDeleting(false);
    }
  }

  if (loading && !dash) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  const focusGoal = dash?.focus?.dailyGoalMinutes || 120;
  const focusToday = dash?.focus?.todayMinutes || 0;
  const studyGoalPct =
    dash?.overallProgressPercent > 0
      ? dash.overallProgressPercent
      : Math.min(100, Math.round((focusToday / Math.max(focusGoal, 1)) * 100));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top']}>
      <AnimatedBackground />
      <ScreenHeader
        title="My Progress"
        rightIcon="add-circle-outline"
        onRightPress={() => openGoalModal()}
      />

      <ScrollView
        style={{ flex: 1, zIndex: 1 }}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadAll();
            }}
          />
        }
      >
        <View
          style={[
            styles.rangeTabs,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={[styles.rangePill, range === 'weekly' && { backgroundColor: colors.primary }]}
            onPress={() => setRange('weekly')}
          >
            <Text
              style={[
                styles.rangeText,
                { color: range === 'weekly' ? '#FFFFFF' : colors.textMuted },
              ]}
            >
              Weekly
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.rangePill, range === 'monthly' && { backgroundColor: colors.primary }]}
            onPress={() => setRange('monthly')}
          >
            <Text
              style={[
                styles.rangeText,
                { color: range === 'monthly' ? '#FFFFFF' : colors.textMuted },
              ]}
            >
              Monthly
            </Text>
          </TouchableOpacity>
        </View>

        <FadeInView delay={40}>
          <WeeklyActivityChart
            data={range === 'weekly' ? dash?.weeklyActivity : dash?.monthlyActivity}
            title="Study Hours"
            periodLabel={range === 'weekly' ? 'This Week' : 'Last 4 Weeks'}
          />
        </FadeInView>

        <FadeInView delay={120}>
          <View style={styles.metricsRow}>
            <View
              style={[
                styles.metricCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <CircularProgress
                size={88}
                strokeWidth={9}
                percent={studyGoalPct}
                color={colors.success}
                trackColor={colors.successLight}
              >
                <Text style={[styles.ringPercent, { color: colors.text }]}>{studyGoalPct}%</Text>
              </CircularProgress>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Study Goal</Text>
            </View>

            <View
              style={[
                styles.metricCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Animated.View
                style={[
                  styles.flameCircle,
                  { backgroundColor: colors.dangerLight, transform: [{ scale: flameScale }] },
                ]}
              >
                <Ionicons name="flame" size={30} color={colors.accentRed} />
              </Animated.View>
              <Text style={[styles.streakValue, { color: colors.text }]}>
                {dash?.studyStreakDays ?? 0} {dash?.studyStreakDays === 1 ? 'Day' : 'Days'}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Study Streak</Text>
            </View>
          </View>
        </FadeInView>

        <View style={styles.goalsHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Study Goals</Text>
          <TouchableOpacity onPress={() => openGoalModal()}>
            <Text style={[styles.addLink, { color: colors.primary }]}>+ Add Goal</Text>
          </TouchableOpacity>
        </View>

        {goals.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <EmptyState
              icon="flag-outline"
              title="No study goals yet"
              message="Set a weekly or daily target to track your study hours."
            />
          </View>
        ) : (
          goals.map((goal) => {
            const pct = Math.min(
              100,
              Math.round(((goal.completedHours || 0) / Math.max(goal.targetHours || 1, 1)) * 100)
            );
            return (
              <View
                key={goal._id}
                style={[
                  styles.goalCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View style={styles.goalTop}>
                  <TouchableOpacity
                    style={styles.goalTitleWrap}
                    onPress={() => toggleGoalComplete(goal)}
                  >
                    <Ionicons
                      name={goal.completed ? 'checkmark-circle' : 'ellipse-outline'}
                      size={21}
                      color={goal.completed ? colors.success : colors.primary}
                    />
                    <Text
                      style={[
                        styles.goalTitle,
                        { color: goal.completed ? colors.textLight : colors.text },
                        goal.completed && styles.doneText,
                      ]}
                    >
                      {goal.title}
                    </Text>
                  </TouchableOpacity>
                  <View style={styles.goalActions}>
                    <TouchableOpacity
                      style={[styles.plusHourBtn, { backgroundColor: colors.primaryLight }]}
                      onPress={() => incrementGoalHours(goal)}
                    >
                      <Text style={[styles.plusHourText, { color: colors.primary }]}>+1h</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => openGoalModal(goal)}>
                      <Ionicons name="create-outline" size={19} color={colors.textMuted} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setDeleteTarget(goal)}>
                      <Ionicons name="trash-outline" size={19} color={colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.barWrap}>
                  <ProgressBar
                    percent={pct}
                    color={goal.completed ? colors.success : colors.primary}
                    height={7}
                  />
                </View>
                <Text style={[styles.goalMeta, { color: colors.textMuted }]}>
                  {goal.completedHours}h / {goal.targetHours}h ({pct}%) · {goal.period}
                  {goal.subject ? ` · ${goal.subject.name}` : ''}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      <FormModal
        visible={goalModal}
        title={editingGoalId ? 'Edit Study Goal' : 'New Study Goal'}
        onClose={() => setGoalModal(false)}
        onSave={saveGoal}
        saving={saving}
      >
        <SubjectPicker
          subjects={subjects}
          selectedId={goalForm.subject}
          onSelect={(subject) => setGoalForm((f) => ({ ...f, subject }))}
        />
        <FormField
          label="Goal Title"
          value={goalForm.title}
          onChangeText={(title) => setGoalForm((f) => ({ ...f, title }))}
          placeholder="e.g. Complete 10h of DBMS revision"
        />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <FormField
              label="Target Hours"
              value={goalForm.targetHours}
              onChangeText={(targetHours) => setGoalForm((f) => ({ ...f, targetHours }))}
              keyboardType="numeric"
            />
          </View>
          <View style={styles.col}>
            <FormField
              label="Completed Hours"
              value={goalForm.completedHours}
              onChangeText={(completedHours) => setGoalForm((f) => ({ ...f, completedHours }))}
              keyboardType="numeric"
            />
          </View>
        </View>
        <Text style={[styles.fieldLabel, { color: colors.text }]}>Goal Period</Text>
        <View style={styles.chipRow}>
          {['daily', 'weekly', 'monthly'].map((period) => (
            <TouchableOpacity
              key={period}
              style={[
                styles.choiceChip,
                { borderColor: colors.border },
                goalForm.period === period && {
                  backgroundColor: colors.primary,
                  borderColor: colors.primary,
                },
              ]}
              onPress={() => setGoalForm((f) => ({ ...f, period }))}
            >
              <Text
                style={[
                  styles.choiceChipText,
                  { color: goalForm.period === period ? '#FFFFFF' : colors.textMuted },
                ]}
              >
                {period.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </FormModal>

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Delete Goal"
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
  container: { padding: SPACING.md, paddingBottom: SPACING.xl },
  rangeTabs: {
    flexDirection: 'row',
    borderRadius: RADIUS.full,
    padding: 4,
    borderWidth: 1,
    marginBottom: SPACING.md,
  },
  rangePill: { flex: 1, paddingVertical: 9, borderRadius: RADIUS.full, alignItems: 'center' },
  rangeText: { fontSize: 13, fontWeight: '700' },
  metricsRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  metricCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  ringPercent: { fontSize: 18, fontWeight: '800' },
  flameCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  streakValue: { fontSize: 20, fontWeight: '800' },
  metricLabel: { fontSize: 12, fontWeight: '600', marginTop: 6 },
  goalsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  addLink: { fontSize: 13, fontWeight: '700' },
  emptyCard: { borderRadius: RADIUS.lg, borderWidth: 1 },
  goalCard: { borderRadius: RADIUS.md, padding: SPACING.md, borderWidth: 1, marginBottom: SPACING.sm },
  goalTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  goalTitleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  goalTitle: { fontSize: 14, fontWeight: '700', flexShrink: 1 },
  doneText: { textDecorationLine: 'line-through' },
  goalActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  plusHourBtn: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: RADIUS.sm },
  plusHourText: { fontSize: 12, fontWeight: '700' },
  barWrap: { marginVertical: SPACING.sm },
  goalMeta: { fontSize: 12 },
  twoCol: { flexDirection: 'row', gap: 10 },
  col: { flex: 1 },
  fieldLabel: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: SPACING.md },
  choiceChip: { flex: 1, paddingVertical: 8, borderRadius: RADIUS.sm, borderWidth: 1, alignItems: 'center' },
  choiceChipText: { fontSize: 12, fontWeight: '700' },
});
