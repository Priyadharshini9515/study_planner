const StudyGoal = require('../models/StudyGoal');
const { createCrudRouter } = require('../utils/crudFactory');

function syncGoalCompletion(updates, existing) {
  const targetHours = updates.targetHours !== undefined ? Number(updates.targetHours) : existing?.targetHours;
  const completedHours =
    updates.completedHours !== undefined ? Number(updates.completedHours) : existing?.completedHours;
  if (
    updates.completed === undefined &&
    targetHours !== undefined &&
    completedHours !== undefined &&
    completedHours >= targetHours
  ) {
    updates.completed = true;
  }
}

module.exports = createCrudRouter({
  Model: StudyGoal,
  allowedFields: ['subject', 'title', 'targetHours', 'completedHours', 'period', 'targetDate', 'completed'],
  defaultSort: { completed: 1, createdAt: -1 },
  beforeSave: syncGoalCompletion,
});
