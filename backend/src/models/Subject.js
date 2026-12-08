const mongoose = require('mongoose');

const syllabusTopicSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Syllabus topic title is required.'],
      trim: true,
      maxlength: 140,
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true }
);

const subjectSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subject name is required.'],
      trim: true,
      maxlength: 100,
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
      maxlength: 20,
    },
    instructor: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    color: {
      type: String,
      trim: true,
      default: '#4F46E5',
    },
    syllabusTopics: {
      type: [syllabusTopicSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subject', subjectSchema);
