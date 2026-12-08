const express = require('express');
const Subject = require('../models/Subject');
const StudySchedule = require('../models/StudySchedule');
const StudyGoal = require('../models/StudyGoal');
const Assignment = require('../models/Assignment');
const Exam = require('../models/Exam');
const Note = require('../models/Note');
const FocusSession = require('../models/FocusSession');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const subjects = await Subject.find({ user: req.user._id }).sort({ name: 1 });
    res.json(subjects);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, code, instructor, color, syllabusTopics } = req.body;
    const topics = Array.isArray(syllabusTopics)
      ? syllabusTopics
          .map((t) => (typeof t === 'string' ? { title: t.trim(), completed: false } : t))
          .filter((t) => t && t.title)
      : [];

    const subject = await Subject.create({
      user: req.user._id,
      name,
      code,
      instructor,
      color: color || '#4F46E5',
      syllabusTopics: topics,
    });
    res.status(201).json(subject);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, user: req.user._id });
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found.' });
    }
    const { name, code, instructor, color, syllabusTopics } = req.body;
    if (name !== undefined) subject.name = name;
    if (code !== undefined) subject.code = code;
    if (instructor !== undefined) subject.instructor = instructor;
    if (color !== undefined) subject.color = color;
    if (Array.isArray(syllabusTopics)) {
      subject.syllabusTopics = syllabusTopics
        .map((t) => (typeof t === 'string' ? { title: t.trim(), completed: false } : t))
        .filter((t) => t && t.title);
    }
    await subject.save();
    res.json(subject);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/topics', async (req, res, next) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, user: req.user._id });
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found.' });
    }
    const title = String(req.body.title || '').trim();
    if (!title) {
      return res.status(400).json({ message: 'Topic title is required.' });
    }
    subject.syllabusTopics.push({ title, completed: false });
    await subject.save();
    res.status(201).json(subject);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/topics/:topicId', async (req, res, next) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, user: req.user._id });
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found.' });
    }
    const topic = subject.syllabusTopics.id(req.params.topicId);
    if (!topic) {
      return res.status(404).json({ message: 'Syllabus topic not found.' });
    }
    if (typeof req.body.completed === 'boolean') {
      topic.completed = req.body.completed;
    } else {
      topic.completed = !topic.completed;
    }
    if (typeof req.body.title === 'string' && req.body.title.trim()) {
      topic.title = req.body.title.trim();
    }
    await subject.save();
    res.json(subject);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/topics/:topicId', async (req, res, next) => {
  try {
    const subject = await Subject.findOne({ _id: req.params.id, user: req.user._id });
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found.' });
    }
    const topic = subject.syllabusTopics.id(req.params.topicId);
    if (!topic) {
      return res.status(404).json({ message: 'Syllabus topic not found.' });
    }
    topic.deleteOne();
    await subject.save();
    res.json(subject);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Subject.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) {
      return res.status(404).json({ message: 'Subject not found.' });
    }
    // Detach subject reference from existing items instead of deleting student history
    const unsetOp = { $set: { subject: null } };
    const filter = { user: req.user._id, subject: deleted._id };
    await Promise.all([
      StudySchedule.updateMany(filter, unsetOp),
      StudyGoal.updateMany(filter, unsetOp),
      Assignment.updateMany(filter, unsetOp),
      Exam.updateMany(filter, unsetOp),
      Note.updateMany(filter, unsetOp),
      FocusSession.updateMany(filter, unsetOp),
    ]);
    res.json({ message: 'Subject deleted successfully.', id: deleted._id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
