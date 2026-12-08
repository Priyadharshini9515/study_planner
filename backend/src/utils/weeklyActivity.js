const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toLocalIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseMinutesDiff(startTime, endTime) {
  if (!startTime || !endTime) return 0;
  const [sh, sm] = String(startTime).split(':').map(Number);
  const [eh, em] = String(endTime).split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
  return Math.max(0, eh * 60 + em - (sh * 60 + sm));
}

function collectMinutesByDate(focusSessions = [], schedules = []) {
  const byDate = new Map();

  for (const session of focusSessions) {
    if (session.mode && session.mode !== 'focus') continue;
    const completedAt = new Date(session.completedAt || session.createdAt);
    if (Number.isNaN(completedAt.getTime())) continue;
    const iso = toLocalIsoDate(completedAt);
    const current = byDate.get(iso) || { focusMinutes: 0, scheduleMinutes: 0 };
    current.focusMinutes += Number(session.durationMinutes || 0);
    byDate.set(iso, current);
  }

  for (const sched of schedules) {
    if (sched.status !== 'completed' || !sched.date) continue;
    const current = byDate.get(sched.date) || { focusMinutes: 0, scheduleMinutes: 0 };
    current.scheduleMinutes += parseMinutesDiff(sched.startTime, sched.endTime);
    byDate.set(sched.date, current);
  }

  return byDate;
}

function buildWeeklyActivity(focusSessions = [], schedules = [], referenceDate = new Date()) {
  const dayOfWeek = referenceDate.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + diffToMonday
  );
  const todayIso = toLocalIsoDate(referenceDate);
  const byDate = collectMinutesByDate(focusSessions, schedules);

  return WEEKDAYS.map((day, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const iso = toLocalIsoDate(d);
    const entry = byDate.get(iso) || { focusMinutes: 0, scheduleMinutes: 0 };
    return {
      day,
      date: iso,
      isToday: iso === todayIso,
      focusMinutes: entry.focusMinutes,
      scheduleMinutes: entry.scheduleMinutes,
      totalMinutes: entry.focusMinutes + entry.scheduleMinutes,
    };
  });
}

function buildMonthlyActivity(focusSessions = [], schedules = [], referenceDate = new Date()) {
  const byDate = collectMinutesByDate(focusSessions, schedules);
  const weeks = [];

  for (let w = 3; w >= 0; w -= 1) {
    let focusMinutes = 0;
    let scheduleMinutes = 0;
    for (let d = 0; d < 7; d += 1) {
      const date = new Date(referenceDate);
      date.setDate(referenceDate.getDate() - (w * 7 + d));
      const entry = byDate.get(toLocalIsoDate(date));
      if (entry) {
        focusMinutes += entry.focusMinutes;
        scheduleMinutes += entry.scheduleMinutes;
      }
    }
    weeks.push({
      day: w === 0 ? 'This Wk' : `Wk -${w}`,
      isToday: w === 0,
      focusMinutes,
      scheduleMinutes,
      totalMinutes: focusMinutes + scheduleMinutes,
    });
  }

  return weeks;
}

function calculateStudyStreak(focusSessions = [], schedules = [], referenceDate = new Date()) {
  const byDate = collectMinutesByDate(focusSessions, schedules);
  const activeDates = new Set();
  for (const [iso, val] of byDate.entries()) {
    if (val.focusMinutes + val.scheduleMinutes > 0) {
      activeDates.add(iso);
    }
  }

  const cursor = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  if (!activeDates.has(toLocalIsoDate(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeDates.has(toLocalIsoDate(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (activeDates.has(toLocalIsoDate(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

module.exports = {
  buildWeeklyActivity,
  buildMonthlyActivity,
  calculateStudyStreak,
  toLocalIsoDate,
};
