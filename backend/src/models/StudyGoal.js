const mongoose = require('mongoose');

const studyGoalSchema = new mongoose.Schema(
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
      required: [true, 'Goal title is required.'],
      trim: true,
      maxlength: 140,
    },
    targetHours: {
      type: Number,
      required: [true, 'Target hours is required.'],
      min: [0.5, 'Target hours must be at least 0.5.'],
      max: [500, 'Target hours cannot exceed 500.'],
    },
    completedHours: {
      type: Number,
      default: 0,
      min: [0, 'Completed hours cannot be negative.'],
    },
    period: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
      default: 'weekly',
    },
    targetDate: {
      type: String,
      default: '',
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StudyGoal', studyGoalSchema);
