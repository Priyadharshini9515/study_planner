const mongoose = require('mongoose');

const studyScheduleSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Schedule title is required.'],
      trim: true,
      maxlength: 140,
    },
    date: {
      type: String,
      required: [true, 'Study date (YYYY-MM-DD) is required.'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format.'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time (HH:MM) is required.'],
      match: [/^\d{2}:\d{2}$/, 'Start time must use HH:MM format.'],
    },
    endTime: {
      type: String,
      required: [true, 'End time (HH:MM) is required.'],
      match: [/^\d{2}:\d{2}$/, 'End time must use HH:MM format.'],
    },
    status: {
      type: String,
      enum: ['pending', 'completed'],
      default: 'pending',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StudySchedule', studyScheduleSchema);
