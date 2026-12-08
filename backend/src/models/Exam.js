const mongoose = require('mongoose');

const examSchema = new mongoose.Schema(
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
      required: [true, 'Exam title is required.'],
      trim: true,
      maxlength: 140,
    },
    examDate: {
      type: Date,
      required: [true, 'Exam date is required.'],
    },
    durationMinutes: {
      type: Number,
      default: 120,
      min: [15, 'Exam duration must be at least 15 minutes.'],
      max: [600, 'Exam duration cannot exceed 600 minutes.'],
    },
    location: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    syllabusScope: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    reminderHoursBefore: {
      type: Number,
      default: 48,
      min: 0,
      max: 720,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Exam', examSchema);
