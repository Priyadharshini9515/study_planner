const Assignment = require('../models/Assignment');
const { createCrudRouter } = require('../utils/crudFactory');

module.exports = createCrudRouter({
  Model: Assignment,
  allowedFields: ['subject', 'title', 'description', 'dueDate', 'priority', 'status', 'reminderHoursBefore'],
  defaultSort: { status: 1, dueDate: 1 },
  buildFilter: (query) => {
    const filter = {};
    if (query.status) filter.status = query.status;
    if (query.subject) filter.subject = query.subject;
    return filter;
  },
});
