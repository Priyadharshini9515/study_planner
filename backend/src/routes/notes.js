const Note = require('../models/Note');
const { createCrudRouter } = require('../utils/crudFactory');

function normalizeTags(updates) {
  if (typeof updates.tags === 'string') {
    updates.tags = updates.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }
}

module.exports = createCrudRouter({
  Model: Note,
  allowedFields: ['subject', 'title', 'content', 'tags'],
  defaultSort: { updatedAt: -1 },
  buildFilter: (query) => {
    const filter = {};
    if (query.subject) filter.subject = query.subject;
    if (query.q) {
      const regex = new RegExp(query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { content: regex }];
    }
    return filter;
  },
  beforeSave: normalizeTags,
});
