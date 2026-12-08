const express = require('express');
const FocusSession = require('../models/FocusSession');
const StudySchedule = require('../models/StudySchedule');
const { resolveOwnedSubject } = require('../utils/crudFactory');
const { buildWeeklyActivity } = require('../utils/weeklyActivity');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const sessions = await FocusSession.find({ user: req.user._id })
      .populate('subject', 'name code color')
      .sort({ completedAt: -1 })
      .limit(30);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - 6);

    const [allFocusSessions, schedules] = await Promise.all([
      FocusSession.find({
        user: req.user._id,
        mode: 'focus',
      })
        .select('durationMinutes completedAt mode')
        .lean(),
      StudySchedule.find({ user: req.user._id, status: 'completed' })
        .select('date startTime endTime status')
        .lean(),
    ]);

    let todayMinutes = 0;
    let weekMinutes = 0;
    let totalMinutes = 0;

    for (const s of allFocusSessions) {
      totalMinutes += s.durationMinutes;
      if (new Date(s.completedAt) >= startOfToday) {
        todayMinutes += s.durationMinutes;
      }
      if (new Date(s.completedAt) >= startOfWeek) {
        weekMinutes += s.durationMinutes;
      }
    }

    const weeklyActivity = buildWeeklyActivity(allFocusSessions, schedules, now);

    res.json({
      sessions,
      weeklyActivity,
      stats: {
        todayMinutes,
        weekMinutes,
        totalMinutes,
        totalFocusSessions: allFocusSessions.length,
        dailyGoalMinutes: req.user.dailyGoalMinutes,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { subject, durationMinutes, mode, completedAt } = req.body;
    const resolvedSubject = await resolveOwnedSubject(req.user._id, subject);
    const session = await FocusSession.create({
      user: req.user._id,
      subject: resolvedSubject,
      durationMinutes: Number(durationMinutes),
      mode: mode || 'focus',
      completedAt: completedAt ? new Date(completedAt) : new Date(),
    });
    const populated = await FocusSession.findById(session._id).populate('subject', 'name code color');
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
