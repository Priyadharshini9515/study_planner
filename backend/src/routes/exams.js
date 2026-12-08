const Exam = require('../models/Exam');
const { createCrudRouter } = require('../utils/crudFactory');

module.exports = createCrudRouter({
  Model: Exam,
  allowedFields: [
    'subject',
    'title',
    'examDate',
    'durationMinutes',
    'location',
    'syllabusScope',
    'reminderHoursBefore',
  ],
  defaultSort: { examDate: 1 },
  buildFilter: (query) => {
    const filter = {};
    if (query.upcoming === 'true') {
      filter.examDate = { $gte: new Date() };
    }
    return filter;
  },
});
