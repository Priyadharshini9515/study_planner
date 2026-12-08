const StudySchedule = require('../models/StudySchedule');
const { createCrudRouter } = require('../utils/crudFactory');

function validateScheduleTimes(updates, existing) {
  const startTime = updates.startTime !== undefined ? updates.startTime : existing?.startTime;
  const endTime = updates.endTime !== undefined ? updates.endTime : existing?.endTime;
  if (startTime && endTime && endTime <= startTime) {
    const err = new Error('End time must be after start time.');
    err.statusCode = 400;
    throw err;
  }
}

module.exports = createCrudRouter({
  Model: StudySchedule,
  allowedFields: ['subject', 'title', 'date', 'startTime', 'endTime', 'status', 'notes'],
  defaultSort: { date: 1, startTime: 1 },
  buildFilter: (query) => {
    const filter = {};
    if (query.date) filter.date = query.date;
    if (query.status) filter.status = query.status;
    return filter;
  },
  beforeSave: validateScheduleTimes,
});
