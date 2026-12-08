const express = require('express');
const Subject = require('../models/Subject');
const StudySchedule = require('../models/StudySchedule');
const StudyGoal = require('../models/StudyGoal');
const Assignment = require('../models/Assignment');
const Exam = require('../models/Exam');
const FocusSession = require('../models/FocusSession');
const {
  buildWeeklyActivity,
  buildMonthlyActivity,
  calculateStudyStreak,
  toLocalIsoDate,
} = require('../utils/weeklyActivity');

const router = express.Router();

function isWithinReminderWindow(targetDate, reminderHoursBefore, now) {
  const diffMs = new Date(targetDate).getTime() - now.getTime();
  const hoursLeft = diffMs / (1000 * 60 * 60);
  const windowHours = Number.isFinite(reminderHoursBefore) ? reminderHoursBefore : 24;
  return hoursLeft <= Math.max(windowHours, 24);
}

router.get('/', async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayIso = toLocalIsoDate(now);

    const [subjects, schedules, goals, assignments, exams, focusSessions] = await Promise.all([
      Subject.find({ user: userId }).lean(),
      StudySchedule.find({ user: userId }).populate('subject', 'name code color').sort({ date: 1, startTime: 1 }).lean(),
      StudyGoal.find({ user: userId }).populate('subject', 'name code color').lean(),
      Assignment.find({ user: userId }).populate('subject', 'name code color').sort({ dueDate: 1 }).lean(),
      Exam.find({ user: userId, examDate: { $gte: startOfToday } })
        .populate('subject', 'name code color')
        .sort({ examDate: 1 })
        .lean(),
      FocusSession.find({ user: userId, mode: 'focus' }).lean(),
    ]);

    const pendingSchedules = schedules.filter((s) => s.status === 'pending');
    const completedSchedules = schedules.filter((s) => s.status === 'completed');
    const pendingAssignments = assignments.filter((a) => a.status === 'pending');
    const completedAssignments = assignments.filter((a) => a.status === 'completed');

    const pendingTasksCount = pendingSchedules.length + pendingAssignments.length;
    const completedTasksCount = completedSchedules.length + completedAssignments.length;
    const totalTasksCount = pendingTasksCount + completedTasksCount;

    let totalTopics = 0;
    let completedTopics = 0;
    for (const subj of subjects) {
      const topics = subj.syllabusTopics || [];
      totalTopics += topics.length;
      completedTopics += topics.filter((t) => t.completed).length;
    }

    const completedGoalsCount = goals.filter((g) => g.completed).length;
    const totalGoalsCount = goals.length;

    const todayFocusMinutes = focusSessions
      .filter((s) => new Date(s.completedAt) >= startOfToday)
      .reduce((sum, s) => sum + s.durationMinutes, 0);

    const totalFocusMinutes = focusSessions.reduce((sum, s) => sum + s.durationMinutes, 0);

    const assignmentReminders = pendingAssignments
      .filter((a) => isWithinReminderWindow(a.dueDate, a.reminderHoursBefore, now))
      .map((a) => ({
        id: a._id,
        type: 'assignment',
        title: a.title,
        dueDate: a.dueDate,
        priority: a.priority,
        subject: a.subject,
        overdue: new Date(a.dueDate).getTime() < now.getTime(),
      }));

    const examReminders = exams
      .filter((e) => isWithinReminderWindow(e.examDate, e.reminderHoursBefore, now))
      .map((e) => ({
        id: e._id,
        type: 'exam',
        title: e.title,
        dueDate: e.examDate,
        location: e.location,
        subject: e.subject,
        overdue: false,
      }));

    const reminders = [...assignmentReminders, ...examReminders].sort(
      (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    );

    const progressComponents = [];
    if (totalTasksCount > 0) {
      progressComponents.push((completedTasksCount / totalTasksCount) * 100);
    }
    if (totalTopics > 0) {
      progressComponents.push((completedTopics / totalTopics) * 100);
    }
    if (totalGoalsCount > 0) {
      progressComponents.push((completedGoalsCount / totalGoalsCount) * 100);
    }

    const overallProgressPercent =
      progressComponents.length > 0
        ? Math.round(progressComponents.reduce((a, b) => a + b, 0) / progressComponents.length)
        : 0;

    const todaySchedules = schedules.filter((s) => s.date === todayIso);
    const weeklyActivity = buildWeeklyActivity(focusSessions, schedules, now);
    const monthlyActivity = buildMonthlyActivity(focusSessions, schedules, now);
    const studyStreakDays = calculateStudyStreak(focusSessions, schedules, now);

    res.json({
      tasks: {
        pendingCount: pendingTasksCount,
        completedCount: completedTasksCount,
        totalCount: totalTasksCount,
        pendingSchedules: pendingSchedules.slice(0, 5),
        pendingAssignments: pendingAssignments.slice(0, 5),
        todaySchedules,
      },
      upcomingExams: exams.slice(0, 5),
      reminders: reminders.slice(0, 6),
      goals: {
        totalCount: totalGoalsCount,
        completedCount: completedGoalsCount,
        active: goals.filter((g) => !g.completed).slice(0, 4),
      },
      syllabus: {
        subjectCount: subjects.length,
        totalTopics,
        completedTopics,
        completionPercent: totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
      },
      focus: {
        todayMinutes: todayFocusMinutes,
        totalMinutes: totalFocusMinutes,
        dailyGoalMinutes: req.user.dailyGoalMinutes,
      },
      weeklyActivity,
      monthlyActivity,
      studyStreakDays,
      overallProgressPercent,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
