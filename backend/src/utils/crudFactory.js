const express = require('express');
const Subject = require('../models/Subject');

async function resolveOwnedSubject(userId, subjectId) {
  if (!subjectId) {
    return null;
  }
  const subject = await Subject.findOne({ _id: subjectId, user: userId });
  if (!subject) {
    const err = new Error('Selected subject was not found.');
    err.statusCode = 404;
    throw err;
  }
  return subject._id;
}

function pickFields(body, allowedFields) {
  const data = {};
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) {
      data[field] = body[field];
    }
  }
  return data;
}

function createCrudRouter({
  Model,
  allowedFields,
  defaultSort = { createdAt: -1 },
  populateSubject = true,
  buildFilter = null,
  beforeSave = null,
}) {
  const router = express.Router();

  router.get('/', async (req, res, next) => {
    try {
      const extraFilter = buildFilter ? buildFilter(req.query) : {};
      let query = Model.find({ user: req.user._id, ...extraFilter }).sort(defaultSort);
      if (populateSubject) {
        query = query.populate('subject', 'name code color');
      }
      const items = await query.exec();
      res.json(items);
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const payload = pickFields(req.body, allowedFields);
      if (Object.prototype.hasOwnProperty.call(payload, 'subject')) {
        payload.subject = await resolveOwnedSubject(req.user._id, payload.subject);
      }
      if (beforeSave) {
        await beforeSave(payload, null);
      }
      const created = await Model.create({ ...payload, user: req.user._id });
      const result = populateSubject
        ? await Model.findById(created._id).populate('subject', 'name code color')
        : created;
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', async (req, res, next) => {
    try {
      const existing = await Model.findOne({ _id: req.params.id, user: req.user._id });
      if (!existing) {
        return res.status(404).json({ message: 'Record not found.' });
      }
      const updates = pickFields(req.body, allowedFields);
      if (Object.prototype.hasOwnProperty.call(updates, 'subject')) {
        updates.subject = await resolveOwnedSubject(req.user._id, updates.subject);
      }
      if (beforeSave) {
        await beforeSave(updates, existing);
      }
      Object.assign(existing, updates);
      await existing.save();
      const result = populateSubject
        ? await Model.findById(existing._id).populate('subject', 'name code color')
        : existing;
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const deleted = await Model.findOneAndDelete({ _id: req.params.id, user: req.user._id });
      if (!deleted) {
        return res.status(404).json({ message: 'Record not found.' });
      }
      res.json({ message: 'Deleted successfully.', id: deleted._id });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createCrudRouter, resolveOwnedSubject };
